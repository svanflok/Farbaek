import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import { createAnthropicChat, toMessages } from "./chat-anthropic";
import type { ChatInputMessage } from "./chat-model";

/** A Claude client that records what it's asked and answers with nothing. */
function fakeClient(answer: { stop?: string; error?: Error } = {}) {
  const sent: Record<string, unknown>[] = [];
  const client = {
    beta: {
      messages: {
        stream: (params: Record<string, unknown>) => {
          sent.push(params);
          if (answer.error) throw answer.error;
          return {
            async *[Symbol.asyncIterator]() {},
            finalMessage: async () => ({ model: "claude-haiku-5-5", stop_reason: answer.stop ?? "end_turn", content: [], usage: { input_tokens: 10, output_tokens: 1 } }),
          };
        },
      },
    },
  };
  return { client: client as unknown as Anthropic, sent };
}

describe("Claude's chat answers", () => {
  it("keeps the system prompt as the first, cached block, puts the language note after it, and sends the message unchanged (stage 204)", async () => {
    const { client, sent } = fakeClient();
    const text = "Mata website ekak hadaganna one";
    const outcome = await createAnthropicChat(client).stream(
      { model: "claude-haiku-5-5", thinking: "low", system: "You are Farbaek AI.", guidance: "Language note.", messages: [{ role: "user", parts: [{ type: "text", text }] }], maxOutputTokens: 100 },
      { onText: () => undefined, onThinking: () => undefined },
      new AbortController().signal,
    );
    expect(outcome.ok).toBe(true);
    expect(sent[0]!.system).toEqual([
      { type: "text", text: "You are Farbaek AI." },
      { type: "text", text: "Language note." },
    ]);
    expect(sent[0]!.cache_control).toEqual({ type: "ephemeral" });
    expect(JSON.stringify(sent[0]!.messages)).toContain(text);
  });

  it("with live web results, the cache breakpoint sits just before them, and no top-level one is sent (stage 205)", async () => {
    const { client, sent } = fakeClient();
    await createAnthropicChat(client).stream(
      {
        model: "claude-haiku-5-5",
        thinking: "low",
        system: "You are Farbaek AI.",
        messages: [
          { role: "user", parts: [{ type: "text", text: "First question" }] },
          { role: "assistant", parts: [{ type: "text", text: "First answer" }] },
          { role: "user", parts: [{ type: "text", text: "What's new today?" }, { type: "context", text: "<web_results>…</web_results>" }] },
        ],
        maxOutputTokens: 100,
      },
      { onText: () => undefined, onThinking: () => undefined },
      new AbortController().signal,
    );
    expect(sent[0]!.cache_control).toBeUndefined();
    const last = (sent[0]!.messages as { content: { text: string; cache_control?: unknown }[] }[]).at(-1)!.content;
    expect(last[0]).toEqual({ type: "text", text: "What's new today?", cache_control: { type: "ephemeral" } });
    expect(last[1]).toEqual({ type: "text", text: "<web_results>…</web_results>" });
  });

  it("sends one system block when there's no language note", async () => {
    const { client, sent } = fakeClient();
    await createAnthropicChat(client).stream(
      { model: "claude-haiku-5-5", thinking: "low", system: "You are Farbaek AI.", messages: [{ role: "user", parts: [{ type: "text", text: "Hi" }] }], maxOutputTokens: 100 },
      { onText: () => undefined, onThinking: () => undefined },
      new AbortController().signal,
    );
    expect(sent[0]!.system).toEqual([{ type: "text", text: "You are Farbaek AI." }]);
  });
});

describe("what Claude Opus 5.6 needs from Chat (ADR 0386)", () => {
  const ask = (client: Anthropic, over: { thinking?: "low" | "medium" | "high"; messages?: ChatInputMessage[] } = {}) =>
    createAnthropicChat(client).stream(
      { model: "claude-opus-5-6", thinking: over.thinking ?? "medium", system: "You are Farbaek AI.", messages: over.messages ?? [{ role: "user", parts: [{ type: "text", text: "Hi" }] }], maxOutputTokens: 16_000 },
      { onText: () => undefined, onThinking: () => undefined },
      new AbortController().signal,
    );

  it("asks with nothing it refuses, always says how hard to think, and lets another Opus answer what it declines", async () => {
    for (const thinking of ["low", "medium", "high"] as const) {
      const { client, sent } = fakeClient();
      await ask(client, { thinking });
      const body = sent[0]!;
      for (const refused of ["temperature", "top_p", "top_k", "tool_choice"]) expect(body, refused).not.toHaveProperty(refused);
      expect(body).toMatchObject({ model: "claude-opus-5-6", thinking: { type: "adaptive" }, output_config: { effort: thinking }, fallbacks: "default" });
      expect(body.thinking).not.toHaveProperty("budget_tokens");
      // Nothing is written into Claude's mouth: the last word is the person's.
      expect((body.messages as { role: string }[]).at(-1)!.role).toBe("user");
    }
  });

  it("never sends thinking back, so no earlier turn can be refused for having changed", () => {
    // Everything a turn can be made of. A new kind of part must be decided about here before it is sent.
    const every: ChatInputMessage[] = [
      { role: "user", parts: [{ type: "image", mime: "image/png", data: "aGk=" }, { type: "pdf", name: "a.pdf", data: "aGk=" }, { type: "document", name: "a.txt", text: "x" }, { type: "text", text: "Question" }, { type: "context", text: "results" }] },
      { role: "assistant", parts: [{ type: "text", text: "Answer" }] },
      { role: "user", parts: [{ type: "text", text: "And then?" }] },
    ];
    const kinds = new Set(toMessages(every).messages.flatMap((m) => (m.content as { type: string }[]).map((b) => b.type)));
    expect([...kinds].sort()).toEqual(["document", "image", "text"]);
  });

  it("never says an answer the model's window cut short is finished", async () => {
    const stopFor = async (stop: string) => ask(fakeClient({ stop }).client);
    expect(await stopFor("end_turn")).toMatchObject({ ok: true, stop: "end" });
    expect(await stopFor("stop_sequence")).toMatchObject({ ok: true, stop: "end" });
    expect(await stopFor("max_tokens")).toMatchObject({ ok: true, stop: "length" });
    expect(await stopFor("model_context_window_exceeded")).toMatchObject({ ok: true, stop: "length" });
    expect(await stopFor("refusal")).toMatchObject({ ok: true, stop: "refusal" });
  });

  it("tells an account without data retention apart from a file it couldn't read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    const bad = (message: string) => Anthropic.APIError.generate(400, { type: "error", error: { type: "invalid_request_error", message } }, message, new Headers());
    expect(await ask(fakeClient({ error: bad("In order to access this model, your organization or workspace must have data retention enabled.") }).client)).toMatchObject({ ok: false, failure: "RETENTION_OFF", aborted: false });
    expect(await ask(fakeClient({ error: bad("Could not process PDF") }).client)).toMatchObject({ ok: false, failure: "INCOMPLETE" });
    vi.restoreAllMocks();
  });
});
