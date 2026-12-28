# ADR 0386: Claude Opus 5.6 is the strong model a person can pick

- **Status:** accepted (stage 373, 2026-12-28)
- **Changes:** ADR 0377 (the strong tier was Claude Opus 5.5) and ADR 0372 (why a request Claude won't take is refused has one more reason).
- **Doesn't change:** ADR 0376. Every survey job still asks Claude Sonnet 5.5. Whether field sketches move to Opus 5.6 is a decision of its own, to be made from measurements (ADR 0388).

## Context

The owner asked for Opus 5.6 in Farbaek (2026-12-28). It costs what Opus 5.5 does, and Anthropic's pages, read that day, say what is different about asking it.

## Decision

- **Opus 5.6 takes Opus 5.5's place** as the strong tier: a person's own pick in Chat, from Pro up and in the trial. What Farbaek chooses by itself is still Claude Sonnet 5.5, and `AUTO_CEILING` still keeps Opus and Fable out of its reach. No plan, price or allowance changed.
- **Opus 5.5 stays in the names, the price list and the registry, with no role,** so older answers and usage keep their name and price.

### A pick made before still means Opus

A pick is kept by the model's id. An id that wasn't offered any more fell to Auto without a word, so someone who had chosen Opus would have been answered by Sonnet.

- **One rule** (`src/core/ai/model-line.ts`): the Opus models are one pick. A saved id means itself if it is offered, or else the newest of its line that is. Chat's route, an answer being continued, the picker in the browser and a pinned model in Build's routing all ask it.
- **It reads both ways.** If Office Space puts the strong tier back on Opus 5.5, a pick of Opus 5.6 means that one.
- **A switch in Office Space is used as it was set, never rewritten.** Putting the tier back on Opus 5.5 is the quickest way back if Opus 5.6 is refused, so a rule that turned 5.5 into 5.6 there would take that away.
- Scheduled tasks and agents always ask Auto, and no screen pins a model in Build, so nothing is saved in either today.

### Whoever answers has a price

Farbaek asks Opus with Anthropic's default fallback: a question Opus 5.6 declines may be answered by Opus 5.5, Opus 5 or Opus 4.8, and the reply names the one that did. A model that isn't in the price list is charged as Fable. Opus 5 and Opus 4.8 are in it now at their own prices ($5 in, $25 out), and never offered. "claude-opus-5" is the beginning of the two newer ids, so it is listed after them, and a test asks for all four with and without a date at the end.

### An answer is whole, or it isn't used

Each caller named the reasons that meant an answer was cut short, so a reason added later read as a finished one. Chat was already doing that when a conversation filled the model's whole window. `src/server/ai/whole-answer.ts` names the reasons that mean it is finished instead, and everything else isn't. That covers `schema_enforcement_failed`, new with Opus 5.6: Claude says the answer never came to fit the form asked for. It is thrown away even when it reads well, none of its tool calls run, and nobody is charged.

`@anthropic-ai/sdk` 0.128.0 passes that reason through and doesn't list it in its types, so reasons are compared as text. Nothing was installed.

### An account without data retention

Anthropic only offers Opus 5.6 to an account that keeps requests for 30 days. Any other is refused every time, as an ordinary bad request, which Farbaek used to read as "the answer didn't finish, try again without the file".

- **In Chat,** Claude Sonnet answers instead and the person is told why. Claude isn't marked as failing, since every other model of its answers.
- **On a workspace's own key,** the words say what to turn on and where: the Claude Console, under Data retention. On Farbaek's, they say the cause is Farbaek's. Neither says to try again.
- **Office Space's Health page** names the refused model and says what to turn on, until that model answers. The canary says it too.

### History that only grows

Opus 5.6 refuses a conversation whose earlier turns changed while its thinking is sent back. Chat never sends thinking back. Build does, and only ever adds to its conversation; the gateway hands every block on as it came, fields it doesn't know included. A build that carries on after a restart starts a new conversation. Tests hold the first three.

## Considered

- **Rewriting saved picks.** They are in people's browsers and in old answers, where nothing can reach them all. Reading them rightly costs one small rule.
- **Sonnet 5.6 and Fable 5.2.** Not asked for. Sonnet 5.6 is compared in the sketch test (ADR 0387) and isn't added to Farbaek.

## Going back

Office Space, Models: set the strong tier to Claude Opus 5.5. It needs a canary of the last seven days. Or change one line, `TIER_MODELS.anthropic.strong` in `src/core/agent/routing.ts`; picks of either follow by themselves.
