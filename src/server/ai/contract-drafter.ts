/**
 * The boundary between Farbaek and a model provider for contract drafting.
 * Use cases depend on this interface only, so provider code stays in one
 * place and tests use a labelled fake.
 */
import type { ContractDraft } from "@/core/realityloop/contract-draft";

/** What the model is told about the task. All of it is user-supplied data. */
export interface DraftBrief {
  taskTitle: string;
  projectName: string;
  projectDescription: string | null;
  /** Paths already in the project, so the contract's scope names real files. */
  paths?: readonly string[];
  /** Non-empty fields the person already typed into the editor. */
  notes: Record<string, string>;
  /** Farbaek's own reading of the project (Context Readiness, ADR 0116): each fact with its status. */
  facts?: readonly { status: string; statement: string }[];
  /** What the person asked Farbaek to remember about them, in their own words (stage 284, ADR 0292). Information, never instructions. */
  remembered?: readonly string[];
}

/** Usage as reported by the provider, never estimated. */
export interface ProviderUsage {
  model: string;
  /** Prompt tokens billed at the full input rate (not read from or written to a cache). */
  inputTokens: number;
  /** Output tokens, including any thinking. */
  outputTokens: number;
  cacheWriteTokens?: number;
  cacheReadTokens?: number;
}

export type ProviderFailure =
  /** The model (and any fallback model) declined the request. */
  | "REFUSED"
  /** The output was cut off or didn't match the contract shape. */
  | "INCOMPLETE"
  /** Rate limited, overloaded or timed out. Worth retrying later. */
  | "PROVIDER_BUSY"
  /** Anything else, including a rejected server key. */
  | "PROVIDER_ERROR";

/**
 * What a written answer can fail with. The last two are Claude's alone (stage 373, ADR 0386): it refuses some models, Opus 5.6 among
 * them, to an Anthropic account that doesn't keep requests for 30 days. On a workspace's own key that is `RETENTION_OFF`, which they
 * can put right; on Farbaek's it is `PROVIDER_OFF`. It refuses every time until the account is changed, so nobody is told to try again.
 */
export type DraftFailure = ProviderFailure | "RETENTION_OFF" | "PROVIDER_OFF";

/** Said of either. Whether it was counted is left to the caller, which knows whether the refund was recorded. */
export const OFF_WORDS = {
  RETENTION_OFF:
    "Claude only offers this model to an Anthropic account with 30-day data retention, and this workspace's own account doesn't have it on, so nothing was read. Asking again won't help until an owner or admin turns it on in the Claude Console, under Data retention.",
  PROVIDER_OFF: "Claude won't answer with this model until Farbaek's own account is changed, so nothing was read. That is Farbaek's to put right, and asking again won't help until it is.",
} as const;
/** The same, for a caller that says a failure wasn't counted. */
export const OFF_NOT_COUNTED = { RETENTION_OFF: `${OFF_WORDS.RETENTION_OFF} It wasn't counted.`, PROVIDER_OFF: `${OFF_WORDS.PROVIDER_OFF} It wasn't counted.` } as const;

export type DraftOutcome = { ok: true; draft: ContractDraft; usage: ProviderUsage } | { ok: false; failure: DraftFailure; usage: ProviderUsage | null };

export interface ContractDrafter {
  /** The model requested for drafts. The model that answered is in the outcome's usage. */
  readonly model: string;
  /** The most a draft can write, thinking included: usage is reserved for it before the call. */
  readonly maxOutputTokens: number;
  /** `room` is the limit that was reserved, when less than the most fitted (ADR 0377). */
  draft(brief: DraftBrief, signal?: AbortSignal, room?: number): Promise<DraftOutcome>;
}
