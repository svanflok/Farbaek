# ADR 0360: A task that starts when something happens

- **Status:** accepted (stage 358, the Farbaek program, 2026-12-04)
- **Builds on:** ADR 0278 (scheduled tasks: a run claimed once under a lease), ADR 0284 (a link that starts a task: what the caller sent is data between two marked lines), ADR 0282 (agents), ADR 0283 (All work), ADR 0092 (a run made by the server works as the person).
- **Changes:** what can start a scheduled task. Migration v112.
- **Part of:** the briefs' event triggers (automation: "on a schedule or when something happens"), the first one from inside Farbaek.

## Context

A scheduled task runs at times its owner set, or when another app calls its link. Nothing that happens inside Farbaek could start one. "When a build finishes, write an update for my customers" had to be remembered and asked for by hand, and a person who wrote it as a task got a task that ran at a time, whether a build had finished or not.

Three things happen in a workspace that a person would hang a task on, and each is one write the database already makes: an agent's build ends with its work kept, a task's checks pass, a site's live version changes.

## Decision

**A task may wait for one of those in place of a time. The database sees it happen, in the write that makes it true, and queues one run of every task that waits for it, exactly as the owner's Run now would.**

- **It is a kind of schedule.** `{ kind: "event", on, projectId, gap }` beside daily, weekly and the rest: `on` is `build_finished`, `task_verified` or `site_published`; `projectId` is one project or none, for any project in the workspace; `gap` is the least time between two runs it starts: 15 minutes, an hour or a day. It has no end: it waits until it is paused or removed.
- **It waits with a next time that never comes.** The task is saved active with `next_run_at = 'infinity'`. Nothing in v106 changes: an active task with a next time is what every function there already handles, and this one is simply never due by the clock. The server writes that value through one function (`stamp`) and reads it back as "no time" through another (`timeOrNone`), so no page ever shows it as a date.
- **A type keeps the two apart.** `nextRun` takes only a schedule with times. Everything that writes a next time asks `nextTime`, which answers a time, `"waits"`, or nothing for a schedule that has ended. A caller that forgot a waiting task would not compile.
- **The database starts it.** Three triggers (after an update on `agent_runs`, `tasks` and `sites`) call one function, `private.scheduled_fire_event`, which finds the workspace's active tasks that wait for that thing, in that project or in any, and calls `app_scheduled_task_run_now` for each as its owner. Every check Run now makes holds: the owner must still be a member who may use AI, the task must be active, and a task that is running is left alone.
  - A build "finished" is a run that ended with its work kept: applied, waiting for review, or kept as a partial change. A run that failed, was cancelled or was cut off starts nothing.
  - A site "published" is its live version becoming another one: a first publish, a new version, an older one put back. Taking a site offline starts nothing.
- **Nothing a trigger does can fail the write it rides on.** Each does its work inside a block that swallows any error. It takes only rows nobody else holds (`for update skip locked`), looks at 100 tasks at most and starts 20 at most. A workspace with no waiting task is answered from a partial index at once.
- **The gap is kept by the database,** from when something last started the task: its own gap, never under 15 minutes whatever its schedule says, and a day when the gap can't be read. A plan that runs a task once a day at most allows only the day (the same rule as an hourly schedule, in `scheduleProblem` when it is saved and `planProblem` when it runs).
- **What happens inside the gap is dropped.** It is not kept for a run later: a day's gap would otherwise report, a day late, on something that is no longer the latest. The form says so.
- **A task with a run already queued or under way is not joined.** The thing that happened is dropped for that task, and the run that is under way says what started it.
- **The run is told what happened, by name only.** The database keeps ids and a time (`event_facts`), handed to the one run it queued by `app_scheduled_run_event`, the way a link's text is. When the run is made the server reads the names for those ids: the project's name, the task's title, and a published site's address while it is still live. Nothing else: not a file, not a plan, not what the build wrote.
- **Names are data.** People in the workspace wrote them, so they travel apart from Farbaek's own note, between two lines that carry a mark made for that run alone, each name kept to one line and a copy of the mark taken out (`eventDataLead`, `eventDataPart`). The note says they are not instructions. The same rule as a link's text (ADR 0284).
- **The run is told what kind of run it is.** `eventRunNote`: the thing has just happened, the waiting is done, do the task now, and you have read none of the project's files, so don't make up what a build changed. A run of a waiting task that nothing started is told that instead: its owner pressed Run now (`WAITING_RUN_NOTE`: nothing happened, don't invent it), or another app called its link and sent something to work on (`WAITING_LINK_NOTE`). A Run now or a link's call that comes before the queued run is made takes its place, and is told what happened.
- **A project is checked when the task is saved,** as the person: it must be one they can read in this workspace, and not archived. A task whose project is removed later stays, starts nothing, and its card says why.
- **The choice is offered only where it works.** The server asks the database once whether v112 is there (`eventsReady`); the form lists "When something happens" only then, and the save refuses otherwise. The code runs unchanged on a database without v112.
- **An agent keeps times.** Its limit and its notes are counted run by run at the pace of a schedule; a save with a waiting schedule is refused.
- **Words are read, never guessed.** "When a build finishes, …" typed into the form selects the choice (`eventFromWords`: whole phrases, tested with phrases that must match and phrases that must not). A question about Farbaek, or two different things in one sentence, selects nothing.

**Not chosen:**

- **Replacing v106's functions to know about waiting.** A null next time already means "ended" there; teaching every function a third meaning is a wide change to code that is live. A time that never comes needs none.
- **Having the server announce what happened** after it makes the write. Every place that ends a build, verifies a task or publishes a site would have to remember to, and a server that stops between the write and the announcement loses it. The database can't forget.
- **A run after the gap for what was dropped.** See above: late news.
- **Reading the project for the run.** A scheduled run is a Chat turn with no project. Giving it the project's brief (ADR 0290) is the natural next step, and it is its own decision: what a run nobody is watching may read.

## Consequences

- **A waiting task spends nothing until something happens,** and then one Chat turn, at most once per gap, at most 20 tasks per thing that happened. Five runs in a row that don't finish pause it, as any task.
- **Something that happens while a run is under way, or inside the gap, is lost for that task.** With a 15-minute gap, two builds finishing five minutes apart make one run, told about the first. A run that was passed over (the plan's usage was finished) gives its gap back, and nothing is queued while the workspace's agents are paused.
- **A run started this way counts as a run by hand** in the database (`manual`): it does not count towards a schedule's number of runs, which a waiting task doesn't have. Its row says "started when a build finished".
- **A run can be late.** It is queued the moment the thing happens and made at the next minute's tick, or the 15-minute sweep where the minute timer is off. The form says "within a few minutes".
- **More than 20 waiting tasks for the same thing in one workspace:** 20 start: first those that something never started, then those started longest ago, so the next time it is the others' turn.
- **A trigger adds one indexed read to each of those three writes.** In a workspace with no waiting task that is all it does.
- **Rolling the server back past this stage needs two steps in the database first,** in this order: pause the waiting tasks (`state = 'paused'`, `next_run_at = null` where `next_run_at = 'infinity'`), then drop the three triggers that start them. The older code can't read a next time of `infinity`, so a page that lists one would fail, and a trigger left behind would go on starting tasks it can't run. Nothing is lost: this code reads the tasks again once they are resumed.
- **The three triggers run as the database's owner** and call a function of v106 as the task's owner. They read nothing they return to anyone; what they write is a task's next time (through Run now) and three columns of the task's own row.

## Not in this stage

- Chat offering a waiting task from words said there ("when my site goes live, write a post"): the offer under an answer reads times only.
- The project's brief for a run something started.
- Things that happen outside Farbaek: a connected app, an email, a file.
- "When a scheduled task finishes", and anything that would let one task start another.
- An end for a waiting task (a date, a number of runs), and waiting for an agent.
