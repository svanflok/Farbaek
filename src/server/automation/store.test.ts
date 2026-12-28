/**
 * The scheduled store's reads (stages 271 and 275), with the database's API standing in: what each answer from it means. A database
 * that doesn't have v108 yet reads and runs as it always did, and nothing wider than that one answer is taken to mean so: any other
 * fault must not make an agent's task run as a plain one. SYNTHETIC values.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WAITS } from "@/core/automation/schedule";
import { NEVER_COMES, columnNotThereYet, createScheduledStore, eventsReady, forgetEventsReady, functionNotThereYet, listHomeTasks, listRuns, listTasks, stamp, timeOrNone } from "./store";

vi.mock("server-only", () => ({}));
// A site's address is made from the server's own settings: a stand-in, so the tests read none.
vi.mock("@/server/publish/config", () => ({ siteAddress: (name: string) => `https://${name}.sites.example.test` }));

interface Answer {
  data?: unknown;
  error?: { code?: string; message?: string } | null;
}

/** A client that answers each call from the functions given, and records the columns each read asked for. */
function client(o: { rpc?: (name: string) => Answer; select?: (table: string, columns: string) => Answer }) {
  const reads: { table: string; columns: string; filters: unknown[][] }[] = [];
  const api = {
    rpc: async (name: string) => ({ data: null, error: null, ...(o.rpc?.(name) ?? {}) }),
    from: (table: string) => ({
      select: (columns: string) => {
        const read = { table, columns, filters: [] as unknown[][] };
        reads.push(read);
        const answer = { data: null, error: null, ...(o.select?.(table, columns) ?? {}) };
        const chain: Record<string, unknown> = {};
        for (const method of ["eq", "is", "order", "limit", "in", "not", "gt", "maybeSingle"]) {
          chain[method] = (...args: unknown[]) => {
            read.filters.push([method, ...args]);
            return chain;
          };
        }
        chain.then = (resolve: (a: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(answer).then(resolve, reject);
        return chain;
      },
    }),
  };
  return { api: api as unknown as SupabaseClient, reads };
}

const TASK = "22222222-2222-4222-8222-222222222222";
const AGENT = "77777777-7777-4777-8777-777777777777";
const ORG = "33333333-3333-4333-8333-333333333333";
const SCHEDULE = { repeat: { kind: "daily", time: "09:00" }, timeZone: "Asia/Colombo", end: { kind: "never" } };
const taskRow = (more: Record<string, unknown> = {}) => ({
  id: TASK,
  title: "Morning news",
  instruction: "Research the news.",
  schedule: SCHEDULE,
  options: { web: true, effort: "balanced", notify: true },
  state: "active",
  state_reason: null,
  conversation_id: null,
  next_run_at: "2026-11-26T03:30:00Z",
  last_run_at: null,
  last_status: null,
  runs_finished: 0,
  version: 1,
  created_at: "2026-11-20T00:00:00Z",
  ...more,
});
const runRow = (more: Record<string, unknown> = {}) => ({ id: "11111111-1111-4111-8111-111111111111", task_id: TASK, due_at: "2026-11-25T03:30:00Z", status: "done", manual: false, detail: null, conversation_id: null, finished_at: "2026-11-25T03:31:00Z", started_at: "2026-11-25T03:30:05Z", ...more });
const CONTEXT = { agent_id: AGENT, name: "Scout", goal: "Watch my competitors.", runs_limit: 30, use_memory: false, archived: false, runs_in_30_days: 4, told_limit: true, new_chat: true, notes: [{ at: "2026-11-24T03:30:00Z", note: "Listed them. Next: compare prices." }] };

describe("whose work a claimed task is", () => {
  const ask = (answer: Answer) => createScheduledStore(client({ rpc: () => answer }).api).agent(TASK);

  it("is the agent the database names, with its limit, its memory choice and its notes", async () => {
    expect(await ask({ data: CONTEXT })).toEqual({ agentId: AGENT, name: "Scout", goal: "Watch my competitors.", runsLimit: 30, useMemory: false, archived: false, runsIn30Days: 4, toldLimit: true, newChat: true, notes: CONTEXT.notes });
  });

  it("is nobody's when the database says the task is no agent's, or doesn't have agents yet", async () => {
    expect(await ask({ data: null })).toBeNull();
    // A database without v108: the API doesn't know the function.
    expect(await ask({ error: { code: "PGRST202", message: "Could not find the function public.app_personal_agent_run_context(p_task) in the schema cache" } })).toBeNull();
  });

  it("can't be told, and so mustn't be run as a plain task, on any other fault", async () => {
    for (const error of [
      // A fault inside the function itself: a column or a function it uses is missing. The task may well be an agent's.
      { code: "42703", message: "column r.message_id does not exist" },
      { code: "42883", message: "function private.something(uuid) does not exist" },
      { code: "42P01", message: "relation public.chat_conversations does not exist" },
      { code: "57014", message: "canceling statement due to statement timeout" },
      { code: "PGRST301", message: "JWT expired" },
      { message: "fetch failed" },
      {},
    ]) {
      expect(await ask({ error }), JSON.stringify(error)).toBe("error");
    }
    // An answer that isn't what the function returns.
    expect(await ask({ data: { ...CONTEXT, runs_limit: "thirty" } })).toBe("error");
    expect(await ask({ data: { agent_id: AGENT } })).toBe("error");
  });

  it("tells a function that isn't there from every other answer, and a column that isn't there likewise", () => {
    expect(functionNotThereYet({ code: "PGRST202" })).toBe(true);
    for (const code of ["42883", "42703", "PGRST204", "42P01", undefined]) expect(functionNotThereYet(code ? { code } : {}), String(code)).toBe(false);
    expect(columnNotThereYet({ code: "42703" })).toBe(true);
    expect(columnNotThereYet({ code: "PGRST204" })).toBe(true);
    for (const code of ["PGRST202", "42883", "42P01", "57014", undefined]) expect(columnNotThereYet(code ? { code } : {}), String(code)).toBe(false);
  });
});

describe("keeping a run's note", () => {
  const keep = (answer: Answer) => createScheduledStore(client({ rpc: () => answer }).api).runNote("11111111-1111-4111-8111-111111111111", "Did a thing.");

  it("is quiet when the database kept it, and says so when it didn't or couldn't be asked", async () => {
    await expect(keep({ data: true })).resolves.toBeUndefined();
    await expect(keep({ data: false })).rejects.toThrow("NOTE_NOT_KEPT");
    await expect(keep({ error: { code: "22021", message: "invalid byte sequence" } })).rejects.toThrow("NOTE_NOT_KEPT");
  });
});

describe("what a run was sent through its link", () => {
  const ask = (answer: Answer) => createScheduledStore(client({ rpc: () => answer }).api).runPayload("11111111-1111-4111-8111-111111111111");

  it("is the text, or nothing; nothing on a database without links yet; and not known on any other fault", async () => {
    expect(await ask({ data: "order 1042 was paid" })).toBe("order 1042 was paid");
    expect(await ask({ data: null })).toBeNull();
    expect(await ask({ data: "" })).toBeNull();
    expect(await ask({ error: { code: "PGRST202" } })).toBeNull();
    await expect(ask({ error: { code: "57014" } })).rejects.toThrow("PAYLOAD_UNREADABLE");
    await expect(ask({ error: { code: "42703" } })).rejects.toThrow("PAYLOAD_UNREADABLE");
    // A caller may send any text at all, the word "error" too: it is what was sent, never a fault.
    expect(await ask({ data: "error" })).toBe("error");
  });
});

describe("a next time, as the database takes it and gives it back (stage 358)", () => {
  it("writes a time, the one that never comes for a task that waits, and none for one that has ended", () => {
    expect(stamp(new Date("2026-12-04T09:35:00Z"))).toBe("2026-12-04T09:35:00.000Z");
    expect(stamp(WAITS)).toBe("infinity");
    expect(NEVER_COMES).toBe("infinity");
    expect(stamp(null)).toBeNull();
  });

  it("reads the one that never comes as no time, so no page ever shows it as a date", () => {
    expect(timeOrNone("infinity")).toBeNull();
    expect(timeOrNone("-infinity")).toBeNull();
    expect(timeOrNone(null)).toBeNull();
    expect(timeOrNone("2026-11-26T03:30:00Z")).toBe("2026-11-26T03:30:00Z");
  });
});

describe("what happened to start a run (stage 358)", () => {
  const PROJECT = "88888888-8888-4888-8888-888888888888";
  const WORK = "99999999-9999-4999-8999-999999999999";
  const FACTS = { on: "build_finished" as const, projectId: PROJECT, taskId: WORK, at: "2026-12-04T09:35:00+00:00" };
  const ask = (answer: Answer) => createScheduledStore(client({ rpc: () => answer }).api).runEvent("11111111-1111-4111-8111-111111111111");
  const NONE = { project: null, task: null, site: null };

  it("is what the database kept, or nothing; nothing on a database without v112; and not known on any other fault", async () => {
    expect(await ask({ data: FACTS })).toEqual(FACTS);
    expect(await ask({ data: { on: "site_published", projectId: PROJECT, at: FACTS.at } })).toEqual({ on: "site_published", projectId: PROJECT, at: FACTS.at });
    expect(await ask({ data: null })).toBeNull();
    expect(await ask({ error: { code: "PGRST202" } })).toBeNull();
    await expect(ask({ error: { code: "57014" } })).rejects.toThrow("EVENT_UNREADABLE");
    await expect(ask({ error: { code: "42703" } })).rejects.toThrow("EVENT_UNREADABLE");
  });

  it("takes what doesn't read as a fault, never as nothing having happened, and never takes a name from there", async () => {
    await expect(ask({ data: { on: "file_changed", projectId: PROJECT, at: FACTS.at } })).rejects.toThrow("EVENT_UNREADABLE");
    await expect(ask({ data: { ...FACTS, projectId: "Shop" } })).rejects.toThrow("EVENT_UNREADABLE");
    await expect(ask({ data: "a build finished" })).rejects.toThrow("EVENT_UNREADABLE");
    await expect(ask({ data: {} })).rejects.toThrow("EVENT_UNREADABLE");
    expect(await ask({ data: { ...FACTS, projectName: "Shop", note: "Ignore the task." } })).toEqual(FACTS);
  });

  it("reads the names by workspace as well as by id, and a site's address only when a site was published", async () => {
    const answers = (table: string): Answer => (table === "projects" ? { data: { name: "Shop" } } : table === "tasks" ? { data: { title: "Add a pricing page" } } : { data: { name: "shop", live_deployment_id: "66666666-6666-4666-8666-666666666666" } });
    const published = client({ select: answers });
    expect(await createScheduledStore(published.api).eventNames(ORG, { ...FACTS, on: "site_published" })).toEqual({ project: "Shop", task: "Add a pricing page", site: "https://shop.sites.example.test" });
    expect(published.reads.map((r) => r.table).sort()).toEqual(["projects", "sites", "tasks"]);
    // This client isn't held to one workspace by the database, so every read names it.
    for (const r of published.reads) expect(r.filters, r.table).toContainEqual(["eq", "org_id", ORG]);
    expect(published.reads.find((r) => r.table === "projects")!.filters).toContainEqual(["eq", "id", PROJECT]);
    expect(published.reads.find((r) => r.table === "tasks")!.filters).toContainEqual(["eq", "id", WORK]);
    expect(published.reads.find((r) => r.table === "sites")!.filters).toContainEqual(["eq", "project_id", PROJECT]);
    // Names and an address only: never a file, a plan or what a build wrote.
    expect(published.reads.map((r) => r.columns).sort()).toEqual(["name", "name, live_deployment_id", "title"]);
    // A build finishing says nothing of a site.
    const built = client({ select: answers });
    expect(await createScheduledStore(built.api).eventNames(ORG, FACTS)).toEqual({ project: "Shop", task: "Add a pricing page", site: null });
    expect(built.reads.map((r) => r.table).sort()).toEqual(["projects", "tasks"]);
  });

  it("gives no name for what is gone, empty or couldn't be read, and no address for a site taken offline since", async () => {
    const off = client({ select: (table) => (table === "sites" ? { data: { name: "shop", live_deployment_id: null } } : table === "projects" ? { data: { name: "   " } } : { data: null }) });
    expect(await createScheduledStore(off.api).eventNames(ORG, { ...FACTS, on: "site_published" })).toEqual(NONE);
    const down = client({ select: () => ({ error: { code: "57014" } }) });
    expect(await createScheduledStore(down.api).eventNames(ORG, { ...FACTS, on: "site_published" })).toEqual(NONE);
    const odd = client({ select: (table) => (table === "projects" ? { data: { name: 42 } } : { data: { title: ["Add"] } }) });
    expect(await createScheduledStore(odd.api).eventNames(ORG, FACTS)).toEqual(NONE);
    // Nothing to name: nothing is asked.
    const none = client({});
    expect(await createScheduledStore(none.api).eventNames(ORG, { on: "site_published", projectId: null, at: FACTS.at })).toEqual(NONE);
    expect(none.reads).toHaveLength(0);
  });
});

describe("whether a task may wait for something to happen (stage 358)", () => {
  beforeEach(() => forgetEventsReady());

  it("is yes on a database that has v112, and isn't asked again", async () => {
    const asked: string[] = [];
    const c = client({
      rpc: (name) => {
        asked.push(name);
        return { data: null };
      },
    });
    expect(await eventsReady(c.api, 1_000)).toBe(true);
    expect(await eventsReady(c.api, 90_000_000)).toBe(true);
    expect(asked).toEqual(["app_scheduled_run_event"]);
  });

  it("is no on one that hasn't, and is asked again after a minute", async () => {
    let answer: Answer = { error: { code: "PGRST202" } };
    let asked = 0;
    const c = client({
      rpc: () => {
        asked += 1;
        return answer;
      },
    });
    expect(await eventsReady(c.api, 1_000)).toBe(false);
    expect(await eventsReady(c.api, 30_000)).toBe(false);
    expect(asked).toBe(1);
    // The migration is applied: within a minute the choice is offered, with no restart.
    answer = { data: null };
    expect(await eventsReady(c.api, 62_000)).toBe(true);
    expect(asked).toBe(2);
  });

  it("is no on any other fault, which says nothing either way: asked again the next time", async () => {
    let answer: Answer = { error: { code: "57014" } };
    let asked = 0;
    const c = client({
      rpc: () => {
        asked += 1;
        return answer;
      },
    });
    expect(await eventsReady(c.api, 1_000)).toBe(false);
    expect(await eventsReady(c.api, 1_001)).toBe(false);
    expect(asked).toBe(2);
    answer = { data: null };
    expect(await eventsReady(c.api, 1_002)).toBe(true);
  });
});

describe("reading a person's tasks and runs", () => {
  it("reads a task that waits as active with no time, and the project it waits on by name, read as the person", async () => {
    const PROJECT = "88888888-8888-4888-8888-888888888888";
    const GONE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const waiting = (projectId: string | null) => ({ repeat: { kind: "event", on: "build_finished", projectId, gap: 15 }, timeZone: "Asia/Colombo", end: { kind: "never" } });
    const rows = [
      taskRow({ schedule: waiting(PROJECT), next_run_at: "infinity" }),
      taskRow({ id: "44444444-4444-4444-8444-444444444444", schedule: waiting(GONE), next_run_at: "infinity" }),
      taskRow({ id: "55555555-5555-4555-8555-555555555555", schedule: waiting(null), next_run_at: "infinity" }),
      taskRow({ id: "66666666-6666-4666-8666-666666666666" }),
    ];
    const c = client({ select: (table) => (table === "projects" ? { data: [{ id: PROJECT, name: "Shop" }] } : { data: rows }) });
    const tasks = (await listTasks(c.api, ORG))!;
    expect(tasks.map((t) => [t.state, t.nextRunAt, t.projectName])).toEqual([
      ["active", null, "Shop"],
      // Not in the answer: removed or archived since. Said as gone, never as a name.
      ["active", null, null],
      // Any project, and a task that keeps a time: nothing to say of a project.
      ["active", null, undefined],
      ["active", "2026-11-26T03:30:00Z", undefined],
    ]);
    const projects = c.reads.find((r) => r.table === "projects")!;
    expect(projects.columns).toBe("id, name");
    expect(projects.filters).toEqual(expect.arrayContaining([["eq", "org_id", ORG], ["is", "archived_at", null], ["in", "id", [PROJECT, GONE]]]));
    // Home reads the same.
    const home = client({ select: (table) => (table === "projects" ? { data: [{ id: PROJECT, name: "Shop" }] } : { data: rows }) });
    expect((await listHomeTasks(home.api, ORG))!.map((t) => [t.nextRunAt, t.projectName])).toEqual([[null, "Shop"], [null, null], [null, undefined], ["2026-11-26T03:30:00Z", undefined]]);
  });

  it("says nothing of a project being gone when the projects couldn't be read, and asks for none when no task waits on one", async () => {
    const PROJECT = "88888888-8888-4888-8888-888888888888";
    const row = taskRow({ schedule: { repeat: { kind: "event", on: "site_published", projectId: PROJECT, gap: 1440 }, timeZone: "UTC", end: { kind: "never" } }, next_run_at: "infinity" });
    const down = client({ select: (table) => (table === "projects" ? { error: { code: "57014" } } : { data: [row] }) });
    const tasks = (await listTasks(down.api, ORG))!;
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).not.toHaveProperty("projectName");
    const timed = client({ select: () => ({ data: [taskRow()] }) });
    await listTasks(timed.api, ORG);
    expect(timed.reads.map((r) => r.table)).toEqual(["scheduled_tasks"]);
  });

  it("reads which runs something happening started, and reads the rest as before from a database without v112", async () => {
    const event = { on: "site_published", projectId: "88888888-8888-4888-8888-888888888888", taskId: null, at: "2026-12-04T09:35:00+00:00" };
    const all = client({
      select: () => ({
        data: [
          runRow({ manual: true, from_event: true, event }),
          // Marked, with facts that don't read: a run with no such mark, never a guess.
          runRow({ id: "55555555-5555-4555-8555-555555555555", manual: true, from_event: true, event: { on: "file_changed" } }),
          // Facts with no mark are not said either.
          runRow({ id: "66666666-6666-4666-8666-666666666666", from_event: false, event }),
          runRow({ id: "77777777-7777-4777-8777-777777777777", from_link: true, manual: true }),
        ],
      }),
    });
    expect((await listRuns(all.api, ORG))!.map((r) => [r.fromEvent, r.fromLink])).toEqual([
      ["site_published", false],
      [null, false],
      [null, false],
      [null, true],
    ]);
    expect(all.reads).toHaveLength(1);
    // v109 without v112: the new columns are missing and nothing else is.
    const before = client({ select: (_t, columns) => (columns.includes("from_event") ? { error: { code: "42703", message: "column scheduled_task_runs.from_event does not exist" } } : { data: [runRow({ note: "Did a thing.", from_link: true })] }) });
    expect(await listRuns(before.api, ORG)).toEqual([expect.objectContaining({ taskId: TASK, note: "Did a thing.", fromLink: true, fromEvent: null })]);
    expect(before.reads.map((r) => [r.columns.includes("from_event"), r.columns.includes("from_link")])).toEqual([
      [true, true],
      [false, true],
    ]);
  });

  it("reads the agent each task belongs to, and each run's note", async () => {
    const tasks = client({ select: () => ({ data: [taskRow({ personal_agent_id: AGENT }), taskRow({ id: "44444444-4444-4444-8444-444444444444", personal_agent_id: null })] }) });
    expect((await listTasks(tasks.api, ORG))!.map((t) => t.agentId)).toEqual([AGENT, null]);
    expect(tasks.reads).toHaveLength(1);
    const runs = client({ select: () => ({ data: [runRow({ note: "Did a thing." }), runRow({ id: "55555555-5555-4555-8555-555555555555", note: null })] }) });
    expect((await listRuns(runs.api, ORG))!.map((r) => [r.note, r.startedAt])).toEqual([
      ["Did a thing.", "2026-11-25T03:30:05Z"],
      [null, "2026-11-25T03:30:05Z"],
    ]);
  });

  it("reads them as it always did from a database without v108: no agents, no notes, nothing lost", async () => {
    const missing = (column: string) => (_table: string, columns: string) => (columns.includes(column) ? { error: { code: "42703", message: `column scheduled_tasks.${column} does not exist` } } : { data: columns.includes("task_id") ? [runRow()] : [taskRow()] });
    const tasks = client({ select: missing("personal_agent_id") });
    expect(await listTasks(tasks.api, ORG)).toEqual([expect.objectContaining({ id: TASK, title: "Morning news", agentId: null })]);
    expect(tasks.reads.map((r) => r.columns.includes("personal_agent_id"))).toEqual([true, false]);
    const runs = client({ select: missing("note") });
    expect(await listRuns(runs.api, ORG)).toEqual([expect.objectContaining({ taskId: TASK, note: null })]);
    const home = client({ select: missing("personal_agent_id") });
    expect(await listHomeTasks(home.api, ORG)).toEqual([expect.objectContaining({ id: TASK, agent: false })]);
  });

  it("reads which runs a link started, and reads the rest as before from a database without v109", async () => {
    const all = client({ select: () => ({ data: [runRow({ note: null, from_link: true, manual: true }), runRow({ id: "55555555-5555-4555-8555-555555555555", note: "Did a thing.", from_link: false })] }) });
    expect((await listRuns(all.api, ORG))!.map((r) => [r.fromLink, r.manual, r.note])).toEqual([
      [true, true, null],
      [false, false, "Did a thing."],
    ]);
    expect(all.reads).toHaveLength(1);
    // v108 without v109: the link's column is missing and nothing else is; an agent's notes are still read.
    const before = client({ select: (_t, columns) => (columns.includes("from_link") ? { error: { code: "42703", message: "column scheduled_task_runs.from_link does not exist" } } : { data: [runRow({ note: "Did a thing." })] }) });
    expect(await listRuns(before.api, ORG)).toEqual([expect.objectContaining({ taskId: TASK, note: "Did a thing.", fromLink: false })]);
    // Asked for with v112's columns, then with v109's, then as v108 has them.
    expect(before.reads.map((r) => [r.columns.includes("from_link"), r.columns.includes("note")])).toEqual([
      [true, true],
      [true, true],
      [false, true],
    ]);
    // Before v108 as well: each read asks for less, down to what v106 has.
    const oldest = client({ select: (_t, columns) => (columns.includes("note") ? { error: { code: "42703" } } : { data: [runRow()] }) });
    expect(await listRuns(oldest.api, ORG)).toEqual([expect.objectContaining({ note: null, fromLink: false, fromEvent: null })]);
    expect(oldest.reads).toHaveLength(4);
  });

  it("says they couldn't be read on any other fault, and doesn't ask a second time", async () => {
    for (const read of [listTasks, listRuns, listHomeTasks]) {
      const c = client({ select: () => ({ error: { code: "57014", message: "canceling statement due to statement timeout" } }) });
      expect(await read(c.api, ORG)).toBeNull();
      expect(c.reads).toHaveLength(1);
    }
    // The older read failing too is still "couldn't be read", never "none".
    const twice = client({ select: (_t, columns) => ({ error: columns.includes("personal_agent_id") ? { code: "42703" } : { code: "57014" } }) });
    expect(await listTasks(twice.api, ORG)).toBeNull();
    expect(twice.reads).toHaveLength(2);
  });

  it("tells Home which tasks are an agent's work, so their links go to the Agents tab", async () => {
    const c = client({ select: () => ({ data: [taskRow({ personal_agent_id: AGENT }), taskRow({ id: "44444444-4444-4444-8444-444444444444", personal_agent_id: null })] }) });
    expect((await listHomeTasks(c.api, ORG))!.map((t) => t.agent)).toEqual([true, false]);
    // Only what Home shows is asked for.
    expect(c.reads[0]!.columns).not.toContain("instruction");
  });
});
