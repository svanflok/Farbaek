/**
 * Schedules (stage 271, ADR 0278): when a task runs next, in the person's own time zone, across changes of clocks, short months and
 * the ways a schedule ends; and how it's said.
 */
import { describe, expect, it } from "vitest";
import { WAITS, describeSchedule, instantOf, nextRun, nextTime, scheduleSchema, shortestGapMinutes, wallClock, type Schedule, type TimedRepeat, type TimedSchedule } from "./schedule";

const at = (iso: string) => new Date(iso);
const sched = (repeat: TimedRepeat, timeZone = "Asia/Colombo", end: Schedule["end"] = { kind: "never" }): TimedSchedule => ({ repeat, timeZone, end });

describe("a wall-clock time in a time zone", () => {
  it("is the instant that zone's clocks show it, half-hour offsets included", () => {
    // Sri Lanka is 5:30 ahead of UTC all year.
    expect(instantOf("Asia/Colombo", { y: 2026, m: 11, d: 25, h: 9, mi: 0 }).toISOString()).toBe("2026-11-25T03:30:00.000Z");
    expect(wallClock("Asia/Colombo", at("2026-11-25T03:30:00Z"))).toEqual({ y: 2026, m: 11, d: 25, h: 9, mi: 0 });
    expect(instantOf("UTC", { y: 2026, m: 1, d: 1, h: 0, mi: 0 }).toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("lands just after a gap when the clocks skip it, and takes the first of a time that comes twice", () => {
    // New York, 8 March 2026: 02:00 jumps to 03:00. 02:30 doesn't exist: taken at the old offset, it's 03:30 on the new clock.
    const gap = instantOf("America/New_York", { y: 2026, m: 3, d: 8, h: 2, mi: 30 });
    expect(gap.toISOString()).toBe("2026-03-08T07:30:00.000Z");
    expect(wallClock("America/New_York", gap)).toMatchObject({ h: 3, mi: 30 });
    // 1 November 2026: 01:30 comes twice (EDT then EST): the first, at 05:30 UTC.
    expect(instantOf("America/New_York", { y: 2026, m: 11, d: 1, h: 1, mi: 30 }).toISOString()).toBe("2026-11-01T05:30:00.000Z");
  });
});

describe("when a schedule runs next", () => {
  it("runs every day at its time, today when that's still ahead and tomorrow when it's past", () => {
    const s = sched({ kind: "daily", time: "09:00" });
    expect(nextRun(s, at("2026-11-25T00:00:00Z"))!.toISOString()).toBe("2026-11-25T03:30:00.000Z");
    expect(nextRun(s, at("2026-11-25T03:30:00Z"))!.toISOString()).toBe("2026-11-26T03:30:00.000Z");
  });

  it("keeps the wall-clock time across a change of clocks", () => {
    const s = sched({ kind: "daily", time: "09:00" }, "America/New_York");
    // 7 March is EST (UTC-5): 14:00 UTC. 8 March is EDT (UTC-4): 13:00 UTC.
    expect(nextRun(s, at("2026-03-07T00:00:00Z"))!.toISOString()).toBe("2026-03-07T14:00:00.000Z");
    expect(nextRun(s, at("2026-03-07T14:00:00Z"))!.toISOString()).toBe("2026-03-08T13:00:00.000Z");
  });

  it("skips the weekend on weekdays, and runs only on a weekly schedule's days", () => {
    // 27 November 2026 is a Friday.
    const weekdays = sched({ kind: "weekdays", time: "08:00" }, "UTC");
    expect(nextRun(weekdays, at("2026-11-27T08:00:00Z"))!.toISOString()).toBe("2026-11-30T08:00:00.000Z");
    const weekly = sched({ kind: "weekly", days: [1, 4], time: "16:00" }, "UTC");
    expect(nextRun(weekly, at("2026-11-27T00:00:00Z"))!.toISOString()).toBe("2026-11-30T16:00:00.000Z");
    expect(nextRun(weekly, at("2026-11-30T16:00:00Z"))!.toISOString()).toBe("2026-12-03T16:00:00.000Z");
  });

  it("runs a day of the month a shorter month lacks on that month's last day", () => {
    const s = sched({ kind: "monthly", day: 31, time: "09:00" }, "UTC");
    expect(nextRun(s, at("2027-01-31T09:00:00Z"))!.toISOString()).toBe("2027-02-28T09:00:00.000Z");
    expect(nextRun(s, at("2027-02-28T09:00:00Z"))!.toISOString()).toBe("2027-03-31T09:00:00.000Z");
    // A leap year's February.
    expect(nextRun(s, at("2028-02-01T00:00:00Z"))!.toISOString()).toBe("2028-02-29T09:00:00.000Z");
  });

  it("runs hourly by the zone's own minutes", () => {
    // On the hour in Sri Lanka is half past in UTC.
    const s = sched({ kind: "hourly", minute: 0 });
    expect(nextRun(s, at("2026-11-25T03:10:00Z"))!.toISOString()).toBe("2026-11-25T03:30:00.000Z");
    expect(nextRun(s, at("2026-11-25T03:30:00Z"))!.toISOString()).toBe("2026-11-25T04:30:00.000Z");
  });

  it("runs a one-off at its time, and never after it", () => {
    const s = sched({ kind: "once", date: "2026-12-01", time: "17:00" });
    expect(nextRun(s, at("2026-11-25T00:00:00Z"))!.toISOString()).toBe("2026-12-01T11:30:00.000Z");
    expect(nextRun(s, at("2026-12-01T11:30:00Z"))).toBeNull();
    // It is over by its time, not by a count: a run made by hand beforehand leaves it standing, and a task that has run before
    // can be given a one-off time ahead.
    expect(nextRun(s, at("2026-11-25T00:00:00Z"), 1)!.toISOString()).toBe("2026-12-01T11:30:00.000Z");
    expect(nextRun(s, at("2026-12-01T11:30:00Z"), 0)).toBeNull();
  });

  it("keeps an hourly task on its minute where the clocks move by half an hour", () => {
    // Lord Howe Island puts its clocks back 30 minutes on 5 April 2026 and forward 30 on 4 October: an hour of minutes can miss "00".
    const s = sched({ kind: "hourly", minute: 0 }, "Australia/Lord_Howe");
    for (const from of ["2026-04-04T13:00:00Z", "2026-04-04T14:30:00Z", "2026-04-04T15:10:00Z", "2026-10-03T14:00:00Z", "2026-10-03T15:20:00Z", "2026-10-03T16:05:00Z"]) {
      const next = nextRun(s, at(from))!;
      expect(next.getTime()).toBeGreaterThan(at(from).getTime());
      expect(wallClock("Australia/Lord_Howe", next).mi).toBe(0);
    }
  });

  it("ends on its last day, that day included, or after its number of runs", () => {
    const until = sched({ kind: "daily", time: "09:00" }, "Asia/Colombo", { kind: "on", date: "2026-11-26" });
    expect(nextRun(until, at("2026-11-25T03:30:00Z"))!.toISOString()).toBe("2026-11-26T03:30:00.000Z");
    expect(nextRun(until, at("2026-11-26T03:30:00Z"))).toBeNull();
    const thrice = sched({ kind: "daily", time: "09:00" }, "Asia/Colombo", { kind: "after", runs: 3 });
    expect(nextRun(thrice, at("2026-11-25T00:00:00Z"), 2)).not.toBeNull();
    expect(nextRun(thrice, at("2026-11-25T00:00:00Z"), 3)).toBeNull();
  });

  it("always answers strictly after the moment asked about, so a run never repeats its own slot", () => {
    const s = sched({ kind: "weekly", days: [0, 1, 2, 3, 4, 5, 6], time: "00:00" }, "Pacific/Auckland");
    let t = at("2026-01-01T00:00:00Z");
    for (let k = 0; k < 400; k++) {
      const n = nextRun(s, t)!;
      expect(n.getTime()).toBeGreaterThan(t.getTime());
      // A day apart, give or take the hour the clocks change by.
      if (k > 0) expect(Math.abs(n.getTime() - t.getTime() - 86_400_000)).toBeLessThanOrEqual(3_600_000);
      t = n;
    }
  });
});

describe("a schedule as stored and as said", () => {
  it("refuses a time zone the runtime doesn't know, a time that isn't one, and no weekdays", () => {
    expect(scheduleSchema.safeParse(sched({ kind: "daily", time: "09:00" })).success).toBe(true);
    expect(scheduleSchema.safeParse(sched({ kind: "daily", time: "09:00" }, "Mars/Olympus")).success).toBe(false);
    expect(scheduleSchema.safeParse(sched({ kind: "daily", time: "24:00" })).success).toBe(false);
    expect(scheduleSchema.safeParse(sched({ kind: "weekly", days: [], time: "09:00" })).success).toBe(false);
    expect(scheduleSchema.safeParse(sched({ kind: "once", date: "2026-13-01", time: "09:00" })).success).toBe(false);
  });

  it("refuses a day the calendar lacks, and a zone that isn't one by name", () => {
    expect(scheduleSchema.safeParse(sched({ kind: "once", date: "2027-02-31", time: "09:00" })).success).toBe(false);
    expect(scheduleSchema.safeParse(sched({ kind: "once", date: "2027-02-29", time: "09:00" })).success).toBe(false);
    expect(scheduleSchema.safeParse(sched({ kind: "once", date: "2028-02-29", time: "09:00" })).success).toBe(true);
    expect(scheduleSchema.safeParse(sched({ kind: "daily", time: "09:00" }, "Asia/Colombo", { kind: "on", date: "2027-04-31" })).success).toBe(false);
    for (const zone of ["+05:30", "asia/colombo", "GMT+5", "Asia", ""]) expect(scheduleSchema.safeParse(sched({ kind: "daily", time: "09:00" }, zone)).success, zone).toBe(false);
    for (const zone of ["UTC", "Asia/Colombo", "America/Argentina/Buenos_Aires", "Etc/GMT+5", "Australia/Lord_Howe"]) expect(scheduleSchema.safeParse(sched({ kind: "daily", time: "09:00" }, zone)).success, zone).toBe(true);
  });

  it("says each schedule in a sentence", () => {
    expect(describeSchedule(sched({ kind: "daily", time: "09:00" }))).toBe("Every day at 9:00 AM, Colombo time.");
    expect(describeSchedule(sched({ kind: "weekdays", time: "08:30" }, "America/New_York"))).toBe("Monday to Friday at 8:30 AM, New York time.");
    expect(describeSchedule(sched({ kind: "weekly", days: [4, 1], time: "16:00" }))).toBe("Every Monday and Thursday at 4:00 PM, Colombo time.");
    expect(describeSchedule(sched({ kind: "monthly", day: 1, time: "00:05" }))).toBe("On the 1st of each month at 12:05 AM, Colombo time.");
    expect(describeSchedule(sched({ kind: "monthly", day: 31, time: "12:00" }))).toBe("On the 31st of each month at 12:00 PM (the last day of a shorter month), Colombo time.");
    expect(describeSchedule(sched({ kind: "hourly", minute: 15 }))).toBe("Every hour, at 15 minutes past.");
    expect(describeSchedule(sched({ kind: "once", date: "2026-12-01", time: "17:00" }))).toBe("Once, on 1 December 2026 at 5:00 PM, Colombo time.");
    expect(describeSchedule(sched({ kind: "daily", time: "09:00" }, "Asia/Colombo", { kind: "on", date: "2026-12-31" }))).toBe("Every day at 9:00 AM, Colombo time, until 31 December 2026.");
    expect(describeSchedule(sched({ kind: "daily", time: "09:00" }, "UTC", { kind: "after", runs: 5 }))).toBe("Every day at 9:00 AM, UTC, 5 times in all.");
  });
});

describe("a schedule that waits for something to happen (stage 358)", () => {
  const PROJECT = "88888888-8888-4888-8888-888888888888";
  const waits = (more: Record<string, unknown> = {}, end: Schedule["end"] = { kind: "never" }) => ({ repeat: { kind: "event", on: "build_finished", projectId: null, gap: 15, ...more }, timeZone: "Asia/Colombo", end });

  it("is what happens, where, and how often at most: one of the kinds, a project's id or none, one of three waits", () => {
    expect(scheduleSchema.safeParse(waits()).success).toBe(true);
    expect(scheduleSchema.safeParse(waits({ on: "task_verified", gap: 60 })).success).toBe(true);
    expect(scheduleSchema.safeParse(waits({ on: "site_published", projectId: PROJECT, gap: 1440 })).success).toBe(true);
    expect(scheduleSchema.safeParse(waits({ on: "file_changed" })).success).toBe(false);
    expect(scheduleSchema.safeParse(waits({ on: undefined })).success).toBe(false);
    expect(scheduleSchema.safeParse(waits({ projectId: "Shop" })).success).toBe(false);
    expect(scheduleSchema.safeParse(waits({ projectId: undefined })).success).toBe(false);
    // The shortest wait is 15 minutes, and only the three offered are taken: nothing in between, nothing a browser made up.
    for (const gap of [0, 1, 5, 14, 30, 61, 10_080, -15, 15.5, "15", null]) expect(scheduleSchema.safeParse(waits({ gap })).success, String(gap)).toBe(false);
    // Its time zone is still a real one: it is how the run is told when the thing happened.
    expect(scheduleSchema.safeParse({ ...waits(), timeZone: "Mars/Olympus" }).success).toBe(false);
  });

  it("has no end of its own: it waits until it is paused or removed", () => {
    expect(scheduleSchema.safeParse(waits({}, { kind: "after", runs: 3 })).success).toBe(false);
    expect(scheduleSchema.safeParse(waits({}, { kind: "on", date: "2027-01-01" })).success).toBe(false);
    // A timed schedule keeps its ends.
    expect(scheduleSchema.safeParse(sched({ kind: "daily", time: "09:00" }, "UTC", { kind: "after", runs: 3 })).success).toBe(true);
  });

  it("has no next time, whenever it is asked and however often it has run; a timed one is answered as ever", () => {
    const s = scheduleSchema.parse(waits());
    expect(nextTime(s, at("2026-12-04T00:00:00Z"))).toBe(WAITS);
    expect(nextTime(s, at("2040-01-01T00:00:00Z"), 5_000)).toBe(WAITS);
    const daily = sched({ kind: "daily", time: "09:00" });
    expect(nextTime(daily, at("2026-12-04T00:00:00Z"))).toEqual(nextRun(daily, at("2026-12-04T00:00:00Z")));
    expect(nextTime(daily, at("2026-12-04T00:00:00Z"))).toEqual(at("2026-12-04T03:30:00Z"));
    // One that has ended has none, and that is not waiting.
    expect(nextTime(sched({ kind: "once", date: "2026-01-01", time: "09:00" }), at("2026-12-04T00:00:00Z"))).toBeNull();
    expect(nextTime(sched({ kind: "daily", time: "09:00" }, "UTC", { kind: "after", runs: 2 }), at("2026-12-04T00:00:00Z"), 2)).toBeNull();
  });

  it("is said in a sentence, with the project's name when it is known", () => {
    expect(describeSchedule(scheduleSchema.parse(waits()))).toBe("When a build finishes in any project, at most once every 15 minutes.");
    expect(describeSchedule(scheduleSchema.parse(waits({ projectId: PROJECT, gap: 60 })), "Shop")).toBe("When a build finishes in Shop, at most once an hour.");
    expect(describeSchedule(scheduleSchema.parse(waits({ projectId: PROJECT, gap: 60 })))).toBe("When a build finishes in one project, at most once an hour.");
    // A timed schedule has no project to name.
    expect(describeSchedule(sched({ kind: "daily", time: "09:00" }), "Shop")).toBe("Every day at 9:00 AM, Colombo time.");
  });

  it("counts its own wait as the shortest time between two of its runs, which is what a plan is held to", () => {
    expect(shortestGapMinutes(scheduleSchema.parse(waits()).repeat)).toBe(15);
    expect(shortestGapMinutes(scheduleSchema.parse(waits({ gap: 60 })).repeat)).toBe(60);
    expect(shortestGapMinutes(scheduleSchema.parse(waits({ gap: 1440 })).repeat)).toBe(1440);
    expect(shortestGapMinutes({ kind: "hourly", minute: 0 })).toBe(60);
    expect(shortestGapMinutes({ kind: "daily", time: "09:00" })).toBeGreaterThanOrEqual(1440);
  });
});
