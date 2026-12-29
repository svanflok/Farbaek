/**
 * Auto routing on this server: the core rules (src/core/agent/routing.ts)
 * with the tiers an owner switched in Office Space (ADR 0090) applied. Every
 * server call that picks a model goes through here.
 */
import { route, TIER_MODELS, tierModels, type ModelFamily, type RouteChoice, type RouteInput } from "@/core/agent/routing";
import { platformModels } from "@/server/platform/state";

export function routeModel(input: Omit<RouteInput, "overrides">): RouteChoice {
  return route({ ...input, overrides: platformModels() });
}

/**
 * The one model Survey Studio asks (stage 367, ADR 0376): the standard tier, Claude Sonnet 5.6, for the assistant, the drafting, the old
 * plans and deeds, the field sketches and the check of a drawn plan against its sketch. The owner's choice of 2026-12-19: never a
 * smaller model for a quick job or a larger one for a hard one, on any plan. A switch of the standard tier in Office Space applies while it
 * is to another Sonnet; one to Opus, Fable or Haiku moves Chat and Build, never Survey Studio (the owner, 2026-12-29, ADR 0386).
 */
export function surveyModel(family: ModelFamily): RouteChoice {
  const switched = tierModels(family, platformModels()).standard;
  const model = family === "anthropic" && !switched.startsWith("claude-sonnet-") ? TIER_MODELS.anthropic.standard : switched;
  return { model, tier: "standard", thinking: "high", note: null };
}
