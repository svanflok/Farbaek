/**
 * Why a call to Claude failed, said once and kept where Farbaek's team can see it (stage 364).
 *
 * On 2026-12-19 the drafting assistant and the old plan reader were found to have been turned away on every request, in under a
 * second, because the form their answers had to fit was too large for Claude to compile (see answer-format.ts). The surveyor read "The
 * assistant didn't finish, try again", which was wrong twice: trying again could not help, and nothing anywhere said why. A request
 * Claude refuses to take is not an answer that came back incomplete, so it has its own name here.
 *
 * - `claudeFault` names the failure. `PROVIDER_OFF` means Claude won't take the request until Farbaek changes something: its key, its
 *   credit, the model, or the form. `OWN_KEY_OFF` is the same for a workspace's own key.
 * - Some models, Opus 5.6 among them, are refused to an Anthropic account that doesn't keep requests for 30 days (stage 373, ADR 0386).
 *   On Farbaek's account that is `PROVIDER_OFF` too; on a workspace's own it is `RETENTION_OFF`, since they can turn it on.
 * - The server log gets the HTTP status, the error's type, its request id and Anthropic's own sentence. Never the prompt or the plan;
 *   log() masks keys.
 * - What Claude last said is kept in this server's memory for Office Space's Health page. A workspace's own key is not Farbaek's
 *   account, so its key and credit are logged but never shown there as Farbaek's health. A form is Farbaek's on any key.
 */
import Anthropic from "@anthropic-ai/sdk";
import { log } from "@/server/observability/log";
import type { DraftFailure } from "./contract-drafter";

/** A failure as Survey Studio names it: the usual ones, and Claude not accepting the workspace's own key. */
export type ClaudeFailure = DraftFailure | "OWN_KEY_OFF";

/** What Claude turned away: the account's key, its credit, a model it can't use, the form the answer must fit, or an account without the data retention a model needs. */
export type OffReason = "key" | "credit" | "model" | "format" | "retention";

const typeOf = (error: InstanceType<typeof Anthropic.APIError>): string | null => {
  const body = error.error as { error?: { type?: unknown } } | undefined;
  return typeof body?.error?.type === "string" ? body.error.type : null;
};

/** Why Claude won't take the request however often it's sent, or null when the failure is about something else. */
export function offReason(error: unknown): OffReason | null {
  if (!(error instanceof Anthropic.APIError)) return null;
  const type = typeOf(error);
  if (error.status === 402 || type === "billing_error") return "credit";
  // An empty balance has long been answered as an ordinary bad request, told apart by its sentence only.
  if (error.status === 400 && /credit balance/i.test(error.message)) return "credit";
  if (error.status === 401 || error.status === 403 || type === "authentication_error" || type === "permission_error") return "key";
  if (error.status === 404 && type === "not_found_error") return "model";
  // "In order to access this model, your organization or workspace must have data retention enabled."
  if (error.status === 400 && /data retention/i.test(error.message)) return "retention";
  // "The compiled grammar is too large…", "Schema is too complex for compilation", "output_config.format: …".
  if (error.status === 400 && /compiled grammar|schema is too complex|output_config\.format/i.test(error.message)) return "format";
  return null;
}

interface LastAnswer {
  at: number;
  ok: boolean;
  off: OffReason | null;
  status: number | null;
}
const g = globalThis as unknown as { __farbaekClaude?: { last: LastAnswer | null; forms: Map<string, number>; retention: Map<string, number> } };
const state = (g.__farbaekClaude ??= { last: null, forms: new Map(), retention: new Map() });

/** Claude answered with `model` on Farbaek's own account, so the account keeps what that model needs kept. */
export function noteModelAnswered(model: string): void {
  state.retention.delete(model);
}

/** Claude answered `call` on Farbaek's own account: whatever turned the account away before is over, and so is a refusal of this form. */
export function noteClaudeAnswered(call: string, model: string, now = Date.now()): void {
  state.last = { at: now, ok: true, off: null, status: null };
  state.forms.delete(call);
  noteModelAnswered(model);
}

/**
 * Claude turned a request away. Only what stays wrong is kept: a busy minute isn't. A refused form is kept by the call it belongs to,
 * and a model the account can't use by its id, since every other call still answers and would hide them.
 */
export function noteClaudeFailed(error: unknown, call: string, model: string, farbaeks = true, now = Date.now()): void {
  const off = offReason(error);
  if (off === "format") state.forms.set(call, now);
  else if (off === "retention") {
    if (farbaeks) state.retention.set(model, now);
  }
  else if (off && farbaeks) state.last = { at: now, ok: false, off, status: error instanceof Anthropic.APIError ? (error.status ?? null) : null };
}

export interface ClaudeStatus {
  last: LastAnswer | null;
  /** Calls whose form Claude refuses, the latest first. */
  refusedForms: { call: string; at: number }[];
  /** Models Claude refuses to Farbaek's account until it keeps requests for 30 days, the latest first. */
  needRetention: { model: string; at: number }[];
}
const newest = (seen: Map<string, number>) => [...seen].sort((a, b) => b[1] - a[1]);
export const claudeStatus = (): ClaudeStatus => ({
  last: state.last,
  refusedForms: newest(state.forms).map(([call, at]) => ({ call, at })),
  needRetention: newest(state.retention).map(([model, at]) => ({ model, at })),
});
export function resetClaudeStatus(): void {
  state.last = null;
  state.forms.clear();
  state.retention.clear();
}

/**
 * A failed call, named for a caller that says only the usual failures and an account without data retention (stage 373). `farbaeks` is
 * whether it was on Farbaek's own account; then what stays wrong is kept for the Health page.
 */
export function draftFailure(error: unknown, call: string, model: string, farbaeks: boolean): DraftFailure {
  if (farbaeks) noteClaudeFailed(error, call, model);
  if (offReason(error) === "retention") return farbaeks ? "PROVIDER_OFF" : "RETENTION_OFF";
  if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError || error instanceof Anthropic.APIConnectionTimeoutError) return "PROVIDER_BUSY";
  if (error instanceof Anthropic.APIError) return "PROVIDER_ERROR";
  // The SDK raises a plain AnthropicError when an answer doesn't parse into its form.
  return error instanceof Anthropic.AnthropicError ? "INCOMPLETE" : "PROVIDER_ERROR";
}

/**
 * Names the failure and writes it down. `farbaeks` is whether the call was on Farbaek's own account.
 * A request the person stopped is neither logged nor counted as Claude's fault.
 */
export function claudeFault(call: string, model: string, error: unknown, farbaeks: boolean): ClaudeFailure {
  if (error instanceof Anthropic.APIUserAbortError) return "PROVIDER_ERROR";
  const api = error instanceof Anthropic.APIError ? error : null;
  const off = offReason(error);
  log("error", "anthropic.call_failed", {
    call,
    model,
    ownKey: !farbaeks,
    status: api?.status ?? null,
    type: api ? (typeOf(api) ?? api.name) : error instanceof Error ? error.name : "unknown",
    ...(off ? { off } : {}),
    requestId: api?.requestID ?? null,
    message: api ? api.message.slice(0, 300) : null,
  });
  noteClaudeFailed(error, call, model, farbaeks);
  if (off) return farbaeks || off === "format" ? "PROVIDER_OFF" : off === "retention" ? "RETENTION_OFF" : "OWN_KEY_OFF";
  if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError || error instanceof Anthropic.APIConnectionError) return "PROVIDER_BUSY";
  return api ? "PROVIDER_ERROR" : "INCOMPLETE";
}

/** The code a use case answers with. A request Claude won't take is AI that isn't available, never an answer that came back incomplete. */
export function failureCode(failure: ClaudeFailure): "AI_BUSY" | "AI_REFUSED" | "AI_UNAVAILABLE" | "AI_INCOMPLETE" {
  switch (failure) {
    case "PROVIDER_BUSY":
      return "AI_BUSY";
    case "REFUSED":
      return "AI_REFUSED";
    case "PROVIDER_OFF":
    case "OWN_KEY_OFF":
    case "RETENTION_OFF":
      return "AI_UNAVAILABLE";
    default:
      return "AI_INCOMPLETE";
  }
}
