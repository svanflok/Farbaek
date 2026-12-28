/**
 * Whether an answer from Claude is whole (stage 373, ADR 0386).
 *
 * Claude says why it stopped, and only some reasons mean it finished. Each caller used to name the reasons that didn't, so a reason
 * added later read as a finished answer. Here the finished ones are named, and anything else is an answer cut short:
 *
 * - `max_tokens`: the answer's room ran out, thinking included.
 * - `model_context_window_exceeded`: the model's whole window did.
 * - `schema_enforcement_failed` (new with Opus 5.6 and Sonnet 5.6): the answer never came to fit the form asked for. What came back
 *   may still read as valid, and none of it may be used.
 *
 * Reasons are compared as text: @anthropic-ai/sdk 0.128.0 sends the last one through but doesn't list it in its types.
 */
import type { DraftFailure } from "./contract-drafter";

/** The reasons that mean Claude said all it had to say. */
const FINISHED: ReadonlySet<string> = new Set(["end_turn", "stop_sequence"]);

export const finished = (stop: string | null | undefined): boolean => FINISHED.has(stop ?? "");

/** A reply nothing may be used from, so it is never charged: Claude declined, or the reply never came to fit what was asked. */
export const unusable = (stop: string | null | undefined): boolean => stop === "refusal" || stop === "schema_enforcement_failed";

/** An answer that had to fit a form: what it says when it is whole, or why it can't be used. An unfinished one is never charged. */
export function wholeAnswer<T>(message: { stop_reason: string | null; parsed_output?: T | null }): { ok: true; output: T } | { ok: false; failure: Extract<DraftFailure, "REFUSED" | "INCOMPLETE"> } {
  // Read before the content: a refusal can arrive with part of an answer, or none.
  if (message.stop_reason === "refusal") return { ok: false, failure: "REFUSED" };
  const output = message.parsed_output;
  return finished(message.stop_reason) && output ? { ok: true, output } : { ok: false, failure: "INCOMPLETE" };
}
