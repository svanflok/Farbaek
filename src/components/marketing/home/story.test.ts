import { describe, expect, it } from "vitest";
import { SITE_PROMPT } from "@/components/films/stage/sample-site";
import { LINES } from "./story";

describe("the homepage's first story", () => {
  it("types the sentence the sample project really starts from", () => {
    expect(LINES.join(" ")).toBe(SITE_PROMPT);
  });
});
