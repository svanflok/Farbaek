# Stage 373: Claude Sonnet 5.6 and Opus 5.6

The owner asked for Opus 5.6 in Farbaek (2026-12-28), and while it was being built, for Sonnet 5.6 in Sonnet 5.5's place. The decision is [ADR 0386](../adr/0386-sonnet-5-6-and-opus-5-6.md).

## What changed

| Where | Before | Now |
| --- | --- | --- |
| What Farbaek chooses by itself: Auto in Chat, all of Build, every survey job | Claude Sonnet 5.5 | Claude Sonnet 5.6 |
| The Opus a person can pick in Chat, from Pro up and in the trial | Claude Opus 5.5 | Claude Opus 5.6 |
| Prices, plans and allowances | | The same |

| What could have gone wrong | What holds it now |
| --- | --- |
| A pick of the older model saved in a browser, or an answer it began, falling to Auto | One rule, `src/core/ai/model-line.ts`: the older Opus means the newer one, and the older Sonnet the newer Sonnet |
| A declined question answered by a model with no price, charged at the dearest rate | Opus 5 and Opus 4.8 are in the price list. A newer Claude nobody has priced is still charged at the dearest, never as its older namesake |
| An answer cut short for a reason nobody had named, read as finished | `src/server/ai/whole-answer.ts` names what counts as finished. Everything else is thrown away, or shown as cut short in Chat |
| Opus 5.6 refused to an account without 30-day data retention, and people told to try again | Its own name and words on each key. Sonnet answers in Chat and says why, in its Details too. Office Space's Health page and the canary say what to turn on |
| Claude refusing a build whose earlier turns were changed | Build only adds to its conversation; tests hold it |

`scripts/vps/check-ai.ps1` asks Sonnet 5.6 now, and asks Opus 5.6 one short question, which shows whether Farbaek's account has the data retention it needs.

No migration and no new dependency.

## Verified

- **Tests:** the whole suite ran on the finished model change: 7,542 passed and 5 failed. Three were one database test that the change of names had spoiled, now fixed and passing. One was a desktop timing test that passes alone, three times of three. One is the security run's record, which has to be made again because a scenario names the model.
- **After the last fixes** (the "Thinking" line, a longer summary, that database test): their own tests pass, 113 of them. Types and lint are clean. The whole suite has not run again since.
- **A fresh reviewer** looked twice and found real faults both times. All are fixed but one, left on purpose: the picker still offers Opus 5.6 when this server has seen it refused. The person is answered by Sonnet and told why.

Still to do before this is pushed: the security run's record, the whole suite again, a production build, the browser journeys, and a look at the picker on a phone and a desktop in light and dark.

## Not verified

- **No real question has been asked of either model by Farbaek.** The tests use made-up replies through Anthropic's own SDK.
- **Whether Farbaek's Anthropic account has 30-day data retention.** Until it does, a pick of Opus 5.6 is answered by Sonnet.
- **Whether Sonnet 5.6 reads field sketches and old plans as well as Sonnet 5.5.** The sketch test in the next stage asks both.
- **What a build or a long answer really uses on Sonnet 5.6.** Anthropic says it works at a task longer.
- **The recorded films** on the public site still name Claude Sonnet 5.5 under the sample build for a few seconds. The page they are recorded from is changed; recording them again takes over an hour.

## Next

1. The owner: check data retention, and run `check-ai.ps1` once this is live.
2. The canary for each tier in Office Space, if wanted. It is a paid run.
3. Stage 374: where the lines of a field sketch are read.
