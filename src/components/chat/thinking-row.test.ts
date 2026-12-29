import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ChatMessage } from "@/core/chat/protocol";
import { AnswerMessage } from "./message";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined }) }));

const answer = (content = ""): ChatMessage => ({
  id: "a", parentId: "q", role: "assistant", kind: "text", content, status: "streaming", modelName: "Claude Sonnet 5.6", error: null,
  rating: null, thinkingMs: null, meta: {}, createdAt: "2026-12-28T00:00:00Z", siblings: ["a"], files: [],
});
const draw = (thinking: string | null, content = "") => renderToStaticMarkup(createElement(AnswerMessage, { message: answer(content), thinking }));

describe("the line under a question while Claude thinks (ADR 0386)", () => {
  it("is words, not a button that opens on nothing, until there are notes to read", () => {
    const html = draw("");
    expect(html).toContain("Thinking");
    expect(html).toContain('role="status"');
    expect(html).not.toContain("aria-expanded");
  });

  it("becomes a button once the notes arrive", () => {
    const html = draw("Weighing the two dates.");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("Thinking");
    expect(draw("Weighing the two dates.", "The first").includes("How it thought")).toBe(true);
  });

  it("says it is writing when the words come before any notes, and nothing about thinking when it isn't", () => {
    expect(draw("", "The first")).toContain("Writing");
    expect(draw(null)).toContain("Working on it");
  });
});
