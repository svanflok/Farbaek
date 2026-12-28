/**
 * Models that are one pick (stage 373, ADR 0386).
 *
 * When a newer model takes an older one's place, what people chose before must go on meaning something. A pick is kept by its
 * id: in the browser, in an answer that is being continued, in a request that pins a model. An id that was no longer offered
 * used to fall to Auto without a word, so someone who had chosen Opus would have been answered by Sonnet and never known.
 *
 * It reads both ways on purpose. Office Space can put a tier back on the older model (ADR 0090), and a pick of the newer one
 * must then mean the older.
 */
import type { ModelId } from "@/core/billing/model-names";

/**
 * Each line, newest first. Sonnet 5, Opus 5 and Opus 4.8 were never offered: Anthropic may hand them a question the newest declined, and
 * an answer one of them wrote is continued by the Sonnet or Opus the person picked.
 */
const LINES: readonly (readonly ModelId[])[] = [
  ["claude-opus-5-6", "claude-opus-5-5", "claude-opus-5", "claude-opus-4-8"],
  ["claude-sonnet-5-6", "claude-sonnet-5-5", "claude-sonnet-5"],
];

/** What a saved pick means among the models offered now: itself, else the newest of its line that is offered, else null. */
export function pickAmong<T extends string>(id: string, offered: readonly T[]): T | null {
  const here = (m: string) => offered.find((o) => o === m) ?? null;
  const own = here(id);
  if (own) return own;
  const line = LINES.find((l) => l.some((m) => m === id));
  return line?.map(here).find((m) => m !== null) ?? null;
}
