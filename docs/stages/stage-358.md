# Stage 358: a task that starts when something happens

- **Date:** built 2026-12-04, reviewed and finished 2026-12-28
- **Branch:** `feat/stage-358-task-events`, brought up to date with `main` as it stood after stage 371 (6b52aa9b).
- **Decision:** ADR 0360. It builds on ADR 0278 (scheduled tasks) and ADR 0284 (a link that starts a task: what arrives from outside is data between two marked lines).
- **Part of:** the Farbaek program's automation: "on a schedule or when something happens". This is the first trigger from inside Farbaek.
- **Migration:** v112, `supabase/migrations/20270122090000_task_events.sql`. The owner applies it (the line is under "For the owner"). The code works without it: until it is applied the choice is not offered, and a save of one is refused.
- **New dependency:** none. **New paid service:** none.
- **Skills used:** `ecc-security-review` (who can start whose task, what a run is told), `audit-suite:audit-as-prod-readiness` (what a trigger may do to the write it rides on, old code meeting new rows), `farbaek-ui` and `farbaek-human-made` (the form's choices and the card's words).

## Why

A scheduled task ran at a time, or when another app called its link. "When a build finishes, write an update for my customers" could only be saved as a task with a time, which then ran whether a build had finished or not. The things a person would hang a task on already happen in Farbaek, each as one write.

## What was built

- **A task can wait in place of a time.** On the Scheduled page, "How often" has one more choice, "When something happens", with three fields:
  - **What happens:** a build finishes, a task is verified, a site is published.
  - **In which project:** any project, or one of the workspace's.
  - **At most:** once every 15 minutes, once an hour, once a day. A plan that runs a task once a day at most offers the day; the other two are listed as "(larger plans)".
- **It is said in a sentence,** like every schedule: "When a build finishes in Shop, at most once every 15 minutes." Under the fields the form says what to expect: it starts within a few minutes, the run is told what happened by name and reads none of the project's files, and anything that happens again inside that time starts nothing.
- **It is read from the person's own words.** Typing "When a build finishes, …" or "Each time I publish my site, …" selects the choice, as a time typed in words selects a schedule. A question, or two different things in one sentence, selects nothing (`eventFromWords`, with phrases that must match and phrases that must not).
- **Two starting points** on the Scheduled page, shown only where the choice is: "A post when my site goes live" and "An update after each build". Both ask only for what a run is told.
- **The database starts it.** When an agent's build ends with a change to show for it, a task's checks pass, or a site's live version changes, a trigger queues one run of every active task in that workspace that waits for it (in that project, or in any), through Run now as the task's owner. A build that failed, was cancelled or was cut off starts nothing. Nor does one that changed no files, one whose change the rules stopped, or taking a site offline.
- **The run knows what it is.** It is told that the thing has just happened and to do the task now, and that it has read none of the project's files, so it must not make up what a build changed. What happened follows as data: what, the project's name, the task's title, a published site's address, and when, in the task's own time zone.
- **A run nothing started says so.** Run now on a waiting task makes a run that is told nothing happened and not to invent it. A call to its link that sends something makes one that works on what was sent.
- **The card says what it waits for.** Its badge is "Waiting", its line "Waiting for that to happen." (or "A run is about to start."), and each run in its history says what started it: "started when a build finished". A task whose project was removed or archived says that nothing will start it, and to choose another.
- **Home and All work** list a waiting task after the ones with a time, with its sentence and no next run; All work calls it "Waiting".
- **An agent keeps times.** The choice is not in an agent's form, and the server refuses one.
- **The demo workspace** has a labelled sample ("Sample: an update after each build") with a run that a build started.

### The database (v112)

- `scheduled_tasks.event_facts`, `event_due`, `event_last_at`: what the latest thing that happened left for the run it queued, that run's due time, and when something last started the task.
- `scheduled_task_runs.from_event`, `event`: that something happening started the run, and what.
- `scheduled_tasks_waiting`: a partial index of the tasks that wait, by workspace and by what they wait for.
- `private.scheduled_fire_event`: finds the tasks that wait for what happened and starts each through `app_scheduled_task_run_now` as its owner. Passed over: a task with a run queued or under way, one started less than its wait ago (never under 15 minutes; a day when the wait can't be read), one whose owner Run now would refuse, one whose row is held, and all of them while the workspace's agents are paused. It starts 20 at most, those that something never started first, then those started longest ago.
- `private.scheduled_event_dropped` and `private.scheduled_event_passed_over`: what was left for a run goes when that run can no longer come (the task was paused, removed or ended), and a run that was passed over gives its gap back.
- Three trigger functions and triggers, `scheduled_tasks_on_build_finished` (on `agent_runs`), `scheduled_tasks_on_task_verified` (on `tasks`), `scheduled_tasks_on_site_published` (on `sites`). Each swallows any error.
- `public.app_scheduled_run_event(p_run)`: hands a run the facts kept for it (or a Run now that took its place), once, and the same answer if the same run asks again. For the server's key only.
- No function of v106, v108 or v109 is replaced. A waiting task is an active task whose next time is `infinity`.

### In the code

- `src/core/automation/events.ts` (new): the kinds, the sentence, the reader of words, the facts' shape, and what a run is told.
- `src/core/automation/schedule.ts`: the new repeat kind (no end allowed), `TimedSchedule`, and `nextTime`, which answers a time, `"waits"` or nothing. `nextRun` takes only a schedule with times, so a caller that forgot a waiting task does not compile.
- `src/core/automation/tasks.ts`: the plan's rule for a wait, `settle` going back to waiting, the two notes, the starting points.
- `src/server/automation/store.ts`: `stamp` and `timeOrNone` (the only writer and reader of the next time that never comes), `runEvent`, `eventNames`, `eventsReady`, the project's name on a task's row.
- `src/server/automation/runner.ts`: reads the facts with the link's text, picks the note, and gives the data.
- `src/app/app/scheduled/actions.ts`: the save's checks (the database has v112; the project is one the person can read), resume, the refusal for an agent.
- `src/components/scheduled/task-form.tsx`, `task-list.tsx`, `new-task.tsx`, `status.ts`; `src/app/app/scheduled/page.tsx`; `src/core/automation/home.ts`, `src/core/command/board.ts`; `src/server/automation/demo.ts`.

## What the review found

A fresh reader went through the migration and the runner before this was committed. Each finding was fixed with its test:

| Found | Now |
| --- | --- |
| A build that changed no files, or whose change the rules stopped, still started tasks | It starts nothing |
| Rolling the server back would leave a next time of `infinity` that the older code's pages can't read; the record said nothing was lost | The record gives the two steps to take in the database first |
| Run now, or a link's call, in the minute before the queued run was made threw away what had happened | It takes that run's place and is told what happened |
| With more than 20 waiting tasks, the newest were never started | Those left out come first the next time |
| A waiting task started by its link was told it had been started by hand | It is told another app started it, and to work on what was sent |
| A run that was passed over used up the gap, and one stopped by a pause promised a "next time" a waiting task doesn't have | The gap is given back, nothing is queued during a pause, and the words say what the task waits for |

## Not in this stage

- Chat offering a waiting task from words said there. The offer under an answer reads times only.
- The project's brief (ADR 0290) for a run something started. A run reads names, never files.
- Things that happen outside Farbaek: a connected app, an email, a file.
- One task starting another ("when a scheduled task finishes").
- A run later for what happened inside the wait, an end for a waiting task, and waiting for an agent.

## Verified

On the branch with `main` merged in (stages 359 to 371), 2026-12-28.

- **Tests.** The whole suite in two halves: 7,515 passed, 20 skipped. One test, the walk through every browser file's imports, ran out of its five seconds while both halves ran together, and passes alone. Stage 372 gives it more time.
- **Type check, lint and a production build,** from a clean copy of the branch: no errors.
- **The database part** (`tests/db/task-events.test.ts`) runs the migration itself in a local Postgres: what starts a task, what doesn't, who may, how often, and that a trigger never fails the write it rides on.
- **The page.** The form, the card and a run's reason were looked at on the sample workspace, on a phone and a desktop.
- **Beside stage 372.** The two branches merge without a conflict, and this one adds no blue words.

## Not verified

- **v112 on the real database.** It was applied to the in-memory Postgres the database tests use, with every migration before it. Production's Postgres has not run it.
- **A real build, check or publish starting a task on production.** That needs v112 applied, and the run it starts draws AI usage: both are the owner's.
- **Two things happening at the same moment.** The gap and the row lock were tested one after the other, not with two connections at once.
- **What a model writes when it is told a hostile name.** The marks and the wording are tested; a real model was not asked.

## For the owner

Apply v112 before or after merging, in either order; until then the choice isn't offered. Production already has v113, and the two don't touch each other. One line, from PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Users\INTEL\Documents\FarBaek\scripts\vps\apply-migration.ps1" -File "supabase\migrations\20270122090000_task_events.sql" -Sha256 a345ffc00229c620e050df2bf4863520ef509fe52da6ca3afb7e241890779398 -Check "to_regprocedure('public.app_scheduled_run_event(uuid)') is not null and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'scheduled_tasks' and column_name = 'event_last_at') and exists (select 1 from pg_catalog.pg_trigger where tgname = 'scheduled_tasks_event_dropped' and not tgisinternal) and exists (select 1 from pg_catalog.pg_trigger where tgname = 'scheduled_task_runs_event_passed_over' and not tgisinternal)"
```

It checks the file's hash, runs it in one transaction and reads back the function, the column and the two newest triggers. `scripts/vps/check-migrations.ps1` reads v112 with the others.

## Next

- Chat offering a waiting task from words said there.
- The audit's fixes to the lockfile, in their own stage, after telling the owner plainly what changes.
- Workflows from words, agents' budgets and tools, and the command center's costs.
