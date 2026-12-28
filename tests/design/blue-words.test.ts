import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { STATUS_KINDS } from "@/components/ui/status-badge";

/** Words are never blue (ADR 0385): near-black in the light look, near-white in the dark one. Marks may be. */
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx$/.test(e.name) && !/\.test\./.test(e.name) ? [join(dir, e.name)] : []));
const css = readFileSync("src/app/globals.css", "utf8");

describe("blue words", () => {
  it("text-accent is the ink, and a link in it has a line under it", () => {
    expect(css).toMatch(/--text-color-accent: var\(--ink\);/);
    expect(css).toMatch(/:is\(a, button, summary\):where\(\.text-accent\) \{\s*text-decoration-line: underline;/);
  });

  it("a status says its words in ink, and only its mark in blue or steel", () => {
    for (const [kind, k] of Object.entries(STATUS_KINDS)) expect(k.className, kind).not.toMatch(/\btext-(approval|info|accent)\b/);
    for (const kind of ["approval", "pending", "working", "info"] as const) expect(STATUS_KINDS[kind].mark, kind).toMatch(/^text-(approval|info)$/);
  });

  it("no paragraph, span, link or button is written in a blue", () => {
    const found = files("src").flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/<(?:p|span|a|Link|button|h[1-6]|strong|li|summary)\b[^>]*?\btext-(?:approval|media-accent|media-cyan|accent-strong)\b[^>]*>/g)]
        // The round marker of a step holds an icon, not words.
        .filter((m) => !/border-approval bg-canvas text-approval/.test(m[0]))
        .map((m) => `${f}: ${m[0].slice(0, 140)}`),
    );
    expect(found).toEqual([]);
  });

  it("a film's headline has no word in another colour", () => {
    expect(readFileSync("src/components/films/stage/studio.tsx", "utf8")).not.toMatch(/head\.accent|color-accent/);
  });
});
