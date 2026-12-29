import { describe, expect, it } from "vitest";
import { pickAmong } from "./model-line";

const NOW = ["auto", "claude-sonnet-5-6", "claude-opus-5-6", "claude-fable-5-1"] as const;

describe("what a saved pick means now (ADR 0386)", () => {
  it("keeps a pick that is still offered", () => {
    for (const id of NOW) expect(pickAmong(id, NOW)).toBe(id);
  });

  it("means the newer Opus by the older one, and by the ones that may answer for it", () => {
    for (const id of ["claude-opus-5-5", "claude-opus-5", "claude-opus-4-8"]) expect(pickAmong(id, NOW), id).toBe("claude-opus-5-6");
  });

  it("means the newer Sonnet by the older one, and by the one that may answer for it", () => {
    for (const id of ["claude-sonnet-5-5", "claude-sonnet-5"]) expect(pickAmong(id, NOW), id).toBe("claude-sonnet-5-6");
  });

  it("means the older one when Office Space has put the tier back on it", () => {
    expect(pickAmong("claude-opus-5-6", ["auto", "claude-sonnet-5-6", "claude-opus-5-5"])).toBe("claude-opus-5-5");
    expect(pickAmong("claude-sonnet-5-6", ["auto", "claude-sonnet-5-5", "claude-opus-5-6"])).toBe("claude-sonnet-5-5");
    // Both offered: each is itself.
    expect(pickAmong("claude-opus-5-5", ["claude-opus-5-5", "claude-opus-5-6"])).toBe("claude-opus-5-5");
  });

  it("answers null for anything else, and never turns one kind of model into another", () => {
    for (const id of ["claude-haiku-5-5", "claude-sonnet-4-6", "gpt-6-astra", "claude-opus-5-6-20261201", "", "__proto__"]) expect(pickAmong(id, NOW), id).toBeNull();
    expect(pickAmong("claude-opus-5-5", ["auto", "claude-sonnet-5-6"])).toBeNull();
    expect(pickAmong("claude-sonnet-5-5", ["auto", "claude-opus-5-6"])).toBeNull();
  });
});
