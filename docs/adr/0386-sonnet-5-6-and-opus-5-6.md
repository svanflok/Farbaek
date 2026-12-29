# ADR 0386: Claude Sonnet 5.6 and Opus 5.6 take the places of the 5.5 models

- **Status:** accepted (stage 373, 2026-12-28)
- **Changes:** ADR 0377 (what Farbaek chooses was Claude Sonnet 5.5, and the Opus a person can pick was Opus 5.5), ADR 0376 (Survey Studio asked Sonnet 5.5) and ADR 0372 (why a request Claude won't take is refused has one more reason).
- **Doesn't change:** the rules themselves. Farbaek still asks one Sonnet for everything it chooses, and every survey job still asks that one.

## Context

The owner asked for Opus 5.6 in Farbaek (2026-12-28), and the same day, while that was being built, for Sonnet 5.6 in Sonnet 5.5's place. Each costs what the model before it does. Anthropic's pages, read that day, say what is different about asking them.

## Decision

- **Sonnet 5.6 takes Sonnet 5.5's place** as the fast and the standard tier: everything Farbaek chooses by itself in Chat and Build, and every survey job.
- **Opus 5.6 takes Opus 5.5's place** as the strong tier: a person's own pick in Chat, from Pro up and in the trial. `AUTO_CEILING` still keeps Opus and Fable out of Farbaek's own reach. No plan, price or allowance changed.
- **The 5.5 models stay in the names, the price list and the registry, with no role,** so older answers and usage keep their name and price.

### Survey Studio never asks Opus

A plan to let Opus 5.6 read field sketches was dropped by the owner (2026-12-29): "Use Sonnet 5.6 in Surveyor Studio and remove Opus 5.6 from the same location." No survey job asked it. The one way it could have come in was a switch of the standard tier in Office Space, which Survey Studio follows, so it now follows one only to another Sonnet.

### What asking Sonnet 5.6 needs

Every request already fitted. Thinking can't be turned off, and Farbaek never turned it off. The effort a request leaves out is now medium where it was high, and every request Farbaek makes says its own. Those efforts, and the room each answer is given to think in (ADR 0376), were chosen for Sonnet 5.5 and are carried over: they haven't been measured on 5.6. Sonnet 5.6 works at a task longer than Sonnet 5.5 did, so the same work can use more tokens: Anthropic measured about a tenth more in its own coding tool. Usage is charged by what a call really used, so a build or a long answer may take a little more of a person's allowance.

### Notes on a thought come when it is over

Sonnet 5.5 sent its notes while it thought. Sonnet 5.6 and Opus 5.6 send each only once that thought is finished, whatever a request asks. Chat's "Thinking" was a button from the first moment, and would have opened on nothing for the whole wait. It is plain words now, and becomes a button when there is something to read. Anthropic can send short titles as it thinks (in beta); that is left for later.

### Photos

Anthropic gives Sonnet 5.6 and Opus 5.6 the same limits for a photo. Farbaek's own guess at how a photo is shrunk is a separate matter, for the next stage.

### A pick made before still means what it said

A pick is kept by the model's id. An id that wasn't offered any more fell to Auto without a word, so someone who had chosen Opus would have been answered by Sonnet.

- **One rule** (`src/core/ai/model-line.ts`): the Opus models are one pick, and so are the Sonnet models. A saved id means itself if it is offered, or else the newest of its line that is. Chat's route, an answer being continued, the picker in the browser and a pinned model in Build's routing all ask it.
- **It reads both ways.** If Office Space puts a tier back on a 5.5 model, a pick of the 5.6 one means that.
- **A switch in Office Space is used as it was set, never rewritten.** Putting a tier back on a 5.5 model is the quickest way back if a new one is refused, so a rule that turned 5.5 into 5.6 there would take that away. A tier switched there before this change keeps the model it was switched to.
- Scheduled tasks and agents always ask Auto, and no screen pins a model in Build, so nothing is saved in either today.

### Whoever answers has a price

Farbaek asks both with Anthropic's default fallback: a question Opus 5.6 declines may be answered by Opus 5.5, Opus 5 or Opus 4.8, and one Sonnet 5.6 declines by Sonnet 5.5 or Sonnet 5. The reply names the one that did. A model that isn't in the price list is charged as Fable, and that now holds for a newer Claude nobody has priced: "claude-opus-5-7" is not taken for "claude-opus-5". Opus 5 and Opus 4.8 are in it now at their own prices ($5 in, $25 out), and never offered. "claude-opus-5" and "claude-sonnet-5" are the beginning of the two newer ids of their line, so each is listed after them, and a test asks for all seven with and without a date at the end.

### An answer is whole, or it isn't used

Each caller named the reasons that meant an answer was cut short, so a reason added later read as a finished one. Chat was already doing that when a conversation filled the model's whole window. `src/server/ai/whole-answer.ts` names the reasons that mean it is finished instead, and everything else isn't. That covers `schema_enforcement_failed`, new with both: Claude says the answer never came to fit the form asked for. It is thrown away even when it reads well, none of its tool calls run, and nobody is charged. A chat's name or summary that was cut short isn't kept either, and a summary has more room so that it seldom is.

`@anthropic-ai/sdk` 0.128.0 passes that reason through and doesn't list it in its types, so reasons are compared as text. Nothing was installed.

### An account without data retention

Anthropic only offers Opus 5.6 to an account that keeps requests for 30 days. Sonnet 5.6 doesn't ask for that. Any other is refused every time, as an ordinary bad request, which Farbaek used to read as "the answer didn't finish, try again without the file".

- **In Chat,** Claude Sonnet answers instead and the person is told why. Claude isn't marked as failing, since every other model of its answers.
- **On a workspace's own key,** the words say what to turn on and where: the Claude Console, under Data retention. On Farbaek's, they say the cause is Farbaek's. Neither says to try again.
- **Everywhere else** the failure has a name for each key too, and neither says to try again.
- **Office Space's Health page** names the refused model and says what to turn on, whichever part of Farbaek asked it, for as long as Farbaek asks that model. It is kept in the server's memory, so a restart forgets it until the next refusal. The canary says it too.
- **The answer another model gave** says so in its Details, there and after a reload: it used to give the reason the first model was chosen.

### History that only grows

Both refuse a conversation whose earlier turns changed while its thinking is sent back. Chat never sends thinking back. Build does, and only ever adds to its conversation; the gateway hands every block on as it came, fields it doesn't know included. A build that carries on after a restart starts a new conversation. Tests hold the first three.

## Considered

- **Rewriting saved picks.** They are in people's browsers and in old answers, where nothing can reach them all. Reading them rightly costs one small rule.
- **Fable 5.2.** Not asked for, so Fable 5.1 stays.
- **Waiting to measure Sonnet 5.6 on field sketches first.** The owner asked for it everywhere, and one Sonnet for every job is the rule (ADR 0376). The sketch test planned next still asks both, so a loss would show.

## Going back

Office Space, Models: set the tier to the 5.5 model. Each tier needs its own canary of the last seven days, and Sonnet is on two, fast and standard: with only one moved, Chat's everyday questions and the rest would ask different Sonnets.

Or change `TIER_MODELS.anthropic` in `src/core/agent/routing.ts`, with `AGENT_CLAUDE_MODEL` and `CONTRACT_DRAFT_MODEL`, the two defaults for a caller that names no model. Picks of either follow by themselves.
