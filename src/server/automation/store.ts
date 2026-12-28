import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { AgentContext } from "@/core/automation/agents";
import { eventFactsSchema, type EventFacts, type EventKind, type EventNames } from "@/core/automation/events";
import type { HomeTask } from "@/core/automation/home";
import { WAITS, scheduleSchema, type Schedule, type Waits } from "@/core/automation/schedule";
import { DEFAULT_OPTIONS, taskOptionsSchema, type TaskOptions } from "@/core/automation/tasks";
import { siteAddress } from "@/server/publish/config";

/**
 * Scheduled tasks in the database (stage 271, ADR 0278). People's changes and the runner's claims go through the service-role-only
 * functions of migration v106, which check the person again; a person's own tasks and runs are read as them, through row-level security.
 *
 * A task that waits for something to happen (stage 358, ADR 0360) has no next time. The database keeps one that never comes
 * ('infinity'), so the task stays active and is never due by the clock: `stamp` writes it and `timeOrNone` reads it back as none.
 * Nothing else here may write or read a task's next time.
 */

/** A next time as the database takes it: a time, the one that never comes for a task that waits, or none for one that has ended. */
export const NEVER_COMES = "infinity";
export const stamp = (at: Date | Waits | null): string | null => (at === null ? null : at === WAITS ? NEVER_COMES : at.toISOString());
/** A next time as it is read: the one that never comes is no time at all. */
export const timeOrNone = (at: string | null): string | null => (at === null || at === NEVER_COMES || at === "-infinity" ? null : at);

export type StoreResult<T> = { ok: true; value: T } | { ok: false; code: string };
/** The database's refusals arrive as the exception's own word (P0001), or FORBIDDEN (42501). */
const refusal = (error: { message?: string; code?: string }): { ok: false; code: string } => {
  const word = /^[A-Z_]{3,40}$/.exec((error.message ?? "").trim())?.[0];
  return { ok: false, code: word ?? (error.code === "42501" ? "FORBIDDEN" : "UNAVAILABLE") };
};

export interface Person {
  orgId: string;
  userId: string;
}

export interface TaskWrite {
  taskId: string | null;
  baseVersion: number | null;
  title: string;
  instruction: string;
  schedule: Schedule;
  options: TaskOptions;
  nextRunAt: Date | Waits | null;
  maxActive: number;
}

export async function saveTask(admin: SupabaseClient, who: Person, i: TaskWrite): Promise<StoreResult<{ id: string; version: number }>> {
  const { data, error } = await admin.rpc("app_scheduled_task_save", {
    p_org: who.orgId,
    p_actor: who.userId,
    p_task: i.taskId,
    p_base_version: i.baseVersion,
    p_title: i.title,
    p_instruction: i.instruction,
    p_schedule: i.schedule,
    p_options: i.options,
    p_next_run_at: stamp(i.nextRunAt),
    p_max_active: i.maxActive,
  });
  if (error) return refusal(error);
  const row = z.array(z.object({ id: z.uuid(), version: z.number().int() })).safeParse(data);
  return row.success && row.data[0] ? { ok: true, value: row.data[0] } : { ok: false, code: "UNAVAILABLE" };
}

export async function setTaskState(admin: SupabaseClient, who: Person, taskId: string, state: "active" | "paused", nextRunAt: Date | Waits | null, maxActive: number): Promise<StoreResult<null>> {
  const { error } = await admin.rpc("app_scheduled_task_state", { p_org: who.orgId, p_actor: who.userId, p_task: taskId, p_state: state, p_next_run_at: stamp(nextRunAt), p_max_active: maxActive });
  return error ? refusal(error) : { ok: true, value: null };
}

export async function runTaskNow(admin: SupabaseClient, who: Person, taskId: string): Promise<StoreResult<null>> {
  const { error } = await admin.rpc("app_scheduled_task_run_now", { p_org: who.orgId, p_actor: who.userId, p_task: taskId });
  return error ? refusal(error) : { ok: true, value: null };
}

export async function archiveTask(admin: SupabaseClient, who: Person, taskId: string): Promise<StoreResult<null>> {
  const { error } = await admin.rpc("app_scheduled_task_archive", { p_org: who.orgId, p_actor: who.userId, p_task: taskId });
  return error ? refusal(error) : { ok: true, value: null };
}

// ---- The runner's side ---------------------------------------------------------------------------------------------------------

const claimedSchema = z.object({
  run_id: z.uuid(),
  task_id: z.uuid(),
  org_id: z.uuid(),
  owner_id: z.uuid(),
  title: z.string(),
  instruction: z.string(),
  schedule: z.unknown(),
  options: z.unknown(),
  conversation_id: z.uuid().nullable(),
  due_at: z.string(),
  attempt: z.number().int(),
  runs_finished: z.number().int(),
  failures_in_row: z.number().int(),
  manual: z.boolean(),
});

export interface ClaimedRun {
  runId: string;
  taskId: string;
  orgId: string;
  ownerId: string;
  title: string;
  instruction: string;
  /** As stored: read by the runner, which pauses a task whose schedule no longer reads. */
  schedule: unknown;
  options: unknown;
  conversationId: string | null;
  dueAt: Date;
  attempt: number;
  runsFinished: number;
  failuresInRow: number;
  /** Started by the person with Run now, apart from the schedule. */
  manual: boolean;
}

export interface RunFinish {
  runId: string;
  attempt: number;
  status: "done" | "failed" | "skipped";
  detail: string | null;
  conversationId: string | null;
  messageId: string | null;
  nextRunAt: Date | Waits | null;
  retryAt: Date | null;
  pauseReason: string | null;
  /** The task's due times in a row that didn't finish, after this one. */
  failuresInRow: number;
}

export interface ScheduledStore {
  /** Tasks that are due, each now leased to this runner; null when the database couldn't be asked. */
  claim(limit: number): Promise<ClaimedRun[] | null>;
  /**
   * Records how a run went: "stale" when this try had already been given up on (another has replaced it), "error" when the
   * database couldn't be reached, which is worth asking again.
   */
  finish(i: RunFinish): Promise<"recorded" | "stale" | "error">;
  linkConversation(taskId: string, conversationId: string): Promise<void>;
  /** The task's place among its owner's active tasks in the workspace, oldest first, from 1; null when it couldn't be read. */
  position(orgId: string, ownerId: string, taskId: string): Promise<number | null>;
  /** The agent whose work this task is (stage 275), null for a task that is no agent's, "error" when it couldn't be read. */
  agent(taskId: string): Promise<AgentContext | null | "error">;
  /** Keeps what a finished run of an agent did, for its next run. */
  runNote(runId: string, note: string): Promise<void>;
  /**
   * What the caller of the task's link sent for this run (stage 277), for a run started by hand; null when there is nothing, or the
   * database has no links yet. Throws when it couldn't be read: the run is then tried again rather than made without it.
   */
  runPayload(runId: string): Promise<string | null>;
  /**
   * What happened to start this run (stage 358), for a task that waits; null when nothing did, or the database has no such tasks
   * yet. Throws when it couldn't be read: the run is then tried again rather than made without knowing what it is about.
   */
  runEvent(runId: string): Promise<EventFacts | null>;
  /**
   * The names of what happened, read for the run: the project, the task and a published site's address. Named by workspace in
   * every read, and each one null when it is gone or couldn't be read: a run is told less, never something guessed.
   */
  eventNames(orgId: string, facts: EventFacts): Promise<EventNames>;
}

const agentContextSchema = z.object({
  agent_id: z.uuid(),
  name: z.string(),
  goal: z.string(),
  runs_limit: z.number().int(),
  use_memory: z.boolean(),
  archived: z.boolean(),
  runs_in_30_days: z.number().int(),
  told_limit: z.boolean(),
  new_chat: z.boolean(),
  notes: z.array(z.object({ at: z.string(), note: z.string() })),
});

/**
 * A database that doesn't have v108 yet (stage 275) has no agents, and its tasks are read and run as they always were. Told by the
 * one answer that means exactly that, and nothing wider: any other fault must not make an agent's task run as a plain one.
 *   - a function the API doesn't know: PGRST202;
 *   - a column that isn't there in a read: 42703 from the database (PGRST204 from the API's own cache).
 */
export const functionNotThereYet = (error: { code?: string }) => error.code === "PGRST202";
export const columnNotThereYet = (error: { code?: string }) => error.code === "42703" || error.code === "PGRST204";

export function createScheduledStore(admin: SupabaseClient): ScheduledStore {
  return {
    async claim(limit) {
      const { data, error } = await admin.rpc("app_scheduled_claim", { p_limit: limit });
      if (error) return null;
      const rows = z.array(claimedSchema).safeParse(data ?? []);
      if (!rows.success) return null;
      return rows.data.map((r) => ({
        runId: r.run_id,
        taskId: r.task_id,
        orgId: r.org_id,
        ownerId: r.owner_id,
        title: r.title,
        instruction: r.instruction,
        schedule: r.schedule,
        options: r.options,
        conversationId: r.conversation_id,
        dueAt: new Date(r.due_at),
        attempt: r.attempt,
        runsFinished: r.runs_finished,
        failuresInRow: r.failures_in_row,
        manual: r.manual,
      }));
    },
    async finish(i) {
      const { data, error } = await admin.rpc("app_scheduled_run_finish", {
        p_run: i.runId,
        p_attempt: i.attempt,
        p_status: i.status,
        p_detail: i.detail,
        p_conversation: i.conversationId,
        p_message: i.messageId,
        p_next_run_at: stamp(i.nextRunAt),
        p_retry_at: i.retryAt?.toISOString() ?? null,
        p_pause_reason: i.pauseReason,
        p_failures: i.failuresInRow,
      });
      return error ? "error" : data === true ? "recorded" : "stale";
    },
    async linkConversation(taskId, conversationId) {
      await admin.rpc("app_scheduled_task_conversation", { p_task: taskId, p_conversation: conversationId });
    },
    async agent(taskId) {
      const { data, error } = await admin.rpc("app_personal_agent_run_context", { p_task: taskId });
      if (error) return functionNotThereYet(error) ? null : "error";
      if (data === null || data === undefined) return null;
      const row = agentContextSchema.safeParse(data);
      if (!row.success) return "error";
      const r = row.data;
      return { agentId: r.agent_id, name: r.name, goal: r.goal, runsLimit: r.runs_limit, useMemory: r.use_memory, archived: r.archived, runsIn30Days: r.runs_in_30_days, toldLimit: r.told_limit, newChat: r.new_chat, notes: r.notes };
    },
    async runNote(runId, note) {
      // Said when it couldn't be kept, so the runner can log a line of memory that was lost.
      const { data, error } = await admin.rpc("app_scheduled_run_note", { p_run: runId, p_note: note });
      if (error || data !== true) throw new Error("NOTE_NOT_KEPT");
    },
    async runPayload(runId) {
      const { data, error } = await admin.rpc("app_scheduled_run_payload", { p_run: runId });
      if (error) {
        // No text a caller sends can be mistaken for a fault: a fault is thrown, never returned.
        if (functionNotThereYet(error)) return null;
        throw new Error("PAYLOAD_UNREADABLE");
      }
      return typeof data === "string" && data.length > 0 ? data : null;
    },
    async runEvent(runId) {
      const { data, error } = await admin.rpc("app_scheduled_run_event", { p_run: runId });
      if (error) {
        if (functionNotThereYet(error)) return null;
        throw new Error("EVENT_UNREADABLE");
      }
      if (data === null || data === undefined) return null;
      // What the database wrote itself: one that doesn't read is a fault, never "nothing happened".
      const facts = eventFactsSchema.safeParse(data);
      if (!facts.success) throw new Error("EVENT_UNREADABLE");
      return facts.data;
    },
    async eventNames(orgId, facts) {
      const none = Promise.resolve({ data: null, error: null });
      // By workspace as well as by id: this client isn't held to one workspace by row-level security.
      const [project, task, site] = await Promise.all([
        facts.projectId ? admin.from("projects").select("name").eq("org_id", orgId).eq("id", facts.projectId).maybeSingle() : none,
        facts.taskId ? admin.from("tasks").select("title").eq("org_id", orgId).eq("id", facts.taskId).maybeSingle() : none,
        facts.on === "site_published" && facts.projectId ? admin.from("sites").select("name, live_deployment_id").eq("org_id", orgId).eq("project_id", facts.projectId).maybeSingle() : none,
      ]);
      const text = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
      const live = site.data as { name?: unknown; live_deployment_id?: unknown } | null;
      const name = live && live.live_deployment_id ? text(live.name) : null;
      return {
        project: text((project.data as { name?: unknown } | null)?.name),
        task: text((task.data as { title?: unknown } | null)?.title),
        // Its address on Farbaek's own sites domain, and only while it is live: a site taken offline since has none to give.
        site: name ? siteAddress(name) : null,
      };
    },
    async position(orgId, ownerId, taskId) {
      // Named by workspace and owner: this client isn't held to a person's own rows by row-level security.
      const { data, error } = await admin.from("scheduled_tasks").select("id").eq("org_id", orgId).eq("owner_id", ownerId).eq("state", "active").is("archived_at", null).order("created_at", { ascending: true }).order("id", { ascending: true }).limit(200);
      if (error || !data) return null;
      const at = data.findIndex((r) => r.id === taskId);
      return at < 0 ? null : at + 1;
    },
  };
}

// ---- A person's own tasks, read as them ------------------------------------------------------------------------------------------

export interface ScheduledTask {
  id: string;
  title: string;
  instruction: string;
  /** Null when what's stored no longer reads as a schedule: shown as such, never guessed at. */
  schedule: Schedule | null;
  options: TaskOptions;
  state: "active" | "paused" | "ended";
  stateReason: string | null;
  conversationId: string | null;
  nextRunAt: string | null;
  lastRunAt: string | null;
  lastStatus: "done" | "failed" | "skipped" | null;
  runsFinished: number;
  version: number;
  createdAt: string;
  /** The agent whose work this task is (stage 275), or null. An agent's task is shown and changed with its agent. */
  agentId: string | null;
  /**
   * For a task that waits on one project (stage 358): the project's name, or null when it isn't in the workspace any more (removed
   * or archived), so nothing will start the task. Missing for every other task, and when the names couldn't be read.
   */
  projectName?: string | null;
}

export interface TaskRun {
  id: string;
  taskId: string;
  dueAt: string;
  status: "running" | "retrying" | "done" | "failed" | "skipped";
  /** Started by the person with Run now. */
  manual: boolean;
  detail: string | null;
  conversationId: string | null;
  finishedAt: string | null;
  /** When this try of it started: what "notes cleared at" is compared with, as the database compares it. */
  startedAt: string;
  /** What a finished run of an agent did and what it will do next, in the answer's own words. */
  note: string | null;
  /** A call to the task's link started this run (stage 277), not its schedule and not its owner. */
  fromLink: boolean;
  /** What happened to start this run (stage 358), for a task that waits; null when nothing did. */
  fromEvent: EventKind | null;
}

const taskRow = z.object({
  id: z.uuid(),
  title: z.string(),
  instruction: z.string(),
  schedule: z.unknown(),
  options: z.unknown(),
  state: z.enum(["active", "paused", "ended"]),
  state_reason: z.string().nullable(),
  conversation_id: z.uuid().nullable(),
  next_run_at: z.string().nullable(),
  last_run_at: z.string().nullable(),
  last_status: z.enum(["done", "failed", "skipped"]).nullable(),
  runs_finished: z.number().int(),
  version: z.number().int(),
  created_at: z.string(),
  personal_agent_id: z.uuid().nullable().optional(),
});

const TASK_COLUMNS = "id, title, instruction, schedule, options, state, state_reason, conversation_id, next_run_at, last_run_at, last_status, runs_finished, version, created_at";

/** The id of the project a task waits on, when it waits on one. */
const waitsOn = (schedule: Schedule | null): string | null => (schedule?.repeat.kind === "event" ? schedule.repeat.projectId : null);

/**
 * The names of the projects some tasks wait on, read as the person: an id that isn't in the answer is a project that is gone or
 * archived. Null when there are none to read, or they couldn't be read: nothing is then said about a project being gone.
 */
async function projectNames(client: SupabaseClient, orgId: string, schedules: (Schedule | null)[]): Promise<Map<string, string> | null> {
  const ids = [...new Set(schedules.map(waitsOn).filter((id): id is string => id !== null))];
  if (ids.length === 0) return null;
  const { data, error } = await client.from("projects").select("id, name").eq("org_id", orgId).is("archived_at", null).in("id", ids.slice(0, 200));
  if (error || !data) return null;
  const names = new Map<string, string>();
  for (const r of data as { id?: unknown; name?: unknown }[]) if (typeof r.id === "string" && typeof r.name === "string") names.set(r.id, r.name);
  return names;
}
/** What a task's row says of the project it waits on: see `ScheduledTask.projectName`. */
const projectNameOf = (names: Map<string, string> | null, schedule: Schedule | null): { projectName?: string | null } => {
  const id = waitsOn(schedule);
  return id === null || names === null ? {} : { projectName: names.get(id) ?? null };
};

/** The person's tasks in this workspace, newest first; null when they couldn't be read (never shown as "none"). */
export async function listTasks(client: SupabaseClient, orgId: string): Promise<ScheduledTask[] | null> {
  const read = (columns: string) => client.from("scheduled_tasks").select(columns).eq("org_id", orgId).is("archived_at", null).order("created_at", { ascending: false }).limit(200);
  let { data, error } = await read(`${TASK_COLUMNS}, personal_agent_id`);
  // A database that doesn't have v108 yet has no such column, and no agents: its tasks are read as they always were.
  if (error && columnNotThereYet(error)) ({ data, error } = await read(TASK_COLUMNS));
  if (error) return null;
  const rows = z.array(taskRow).safeParse(data ?? []);
  if (!rows.success) return null;
  const parsed = rows.data.map((r) => ({ r, schedule: scheduleSchema.safeParse(r.schedule) }));
  const names = await projectNames(client, orgId, parsed.map((x) => (x.schedule.success ? x.schedule.data : null)));
  return parsed.map(({ r, schedule }) => {
    const options = taskOptionsSchema.safeParse(r.options);
    return {
      id: r.id,
      title: r.title,
      instruction: r.instruction,
      schedule: schedule.success ? schedule.data : null,
      options: options.success ? options.data : DEFAULT_OPTIONS,
      state: r.state,
      stateReason: r.state_reason,
      conversationId: r.conversation_id,
      nextRunAt: timeOrNone(r.next_run_at),
      lastRunAt: r.last_run_at,
      lastStatus: r.last_status,
      runsFinished: r.runs_finished,
      version: r.version,
      createdAt: r.created_at,
      agentId: r.personal_agent_id ?? null,
      ...projectNameOf(names, schedule.success ? schedule.data : null),
    };
  });
}

/**
 * The little Home reads of the person's tasks (stage 274): no instruction or options, since Home shows a name, a schedule and a
 * time. Null when they couldn't be read.
 */
export async function listHomeTasks(client: SupabaseClient, orgId: string): Promise<HomeTask[] | null> {
  const columns = "id, title, schedule, state, state_reason, conversation_id, next_run_at, last_run_at";
  const read = (cols: string) => client.from("scheduled_tasks").select(cols).eq("org_id", orgId).is("archived_at", null).order("created_at", { ascending: false }).limit(200);
  let { data, error } = await read(`${columns}, personal_agent_id`);
  if (error && columnNotThereYet(error)) ({ data, error } = await read(columns));
  if (error) return null;
  const rows = z.array(taskRow.pick({ id: true, title: true, schedule: true, state: true, state_reason: true, conversation_id: true, next_run_at: true, last_run_at: true, personal_agent_id: true })).safeParse(data ?? []);
  if (!rows.success) return null;
  const tasks = rows.data.map((r) => ({ r, schedule: scheduleSchema.safeParse(r.schedule) }));
  const names = await projectNames(client, orgId, tasks.map((x) => (x.schedule.success ? x.schedule.data : null)));
  return tasks.map(({ r, schedule }) => {
    const read = schedule.success ? schedule.data : null;
    return { id: r.id, title: r.title, state: r.state, stateReason: r.state_reason, schedule: read, nextRunAt: timeOrNone(r.next_run_at), lastRunAt: r.last_run_at, conversationId: r.conversation_id, agent: Boolean(r.personal_agent_id), ...projectNameOf(names, read) };
  });
}

const runRow = z.object({
  id: z.uuid(),
  task_id: z.uuid(),
  due_at: z.string(),
  status: z.enum(["running", "retrying", "done", "failed", "skipped"]),
  manual: z.boolean(),
  detail: z.string().nullable(),
  conversation_id: z.uuid().nullable(),
  finished_at: z.string().nullable(),
  started_at: z.string(),
  note: z.string().nullable().optional(),
  from_link: z.boolean().optional(),
  from_event: z.boolean().optional(),
  event: z.unknown().optional(),
});

const RUN_COLUMNS = "id, task_id, due_at, status, manual, detail, conversation_id, finished_at, started_at";

/**
 * The latest runs of the person's tasks in this workspace, newest first. A task whose runs are older than these shows its last run
 * from its own row (`lastRunAt`, `lastStatus`). Null when they couldn't be read: never shown as "no runs".
 */
export async function listRuns(client: SupabaseClient, orgId: string, limit = 400): Promise<TaskRun[] | null> {
  const read = (columns: string) => client.from("scheduled_task_runs").select(columns).eq("org_id", orgId).order("due_at", { ascending: false }).limit(limit);
  // The newest columns first, then as each older database has them: v112 (what happened to start it), v109 (a link's mark),
  // v108 (an agent's note), v106.
  let { data, error } = await read(`${RUN_COLUMNS}, note, from_link, from_event, event`);
  if (error && columnNotThereYet(error)) ({ data, error } = await read(`${RUN_COLUMNS}, note, from_link`));
  if (error && columnNotThereYet(error)) ({ data, error } = await read(`${RUN_COLUMNS}, note`));
  if (error && columnNotThereYet(error)) ({ data, error } = await read(RUN_COLUMNS));
  if (error) return null;
  const rows = z.array(runRow).safeParse(data ?? []);
  if (!rows.success) return null;
  return rows.data.map((r) => {
    // Only what reads as one of the things that can happen is said; anything else is a run with no such mark.
    const facts = r.from_event === true ? eventFactsSchema.safeParse(r.event) : null;
    return { id: r.id, taskId: r.task_id, dueAt: r.due_at, status: r.status, manual: r.manual, detail: r.detail, conversationId: r.conversation_id, finishedAt: r.finished_at, startedAt: r.started_at, note: r.note ?? null, fromLink: r.from_link === true, fromEvent: facts?.success ? facts.data.on : null };
  });
}

/**
 * Whether the database has v112, so a task may be saved that waits for something to happen: without it nothing would ever start
 * one. Asked with a run that doesn't exist, which is answered "nothing" by a database that has the function and "no such
 * function" by one that hasn't. Once it is there it stays; "not yet" is asked again after a minute.
 */
let eventsSeen: { ready: boolean; at: number } | null = null;
export async function eventsReady(admin: SupabaseClient, now: number = Date.now()): Promise<boolean> {
  if (eventsSeen && (eventsSeen.ready || now - eventsSeen.at < 60_000)) return eventsSeen.ready;
  const { error } = await admin.rpc("app_scheduled_run_event", { p_run: "00000000-0000-4000-8000-000000000000" });
  // Any other fault says nothing either way: not offered this time, and asked again the next.
  if (error && !functionNotThereYet(error)) return false;
  eventsSeen = { ready: !error, at: now };
  return eventsSeen.ready;
}
/** For the tests: forgets what was seen. */
export function forgetEventsReady(): void {
  eventsSeen = null;
}

/** One of the person's own tasks, for an action that changes it. */
export async function readTask(client: SupabaseClient, orgId: string, taskId: string): Promise<ScheduledTask | null> {
  return (await listTasks(client, orgId))?.find((t) => t.id === taskId) ?? null;
}
