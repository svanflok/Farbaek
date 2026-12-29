import Anthropic from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { claudeCheck } from "@/server/office/health";
import { claudeFault, claudeStatus, draftFailure, failureCode, noteClaudeAnswered, offReason, resetClaudeStatus } from "./claude-status";

const error = (status: number, type: string, message: string) => Anthropic.APIError.generate(status, { type: "error", error: { type, message } }, message, new Headers({ "request-id": "req_1" }));
/** Word for word what Claude answered to the assistant's old form on 2026-12-19. */
const TOO_LARGE = error(400, "invalid_request_error", "The compiled grammar is too large, which would cause performance issues. Simplify your tool schemas or reduce the number of strict tools.");
/** What Farbaek asks while Opus 5.6 is the strong tier. */
const IN_USE = ["claude-sonnet-5-6", "claude-opus-5-6", "claude-fable-5-1"];
/** Word for word from Anthropic's page on data retention, read 2026-12-28. */
const NO_RETENTION = error(400, "invalid_request_error", "In order to access this model, your organization or workspace must have data retention enabled.");
const now = new Date("2026-12-19T12:00:00Z");

describe("why a call to Claude failed", () => {
  let logged: string[];
  beforeEach(() => {
    resetClaudeStatus();
    logged = [];
    for (const m of ["log", "warn", "error"] as const) vi.spyOn(console, m).mockImplementation((...a: unknown[]) => void logged.push(a.map(String).join(" ")));
  });
  afterEach(() => vi.restoreAllMocks());

  it("tells a request Claude won't take from one that only went wrong", () => {
    expect(offReason(TOO_LARGE)).toBe("format");
    expect(offReason(error(400, "invalid_request_error", "Schema is too complex for compilation."))).toBe("format");
    expect(offReason(error(400, "invalid_request_error", "Your credit balance is too low to access the Claude API."))).toBe("credit");
    expect(offReason(error(402, "billing_error", "Payment required"))).toBe("credit");
    expect(offReason(error(401, "authentication_error", "invalid x-api-key"))).toBe("key");
    expect(offReason(error(404, "not_found_error", "model: claude-x"))).toBe("model");
    expect(offReason(NO_RETENTION)).toBe("retention");
    expect(offReason(error(400, "invalid_request_error", "messages: text content blocks must be non-empty"))).toBeNull();
    expect(offReason(error(529, "overloaded_error", "Overloaded"))).toBeNull();
    expect(offReason(new TypeError("fetch failed"))).toBeNull();
  });

  it("never answers a refused form as an answer that didn't finish, on any key", () => {
    expect(claudeFault("survey_assist", "claude-haiku-5-5", TOO_LARGE, true)).toBe("PROVIDER_OFF");
    // The form is Farbaek's, so a workspace's own key is never blamed for it.
    expect(claudeFault("survey_assist", "claude-haiku-5-5", TOO_LARGE, false)).toBe("PROVIDER_OFF");
    expect(failureCode("PROVIDER_OFF")).toBe("AI_UNAVAILABLE");
    expect(claudeFault("survey_assist", "claude-haiku-5-5", error(401, "authentication_error", "invalid x-api-key"), false)).toBe("OWN_KEY_OFF");
    expect(claudeFault("survey_assist", "claude-haiku-5-5", error(529, "overloaded_error", "Overloaded"), true)).toBe("PROVIDER_BUSY");
    expect(failureCode("INCOMPLETE")).toBe("AI_INCOMPLETE");
  });

  it("writes down what Claude said, so the cause can be found", () => {
    claudeFault("survey_assist", "claude-haiku-5-5", TOO_LARGE, true);
    expect(logged.join("\n")).toMatch(/survey_assist/);
    expect(logged.join("\n")).toMatch(/compiled grammar is too large/);
    expect(logged.join("\n")).toMatch(/req_1/);
  });

  it("says nothing about a request the person stopped", () => {
    claudeFault("survey_assist", "claude-haiku-5-5", new Anthropic.APIUserAbortError(), true);
    expect(logged).toEqual([]);
    expect(claudeStatus()).toEqual({ last: null, refusedForms: [], needRetention: [] });
  });

  it("shows Farbaek's team a refused form even while every other call answers", () => {
    expect(claudeCheck(claudeStatus(), now, IN_USE).state).toBe("unknown");
    claudeFault("survey_assist", "claude-haiku-5-5", TOO_LARGE, true);
    noteClaudeAnswered("sketch_read", "claude-sonnet-5-6", now.getTime());
    const check = claudeCheck(claudeStatus(), now, IN_USE);
    expect(check).toMatchObject({ state: "attention", value: "1 kind of request refused" });
    expect(check.detail).toContain("the drafting assistant");
    // It is over once that same call is answered.
    noteClaudeAnswered("survey_assist", "claude-sonnet-5-6", now.getTime());
    expect(claudeCheck(claudeStatus(), now, IN_USE)).toMatchObject({ state: "ok", value: "Answering" });
  });

  it("shows a key or credit turned away on Farbaek's account, never on a workspace's own", () => {
    claudeFault("sketch_read", "claude-opus-5-5", error(401, "authentication_error", "invalid x-api-key"), false);
    expect(claudeStatus().last).toBeNull();
    claudeFault("sketch_read", "claude-opus-5-5", error(402, "billing_error", "Payment required"), true);
    expect(claudeCheck(claudeStatus(), now, IN_USE)).toMatchObject({ state: "attention", value: "Turned away" });
    expect(claudeCheck(claudeStatus(), now, IN_USE).detail).toMatch(/credit/);
  });

  it("tells a model an account may not use yet from one that is busy, on whichever account it is (ADR 0386)", () => {
    expect(claudeFault("sketch_read", "claude-opus-5-6", NO_RETENTION, true)).toBe("PROVIDER_OFF");
    // Theirs to turn on, so it isn't said to be a key that was refused.
    expect(claudeFault("sketch_read", "claude-opus-5-6", NO_RETENTION, false)).toBe("RETENTION_OFF");
    expect(failureCode("RETENTION_OFF")).toBe("AI_UNAVAILABLE");
    const failed = (e: unknown, farbaeks = true) => draftFailure(e, "second_check", "claude-opus-5-6", farbaeks);
    expect(failed(NO_RETENTION, false)).toBe("RETENTION_OFF");
    expect(failed(NO_RETENTION)).toBe("PROVIDER_OFF");
    expect(failed(error(400, "invalid_request_error", "messages: at least one message is required"))).toBe("PROVIDER_ERROR");
    expect(failed(error(529, "overloaded_error", "Overloaded"))).toBe("PROVIDER_BUSY");
    expect(failed(new Anthropic.AnthropicError("Failed to parse structured output"))).toBe("INCOMPLETE");
    expect(failed(new TypeError("x"))).toBe("PROVIDER_ERROR");
  });

  it("shows Farbaek's team a model its account may not use, by name, with where to turn it on, until that model answers", () => {
    claudeFault("sketch_read", "claude-opus-5-6", NO_RETENTION, false);
    expect(claudeStatus().needRetention).toEqual([]);
    claudeFault("sketch_read", "claude-opus-5-6", NO_RETENTION, true);
    // Every other model still answers, and doesn't hide it.
    noteClaudeAnswered("survey_assist", "claude-sonnet-5-6", now.getTime());
    const check = claudeCheck(claudeStatus(), now, IN_USE);
    expect(check).toMatchObject({ state: "attention", value: "1 model refused" });
    expect(check.detail).toContain("Claude Opus 5.6");
    expect(check.detail).toContain("Data retention");
    // A form refused at the same time doesn't hide it either.
    claudeFault("survey_draft", "claude-sonnet-5-6", TOO_LARGE, true);
    expect(claudeCheck(claudeStatus(), now, IN_USE)).toMatchObject({ state: "attention", value: "1 kind of request refused, 1 model refused", detail: expect.stringMatching(/drafting from a description.*Claude Opus 5\.6/s) });
    noteClaudeAnswered("survey_draft", "claude-sonnet-5-6", now.getTime());
    noteClaudeAnswered("sketch_read", "claude-opus-5-6", now.getTime());
    expect(claudeCheck(claudeStatus(), now, IN_USE)).toMatchObject({ state: "ok" });
  });

  it("stops showing it once Farbaek no longer asks that model: nobody would ever ask it again to clear it", () => {
    claudeFault("sketch_read", "claude-opus-5-6", NO_RETENTION, true);
    noteClaudeAnswered("survey_assist", "claude-sonnet-5-6", now.getTime());
    expect(claudeCheck(claudeStatus(), now, IN_USE).state).toBe("attention");
    expect(claudeCheck(claudeStatus(), now, ["claude-sonnet-5-6", "claude-opus-5-5", "claude-fable-5-1"]).state).toBe("ok");
  });
});
