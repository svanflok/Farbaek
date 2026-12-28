/**
 * Migration v112: a task that starts when something happens (stage 358, ADR 0360). A task that waits is active and never due by
 * the clock; a build that finishes, a task that is verified and a site that is published each queue one run of the tasks that
 * wait for them, as their owner's "Run now" would; what happened is that run's and no other's; and nothing here can fail the
 * write that caused it. SYNTHETIC values.
 */
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { USERS, as, createOrg, createTestDb } from "./harness";

let db: PGlite;
let org: string;
let otherOrg: string;
let project: string;
let secondProject: string;

const q = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => as(db, "service_role", null, async () => (await db.query<T>(sql, params)).rows);
const su = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const OPTIONS = JSON.stringify({ web: true, effort: "balanced", notify: true });
const H = (c: string) => c.repeat(64);

type On = "build_finished" | "task_verified" | "site_published";
const waitsFor = (on: On, o: { projectId?: string | null; gap?: unknown } = {}) => JSON.stringify({ repeat: { kind: "event", on, projectId: o.projectId ?? null, gap: o.gap ?? 15 }, timeZone: "Asia/Colombo", end: { kind: "never" } });
/** A task that waits: saved with a next time that never comes, which is what the server passes for one. */
const waiting = (on: On, o: { projectId?: string | null; gap?: unknown; actor?: string; orgId?: string; title?: string } = {}) =>
  q<{ id: string }>("select id from public.app_scheduled_task_save($1, $2, null, null, $3, 'Write an update about what happened.', $4::jsonb, $5::jsonb, 'infinity', 100)", [
    o.orgId ?? org,
    o.actor ?? USERS.alice,
    o.title ?? "After it happens",
    waitsFor(on, o),
    OPTIONS,
  ]).then((r) => r[0]!.id);
const row = (taskId: string) =>
  su<{ state: string; never: boolean; due: boolean; held: boolean; event_facts: Record<string, unknown> | null; marked: boolean; started: boolean; runs_finished: number }>(
    "select state, next_run_at = 'infinity' as never, next_run_at <= now() as due, resume_at is not null as held, event_facts, event_due is not null as marked, event_last_at is not null as started, runs_finished from public.scheduled_tasks where id = $1",
    [taskId],
  ).then((r) => r[0]!);
const claim = () => q<{ run_id: string; task_id: string; attempt: number; manual: boolean }>("select * from public.app_scheduled_claim(10)");
/** How a run that something started is finished: the server passes the next time of a task that waits, which never comes. */
const finish = (run: string, attempt: number, status = "done") => q("select public.app_scheduled_run_finish($1, $2, $3, null, null, null, 'infinity', null, null, 0)", [run, attempt, status]);
const happened = (run: string) => q<{ e: Record<string, unknown> | null }>("select public.app_scheduled_run_event($1) as e", [run]).then((r) => r[0]!.e);
/** Lets something start the task again at once: the gap has its own test. */
const rested = (taskId: string) => su("update public.scheduled_tasks set event_last_at = null where id = $1", [taskId]);
const clear = async () => {
  await su("delete from public.scheduled_tasks");
};

// ---- Things that happen, made the way the app makes them ----------------------------------------------------------------------

let seq = 0;
const step = (from: string, to: string, type: string) => ({ event_id: `e-${++seq}`, event_type: type, from, to });
async function approvedTask(title: string, p = project): Promise<string> {
  const id = (await q<{ id: string }>("select public.app_create_task($1, $2, $3, $4) as id", [org, USERS.alice, p, title]))[0]!.id;
  await q("select public.app_save_contract($1, $2, $3, $4, 0, 0, $5)", [
    id,
    USERS.alice,
    JSON.stringify({ schema: "farbaek.intent-contract/v1", version: 1 }),
    H("c"),
    JSON.stringify([step("RECEIVED", "CONTEXT_ASSEMBLED", "assemble_context"), step("CONTEXT_ASSEMBLED", "CONTRACT_DRAFTED", "draft_contract")]),
  ]);
  await q("select public.app_approve_contract($1, $2, 1, $3, 2, $4)", [id, USERS.alice, H("c"), JSON.stringify([step("CONTRACT_DRAFTED", "CONTRACT_APPROVED", "approve_contract")])]);
  return id;
}
const startBuild = (task: string) => q<{ id: string }>("select public.app_start_agent_run($1, $2, $3, 'balanced', 'sandboxed', 1, $4) as id", [org, USERS.alice, task, H("c")]).then((r) => r[0]!.id);
const endBuild = (run: string, status: string) => q("select public.app_update_agent_run($1, $2, null, 0, 0, 0, null, $3, $4, null)", [run, status, "It ended.", status === "finished" ? JSON.stringify({ summary: "Done." }) : null]);
/** The change a build suggests, as its run records it: waiting for review, or stopped by the rules. */
async function suggest(run: string, task: string, p: string, status: "pending" | "blocked") {
  await su(
    "with c as (insert into public.change_proposals (task_id, org_id, project_id, contract_version, status, plan, changes, sha256) values ($2, $3, $4, 1, $5, '{}', '[]', $6) returning id) update public.agent_runs set proposal_id = (select id from c) where id = $1",
    [run, task, org, p, status, H("e")],
  );
}
/** A build of a new task in the project, run to its end. Returns the task it built. */
async function build(status = "finished", p = project, change: "pending" | "blocked" | null = status === "finished" ? "pending" : null): Promise<string> {
  const task = await approvedTask(`Build ${++seq}`, p);
  const run = await startBuild(task);
  if (change) await suggest(run, task, p, change);
  await endBuild(run, status);
  return task;
}

async function publish(name: string, p = project): Promise<string> {
  const report = (await q<{ id: string }>("select public.app_start_security_report($1, $2, $3) as id", [org, USERS.alice, p]))[0]!.id;
  await q("select public.app_finish_security_report($1, 'done', 90, 'A', $2, $3, $4, null)", [
    report,
    JSON.stringify({ critical: 0, high: 0, medium: 0, low: 0, info: 0 }),
    JSON.stringify({ predicateType: "https://farbaek.dev/security-report/v1", predicate: {} }),
    "c".repeat(64),
  ]);
  const files = await su("select path, revision, sha256, size_bytes as size from public.project_files where project_id = $1 order by path", [p]);
  return (await q<{ id: string }>("select public.app_publish_site($1, $2, $3, $4, $5, $6, $7, $8) as id", [org, USERS.alice, p, name, JSON.stringify(files), "d".repeat(64), report, "No agent changes in this project yet."]))[0]!.id;
}

beforeAll(async () => {
  db = await createTestDb();
  org = await createOrg(db, USERS.alice, "Alice Studio");
  otherOrg = await createOrg(db, USERS.bob, "Bob Studio");
  project = (await q<{ id: string }>("select public.app_create_project($1, $2, 'Storefront', null, null) as id", [org, USERS.alice]))[0]!.id;
  secondProject = (await q<{ id: string }>("select public.app_create_project($1, $2, 'Blog', null, null) as id", [org, USERS.alice]))[0]!.id;
  for (const p of [project, secondProject]) await q("select public.app_import_files($1, $2, $3, 524288, 4194304, 26214400, 3000)", [p, USERS.alice, JSON.stringify([{ path: "index.html", content: "<h1>Hello</h1>" }])]);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe("a task that waits", () => {
  it("is active, counts towards the plan's limit, and is never due by the clock", async () => {
    await clear();
    const t = await waiting("build_finished");
    expect(await row(t)).toMatchObject({ state: "active", never: true, due: false, held: false, event_facts: null });
    expect(await claim()).toEqual([]);
    // As the API sends it to the app, which reads it as "no time": a word, not a date.
    expect(await su("select to_json(next_run_at) as j from public.scheduled_tasks where id = $1", [t])).toEqual([{ j: "infinity" }]);
    // One more than the plan keeps active is refused, as for any task.
    await expect(q("select id from public.app_scheduled_task_save($1, $2, null, null, 'Another', 'Do it.', $3::jsonb, $4::jsonb, 'infinity', 1)", [org, USERS.alice, waitsFor("build_finished"), OPTIONS])).rejects.toThrow(/QUOTA_EXCEEDED/);
  });

  it("is paused and resumed as any task is, and still waits", async () => {
    await clear();
    const t = await waiting("build_finished");
    await q("select public.app_scheduled_task_state($1, $2, $3, 'paused', null, 100)", [org, USERS.alice, t]);
    await build();
    expect(await row(t)).toMatchObject({ state: "paused", never: true, held: false, event_facts: null, started: false });
    await q("select public.app_scheduled_task_state($1, $2, $3, 'active', 'infinity', 100)", [org, USERS.alice, t]);
    expect(await row(t)).toMatchObject({ state: "active", never: true, due: false });
    await build();
    expect(await row(t)).toMatchObject({ state: "active", due: true, held: true });
  });
});

describe("a build that finishes", () => {
  it("queues one run of the task, as its owner's Run now would, and the run is told what happened", async () => {
    await clear();
    const t = await waiting("build_finished");
    const built = await build();
    const after = await row(t);
    expect(after).toMatchObject({ state: "active", due: true, held: true, marked: true, started: true });
    expect(after.event_facts).toMatchObject({ on: "build_finished", projectId: project, taskId: built });
    expect(String(after.event_facts!.at)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

    const [run] = await claim();
    expect(run).toMatchObject({ task_id: t, attempt: 1, manual: true });
    expect(await happened(run!.run_id)).toMatchObject({ on: "build_finished", projectId: project, taskId: built });
    // It is on the run now, and no longer waiting on the task: asked again (another try of the same run), the answer is the same.
    expect(await su("select from_event, event ->> 'on' as on from public.scheduled_task_runs where id = $1", [run!.run_id])).toEqual([{ from_event: true, on: "build_finished" }]);
    expect(await row(t)).toMatchObject({ event_facts: null, marked: false });
    expect(await happened(run!.run_id)).toMatchObject({ on: "build_finished", taskId: built });

    // Finished: the task waits again, still active, and the run wasn't one of a schedule's own.
    await finish(run!.run_id, 1);
    expect(await row(t)).toMatchObject({ state: "active", never: true, due: false, held: false, runs_finished: 0 });
    expect(await claim()).toEqual([]);
  });

  it("starts nothing when the build failed, was cancelled or was cut off", async () => {
    await clear();
    const t = await waiting("build_finished");
    for (const status of ["failed", "cancelled", "interrupted"]) await build(status);
    expect(await row(t)).toMatchObject({ never: true, held: false, event_facts: null, started: false });
  });

  it("starts nothing when the build changed no files, or its change was stopped by the rules", async () => {
    await clear();
    const t = await waiting("build_finished");
    await build("finished", project, null);
    await build("finished", project, "blocked");
    expect(await row(t)).toMatchObject({ never: true, held: false, event_facts: null, started: false });
    await build();
    expect(await row(t)).toMatchObject({ due: true, held: true });
  });

  it("starts only the tasks that wait for it, in the project they wait on", async () => {
    await clear();
    const any = await waiting("build_finished");
    const here = await waiting("build_finished", { projectId: project });
    // An id written in capitals is the same project.
    const shouted = await waiting("build_finished", { projectId: project.toUpperCase() });
    const elsewhere = await waiting("build_finished", { projectId: secondProject });
    const other = await waiting("site_published");
    const verified = await waiting("task_verified");
    await build();
    expect((await row(any)).held).toBe(true);
    expect((await row(here)).held).toBe(true);
    expect((await row(shouted)).held).toBe(true);
    for (const t of [elsewhere, other, verified]) expect(await row(t)).toMatchObject({ never: true, held: false, event_facts: null });
    // The other project's build starts the one that waits on it.
    await build("finished", secondProject);
    expect((await row(elsewhere)).held).toBe(true);
  });

  it("leaves another workspace's tasks alone", async () => {
    await clear();
    const theirs = await waiting("build_finished", { actor: USERS.bob, orgId: otherOrg });
    await build();
    expect(await row(theirs)).toMatchObject({ never: true, held: false, event_facts: null });
  });
});

describe("the gap between two runs", () => {
  it("drops what happens inside it, and starts again after it", async () => {
    await clear();
    const t = await waiting("build_finished", { gap: 15 });
    await build();
    const [run] = await claim();
    await happened(run!.run_id);
    await finish(run!.run_id, 1);
    // Five minutes on, another build: inside the gap, so nothing is queued, and nothing is kept for later.
    await su("update public.scheduled_tasks set event_last_at = now() - interval '5 minutes' where id = $1", [t]);
    await build();
    expect(await row(t)).toMatchObject({ never: true, held: false, event_facts: null });
    expect(await claim()).toEqual([]);
    // Sixteen minutes on: it starts.
    await su("update public.scheduled_tasks set event_last_at = now() - interval '16 minutes' where id = $1", [t]);
    await build();
    expect(await row(t)).toMatchObject({ due: true, held: true });
  });

  it("is never under 15 minutes, whatever the stored schedule says, and a day when it can't be read", async () => {
    await clear();
    const short = await waiting("build_finished", { gap: 1 });
    const unread = await waiting("build_finished", { gap: "soon" });
    await su("update public.scheduled_tasks set event_last_at = now() - interval '10 minutes' where id = $1", [short]);
    await su("update public.scheduled_tasks set event_last_at = now() - interval '23 hours' where id = $1", [unread]);
    await build();
    expect((await row(short)).held).toBe(false);
    expect((await row(unread)).held).toBe(false);
    await su("update public.scheduled_tasks set event_last_at = now() - interval '16 minutes' where id = $1", [short]);
    await su("update public.scheduled_tasks set event_last_at = now() - interval '25 hours' where id = $1", [unread]);
    await build();
    expect((await row(short)).held).toBe(true);
    expect((await row(unread)).held).toBe(true);
  });
});

describe("a run that used nothing", () => {
  it("gives its gap back when it was passed over, whether or not it was asked what happened", async () => {
    await clear();
    const t = await waiting("build_finished", { gap: 1440 });
    for (const asks of [true, false]) {
      await build();
      expect(await row(t)).toMatchObject({ held: true, started: true });
      const [run] = await claim();
      if (asks) await happened(run!.run_id);
      await finish(run!.run_id, 1, "skipped");
      expect(await row(t)).toMatchObject({ never: true, held: false, marked: false, started: false });
    }
    // One that was made keeps the gap.
    await build();
    const [run] = await claim();
    await happened(run!.run_id);
    await finish(run!.run_id, 1);
    expect(await row(t)).toMatchObject({ never: true, started: true });
    // And a run by hand that is passed over says nothing about what started the last one.
    await q("select public.app_scheduled_task_run_now($1, $2, $3)", [org, USERS.alice, t]);
    const [byHand] = await claim();
    await finish(byHand!.run_id, 1, "skipped");
    expect(await row(t)).toMatchObject({ never: true, started: true });
  });

  it("is not queued at all while the workspace's agents are paused", async () => {
    await clear();
    const t = await waiting("task_verified");
    const task = await approvedTask("Verified while paused");
    await su("update public.organizations set agents_paused_at = now(), agents_paused_by = $2 where id = $1", [org, USERS.alice]);
    try {
      await su("update public.tasks set state = 'VERIFIED' where id = $1", [task]);
      expect(await row(t)).toMatchObject({ never: true, held: false, started: false });
    } finally {
      await su("update public.organizations set agents_paused_at = null, agents_paused_by = null where id = $1", [org]);
    }
  });
});

describe("a run already queued or under way", () => {
  it("isn't joined by another, and keeps what started it", async () => {
    await clear();
    const t = await waiting("build_finished");
    // The owner pressed Run now: that run is theirs, and a build finishing just then starts no second one.
    await q("select public.app_scheduled_task_run_now($1, $2, $3)", [org, USERS.alice, t]);
    await build();
    expect(await row(t)).toMatchObject({ due: true, held: true, event_facts: null, started: false });
    const [run] = await claim();
    expect(await happened(run!.run_id)).toBeNull();
    // While it runs, the same.
    await build();
    expect(await row(t)).toMatchObject({ event_facts: null, started: false });
    await finish(run!.run_id, 1);
    expect(await row(t)).toMatchObject({ never: true, held: false });
  });

  it("is told what happened again when it is tried again", async () => {
    await clear();
    const t = await waiting("build_finished");
    const built = await build();
    const [first] = await claim();
    expect(await happened(first!.run_id)).toMatchObject({ taskId: built });
    // It failed in a way worth trying again: the same due time is claimed again, and asks again.
    await q("select public.app_scheduled_run_finish($1, 1, 'failed', 'A provider was down.', null, null, null, now() - interval '1 second', null, 0)", [first!.run_id]);
    const [second] = await claim();
    expect(second).toMatchObject({ run_id: first!.run_id, attempt: 2, manual: true });
    expect(await happened(second!.run_id)).toMatchObject({ on: "build_finished", taskId: built });
    await finish(second!.run_id, 2);
    expect(await row(t)).toMatchObject({ state: "active", never: true, held: false });
  });

  it("hands what happened to a Run now that comes before the queued run is made", async () => {
    await clear();
    const t = await waiting("build_finished");
    const built = await build();
    await su("select pg_sleep(0.01)");
    await q("select public.app_scheduled_task_run_now($1, $2, $3)", [org, USERS.alice, t]);
    expect(await row(t)).toMatchObject({ due: true, held: true, marked: true });
    const runs = await claim();
    expect(runs).toHaveLength(1);
    expect(await happened(runs[0]!.run_id)).toMatchObject({ on: "build_finished", taskId: built });
    await finish(runs[0]!.run_id, 1);
    expect(await row(t)).toMatchObject({ never: true, held: false, marked: false });
  });

  it("drops what was left for a run that never came", async () => {
    await clear();
    const t = await waiting("build_finished");
    await build();
    // Paused before the run started, then resumed: the queued run is gone, and what happened was its alone.
    await q("select public.app_scheduled_task_state($1, $2, $3, 'paused', null, 100)", [org, USERS.alice, t]);
    await q("select public.app_scheduled_task_state($1, $2, $3, 'active', 'infinity', 100)", [org, USERS.alice, t]);
    expect(await row(t)).toMatchObject({ never: true, held: false, event_facts: null, marked: false });
    // A run its owner starts later is told of nothing.
    await su("select pg_sleep(0.01)");
    await q("select public.app_scheduled_task_run_now($1, $2, $3)", [org, USERS.alice, t]);
    const [run] = await claim();
    expect(await happened(run!.run_id)).toBeNull();
    expect(await row(t)).toMatchObject({ event_facts: null, marked: false });
    expect(await su("select from_event from public.scheduled_task_runs where id = $1", [run!.run_id])).toEqual([{ from_event: false }]);
  });
});

describe("a task verified, and a site published", () => {
  it("starts the tasks that wait for a task to be verified, once, when it becomes verified", async () => {
    await clear();
    const t = await waiting("task_verified");
    const checked = await approvedTask("Add a pricing page");
    // Any other change to the task starts nothing.
    await su("update public.tasks set title = 'Add a pricing page, with plans' where id = $1", [checked]);
    expect((await row(t)).held).toBe(false);
    await su("update public.tasks set state = 'VERIFIED' where id = $1", [checked]);
    const after = await row(t);
    expect(after.held).toBe(true);
    expect(after.event_facts).toMatchObject({ on: "task_verified", projectId: project, taskId: checked });
    const [run] = await claim();
    await happened(run!.run_id);
    await finish(run!.run_id, 1);
    await rested(t);
    // Written again while it is already verified: nothing new happened.
    await su("update public.tasks set state = 'VERIFIED', updated_at = now() where id = $1", [checked]);
    expect(await row(t)).toMatchObject({ never: true, held: false });
  });

  it("starts the tasks that wait for a site when its live version changes, and not when it goes offline", async () => {
    await clear();
    const t = await waiting("site_published", { projectId: project });
    const elsewhere = await waiting("site_published", { projectId: secondProject });
    await publish("storefront-events");
    const after = await row(t);
    expect(after.held).toBe(true);
    expect(after.event_facts).toMatchObject({ on: "site_published", projectId: project, taskId: null });
    expect((await row(elsewhere)).held).toBe(false);
    const [run] = await claim();
    await happened(run!.run_id);
    await finish(run!.run_id, 1);
    await rested(t);
    // Taken offline: no live version, so nothing was published.
    const site = (await su<{ id: string }>("select id from public.sites where project_id = $1", [project]))[0]!.id;
    await q("select public.app_set_live_deployment($1, $2, $3, null)", [org, USERS.alice, site]);
    expect(await row(t)).toMatchObject({ never: true, held: false });
    // Published again: it starts.
    await publish("storefront-events");
    expect((await row(t)).held).toBe(true);
  });
});

describe("who and how many", () => {
  it("starts nothing for an owner who may no longer use AI in the workspace, and the build still ends", async () => {
    await clear();
    const bobs = await waiting("build_finished", { actor: USERS.bob, orgId: otherOrg });
    // Bob is made a member of Alice's workspace, sets a task there, and is then made a viewer.
    await su("insert into public.organization_members (org_id, user_id, role) values ($1, $2, 'member')", [org, USERS.bob]);
    const t = await waiting("build_finished", { actor: USERS.bob });
    await su("update public.organization_members set role = 'viewer' where org_id = $1 and user_id = $2", [org, USERS.bob]);
    const task = await approvedTask("One more");
    const run = await startBuild(task);
    await endBuild(run, "finished");
    expect(await su("select status from public.agent_runs where id = $1", [run])).toEqual([{ status: "finished" }]);
    expect(await row(t)).toMatchObject({ never: true, held: false, event_facts: null, started: false });
    expect((await row(bobs)).held).toBe(false);
    await su("delete from public.organization_members where org_id = $1 and user_id = $2", [org, USERS.bob]);
  });

  it("starts at most 20 tasks for one thing that happened, and the others the next time", async () => {
    await clear();
    const ids: string[] = [];
    for (let i = 0; i < 23; i++) {
      ids.push(await waiting("build_finished", { title: `Task ${i}` }));
      // Each a little older than the next: where nothing has started any of them, the oldest go first.
      await su("update public.scheduled_tasks set created_at = now() - make_interval(mins => $2) where id = $1", [ids[i], 100 - i]);
    }
    await build();
    const started = await su<{ id: string }>("select id from public.scheduled_tasks where resume_at is not null order by created_at");
    expect(started.map((r) => r.id)).toEqual(ids.slice(0, 20));
    // Those runs are made, and an hour later something happens again: the three that were left out come first, then the rest.
    await su("update public.scheduled_tasks set next_run_at = 'infinity', resume_at = null, event_last_at = event_last_at - interval '1 hour'");
    await build();
    const next = (await su<{ id: string }>("select id from public.scheduled_tasks where resume_at is not null")).map((r) => r.id);
    expect(next).toHaveLength(20);
    expect(next).toEqual(expect.arrayContaining(ids.slice(20)));
  });

  it("never fails the write that caused it, whatever goes wrong inside", async () => {
    await clear();
    const t = await waiting("build_finished");
    await su("alter function private.scheduled_fire_event(uuid, text, uuid, uuid) rename to scheduled_fire_event_kept");
    await su("create function private.scheduled_fire_event(p_org uuid, p_on text, p_project uuid, p_task uuid) returns integer language plpgsql as $$ begin raise exception 'BROKEN'; end; $$");
    try {
      const task = await approvedTask("While it is broken");
      const run = await startBuild(task);
      await suggest(run, task, project, "pending");
      await endBuild(run, "finished");
      expect(await su("select status from public.agent_runs where id = $1", [run])).toEqual([{ status: "finished" }]);
      await su("update public.tasks set state = 'VERIFIED' where id = $1", [task]);
      expect(await su("select state from public.tasks where id = $1", [task])).toEqual([{ state: "VERIFIED" }]);
      expect((await row(t)).held).toBe(false);
    } finally {
      await su("drop function private.scheduled_fire_event(uuid, text, uuid, uuid)");
      await su("alter function private.scheduled_fire_event_kept(uuid, text, uuid, uuid) rename to scheduled_fire_event");
    }
    await build();
    expect((await row(t)).held).toBe(true);
  });
});

describe("who may ask", () => {
  it("lets only the server ask what happened, and nobody call the trigger's own function", async () => {
    await clear();
    const t = await waiting("build_finished");
    await build();
    const [run] = await claim();
    await expect(as(db, "authenticated", USERS.alice, async () => db.query("select public.app_scheduled_run_event($1)", [run!.run_id]))).rejects.toThrow(/permission denied/);
    await expect(as(db, "anon", null, async () => db.query("select public.app_scheduled_run_event($1)", [run!.run_id]))).rejects.toThrow(/permission denied/);
    for (const role of ["authenticated", "anon", "service_role"] as const) {
      await expect(as(db, role, role === "authenticated" ? USERS.alice : null, async () => db.query("select private.scheduled_fire_event($1, 'build_finished', $2, null)", [org, project]))).rejects.toThrow(/permission denied/);
    }
    // A run that isn't there is told of nothing: this is also how the server asks whether the database has v112.
    expect(await happened("00000000-0000-4000-8000-000000000000")).toBeNull();
    // The owner reads what started their own run; nobody else reads the run at all.
    await happened(run!.run_id);
    const mine = await as(db, "authenticated", USERS.alice, async () => (await db.query("select from_event, event ->> 'on' as on from public.scheduled_task_runs where id = $1", [run!.run_id])).rows);
    expect(mine).toEqual([{ from_event: true, on: "build_finished" }]);
    expect(await as(db, "authenticated", USERS.bob, async () => (await db.query("select id from public.scheduled_task_runs where id = $1", [run!.run_id])).rows)).toEqual([]);
    expect((await row(t)).state).toBe("active");
  });
});
