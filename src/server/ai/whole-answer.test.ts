import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GatewayRequest } from "@/server/agent/gateway";
import { createAnthropicChangeProposer, createAnthropicContractDrafter } from "./anthropic";
import { createAnthropicChat } from "./chat-anthropic";
import { claudeStatus, resetClaudeStatus } from "./claude-status";
import { createAnthropicFailureTestWriter } from "./failure-test-writer";
import { createAnthropicGatewayModel } from "./gateway-model";
import { createAnthropicLensMapper } from "./lens-mapper";
import { createAnthropicPolicyDrafter } from "./policy-drafter";
import { createAnthropicSecondChecker } from "./second-checker";
import { createAnthropicSecurityReviewer } from "./security-reviewer";
import { createAnthropicTaskNoteWriter } from "./task-note-writer";
import { finished, unusable, wholeAnswer } from "./whole-answer";

const form = { title: "A plan" };

describe("whether an answer from Claude is whole (ADR 0386)", () => {
  it("uses an answer only when Claude finished it and it fits its form", () => {
    expect(wholeAnswer({ stop_reason: "end_turn", parsed_output: form })).toEqual({ ok: true, output: form });
    expect(wholeAnswer({ stop_reason: "stop_sequence", parsed_output: form })).toEqual({ ok: true, output: form });
    expect(wholeAnswer({ stop_reason: "end_turn", parsed_output: null })).toEqual({ ok: false, failure: "INCOMPLETE" });
    expect(wholeAnswer({ stop_reason: "end_turn" })).toEqual({ ok: false, failure: "INCOMPLETE" });
  });

  it("throws away one that stopped for any other reason, however well it reads, and one with a reason nobody has named yet", () => {
    for (const stop of ["max_tokens", "model_context_window_exceeded", "schema_enforcement_failed", "pause_turn", "something_new", null]) {
      expect(wholeAnswer({ stop_reason: stop, parsed_output: form }), String(stop)).toEqual({ ok: false, failure: "INCOMPLETE" });
      expect(finished(stop), String(stop)).toBe(false);
    }
    expect(wholeAnswer({ stop_reason: "refusal", parsed_output: form })).toEqual({ ok: false, failure: "REFUSED" });
  });

  it("charges nothing for a reply nothing may be used from", () => {
    expect(["refusal", "schema_enforcement_failed"].every(unusable)).toBe(true);
    // Cut short, but its words were read: these are used and counted.
    for (const stop of ["end_turn", "tool_use", "max_tokens", "model_context_window_exceeded", null, undefined]) expect(unusable(stop), String(stop)).toBe(false);
  });

  it("is what every caller with a form asks, so none of them names the reasons for itself", () => {
    const folder = path.join(process.cwd(), "src/server/ai");
    const callers = readdirSync(folder).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && f !== "whole-answer.ts").map((f) => [f, readFileSync(path.join(folder, f), "utf8")] as const);
    const structured = callers.filter(([, code]) => /@anthropic-ai\/sdk/.test(code) && /format: (betaZodOutputFormat|answerFormat)\(/.test(code));
    expect(structured.length).toBeGreaterThanOrEqual(11);
    for (const [file, code] of structured) {
      expect(code, file).toContain("wholeAnswer(message)");
      expect(code, file).not.toContain("message.parsed_output");
    }
  });
});

describe("through Anthropic's own SDK, with replies made up here and no network", () => {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "request-id": "req_1" } });
  const NO_RETENTION = { type: "error", error: { type: "invalid_request_error", message: "In order to access this model, your organization or workspace must have data retention enabled." } };
  beforeEach(() => {
    resetClaudeStatus();
    for (const m of ["log", "warn", "error"] as const) vi.spyOn(console, m).mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    resetClaudeStatus();
  });

  it("takes no plan from an answer Claude said never fitted its form, whether or not it reads as one", async () => {
    const draft = (stop: string, text: string) =>
      createAnthropicContractDrafter({
        model: "claude-opus-5-6",
        client: new Anthropic({ apiKey: "made-up", maxRetries: 0, fetch: async () => json(200, { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", content: [{ type: "text", text }], stop_reason: stop, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } }) }),
      }).draft({ taskTitle: "Add a page", projectName: "Site", projectDescription: null, notes: {} }, new AbortController().signal);
    const lists = ["resources", "allowedOperations", "forbiddenOperations", "protectedFields", "protectedInvariants", "acceptanceCriteria", "requiredChecks", "assumptions", "openQuestions"];
    const fits = JSON.stringify({ outcome: "A page is added.", recovery: "Remove it.", maxRecords: null, ...Object.fromEntries(lists.map((k) => [k, []])) });
    expect(await draft("end_turn", fits)).toMatchObject({ ok: true, draft: { outcome: "A page is added." } });
    // The same words, which Claude itself said it couldn't hold to the form: thrown away, and its usage kept so it can be given back.
    expect(await draft("schema_enforcement_failed", fits)).toMatchObject({ ok: false, failure: "INCOMPLETE", usage: { model: "claude-opus-5-6" } });
    // Words that don't fit make the SDK raise before the reason can be read: unfinished too.
    expect(await draft("schema_enforcement_failed", fits.slice(0, 20))).toMatchObject({ ok: false, failure: "INCOMPLETE" });
    expect(await draft("model_context_window_exceeded", fits)).toMatchObject({ ok: false, failure: "INCOMPLETE" });
    expect(await draft("refusal", fits)).toMatchObject({ ok: false, failure: "REFUSED" });
  });

  it("reads a refusal for want of data retention in Chat, and keeps it for Farbaek's team only when it is Farbaek's account", async () => {
    const refuse = async () => json(400, NO_RETENTION);
    const ask = (own?: Anthropic) =>
      createAnthropicChat(own).stream(
        { model: "claude-opus-5-6", thinking: "medium", system: "s", messages: [{ role: "user", parts: [{ type: "text", text: "Hi" }] }], maxOutputTokens: 100 },
        { onText: () => undefined, onThinking: () => undefined },
        new AbortController().signal,
      );
    expect(await ask(new Anthropic({ apiKey: "made-up", maxRetries: 0, fetch: refuse }))).toMatchObject({ ok: false, failure: "RETENTION_OFF" });
    expect(claudeStatus().needRetention).toEqual([]);

    vi.stubEnv("ANTHROPIC_API_KEY", "made-up");
    vi.stubGlobal("fetch", refuse);
    expect(await ask()).toMatchObject({ ok: false, failure: "RETENTION_OFF" });
    expect(claudeStatus().needRetention).toMatchObject([{ model: "claude-opus-5-6" }]);
  });

  it("does the same wherever else Farbaek asks Claude, and names whose account it is", async () => {
    const model = "claude-opus-5-6";
    const signal = new AbortController().signal;
    const step = { model, thinking: "medium", system: "s", tools: [], messages: [{ role: "user", content: "Hi" }], maxTokens: 100 } as unknown as GatewayRequest;
    const nothing = {} as never;
    const callers: Record<string, (client?: Anthropic) => Promise<{ ok: boolean }>> = {
      agent_step: (client) => createAnthropicGatewayModel(client).call(step, signal),
      contract_draft: (client) => createAnthropicContractDrafter({ model, client }).draft({ taskTitle: "T", projectName: "P", projectDescription: null, notes: {} }, signal),
      change_proposal: (client) => createAnthropicChangeProposer({ model, client }).propose({ contract: {}, taskTitle: "T", projectName: "P", paths: [], files: [], notes: "" } as never, signal),
      failure_test: (client) => createAnthropicFailureTestWriter({ model, client }).write(nothing, signal),
      lens_map: (client) => createAnthropicLensMapper({ model, client }).map(nothing, signal),
      policy_draft: (client) => createAnthropicPolicyDrafter({ model, client }).draft(nothing, signal),
      second_check: (client) => createAnthropicSecondChecker({ model, client }).check(nothing, signal),
      security_review: (client) => createAnthropicSecurityReviewer({ model, client }).review([], signal),
      task_note: (client) => createAnthropicTaskNoteWriter({ model, client }).write({ kind: "learn" } as never, signal),
    };
    const refuse = async () => json(400, NO_RETENTION);
    vi.stubEnv("ANTHROPIC_API_KEY", "made-up");
    vi.stubGlobal("fetch", refuse);
    for (const [name, call] of Object.entries(callers)) {
      resetClaudeStatus();
      expect(await call(new Anthropic({ apiKey: "made-up", maxRetries: 0, fetch: refuse })), name).toMatchObject({ ok: false, failure: "RETENTION_OFF" });
      expect(claudeStatus().needRetention, name).toEqual([]);
      expect(await call(), name).toMatchObject({ ok: false, failure: "PROVIDER_OFF" });
      expect(claudeStatus().needRetention, name).toMatchObject([{ model }]);
    }
  });

  it("keeps no name or summary that was cut short", async () => {
    const chat = (stop: string) =>
      createAnthropicChat(new Anthropic({ apiKey: "made-up", maxRetries: 0, fetch: async () => json(200, { id: "msg_1", type: "message", role: "assistant", model: "claude-sonnet-5-6", content: [{ type: "text", text: "Half of" }], stop_reason: stop, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } }) }));
    const signal = new AbortController().signal;
    for (const [stop, kept] of [["end_turn", "Half of"], ["max_tokens", null], ["model_context_window_exceeded", null], ["refusal", null]] as const) {
      expect(await chat(stop).title({ model: "claude-sonnet-5-6", question: "q", answer: "a" }, signal), stop).toMatchObject({ title: kept, usage: { outputTokens: 5 } });
      expect(await chat(stop).complete!({ model: "claude-sonnet-5-6", system: "s", input: "i", maxOutputTokens: 50 }, signal), stop).toMatchObject({ text: kept, usage: { outputTokens: 5 } });
    }
  });
});
