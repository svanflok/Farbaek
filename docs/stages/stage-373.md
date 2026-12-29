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
| Opus reaching Survey Studio through a switch of the standard tier in Office Space | Survey Studio follows such a switch only to another Sonnet (the owner, 2026-12-29) |
| Claude refusing a build whose earlier turns were changed | Build only adds to its conversation; tests hold it |

`scripts/vps/check-ai.ps1` asks Sonnet 5.6 now, and asks Opus 5.6 one short question, which shows whether Farbaek's account has the data retention it needs.

No migration and no new dependency.

## Verified

- **Tests:** the whole suite ran on the finished code: 7,550 passed, none failed.
- **Types, lint and the production build** are clean. All 43 security scenarios passed.
- **The browser journeys:** all 18 passed, 62 steps, against the production build.
- **The picker, looked at** on a desktop (1366 by 768) and a phone, in light and dark, with an older model saved as the person's pick. A saved Opus 5.5 shows as Claude Opus 5.6 and a saved Sonnet 5.5 as Claude Sonnet 5.6, each with its tick, and Auto says Claude Sonnet 5.6. Nothing was sent.
- **Data retention:** Claude Console says the organization that holds Farbaek's key keeps requests for 30 days, which is what Opus 5.6 needs (looked at on 2026-12-29).
- **A fresh reviewer** looked twice and found real faults both times. All are fixed but one, left on purpose: the picker still offers Opus 5.6 when this server has seen it refused. The person is answered by Sonnet and told why. The rule that keeps Opus out of Survey Studio came after those reviews and has its own test.

## Not verified

- **No real question has been asked of either model by Farbaek.** The tests use made-up replies through Anthropic's own SDK.
- **Whether Sonnet 5.6 reads field sketches and old plans as well as Sonnet 5.5.** The sketch test in the next stage asks both.
- **What a build or a long answer really uses on Sonnet 5.6.** Anthropic says it works at a task longer.
- **The recorded films** on the public site still name Claude Sonnet 5.5 under the sample build for a few seconds. The page they are recorded from is changed; recording them again takes over an hour.

## Next

1. The owner: run `check-ai.ps1` once this is live.
2. The canary for each tier in Office Space, if wanted. It is a paid run.
3. Stage 374: where the lines of a field sketch are read.
