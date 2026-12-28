-- Farbaek schema v112: a task that starts when something happens (stage 358, ADR 0360). Additions only: nothing is taken away,
-- and no function of v106, v108 or v109 is replaced.
--
-- A task runs at its times (v106), or when its link is called (v109). This is the third way: the task waits, and something that
-- happens in its workspace starts it. Three things can: a build finishes, a task is verified, a site is published. The database
-- sees each of them itself, in the very write that makes it true, and queues one run of every task that waits for it, exactly as
-- its owner's "Run now" would: through app_scheduled_task_run_now, as the owner, so every check that function makes holds here.
--
-- A task that waits keeps a next time of 'infinity'. It stays active and is never due by the clock, so every function of v106
-- treats it as it treats any active task. What it waits for is in its schedule, written by the server:
--   { "repeat": { "kind": "event", "on": "build_finished", "projectId": null or a project's id, "gap": minutes }, ... }
--
-- Nothing here can fail the write that caused it. Each trigger does its work inside a block that swallows any error, takes only
-- rows nobody else holds (never waiting for one), and starts a bounded number of tasks.

-- scheduled_tasks is read every minute by the runner, and agent_runs, tasks and sites on every page that shows work: a change
-- that can't have its lock in five seconds gives up, to be run again.
set local lock_timeout = '5s';

-- What the latest thing that happened left for the run it queued, the due time of that one run, and when something last started
-- this task. Ids and a time only: the names are read again when the run is made.
alter table public.scheduled_tasks add column event_facts jsonb check (event_facts is null or jsonb_typeof(event_facts) = 'object');
alter table public.scheduled_tasks add column event_due timestamptz;
alter table public.scheduled_tasks add column event_last_at timestamptz;
-- On a run: that something happening started it, and what.
alter table public.scheduled_task_runs add column from_event boolean not null default false;
alter table public.scheduled_task_runs add column event jsonb check (event is null or jsonb_typeof(event) = 'object');

-- The tasks that wait, by workspace and by what they wait for: read in every write that finishes a build, verifies a task or
-- publishes a site, so that write finds "none" at once in a workspace that has none.
create index scheduled_tasks_waiting on public.scheduled_tasks (org_id, ((schedule -> 'repeat' ->> 'on')))
  where state = 'active' and archived_at is null and (schedule -> 'repeat' ->> 'kind') = 'event';

-- Something happened in a workspace. Queues one run of each active task there that waits for it, and returns how many it started.
-- Those that something never started come first, then those started longest ago, so where more tasks wait than can be started at
-- once, each has its turn. A task is passed over when:
--   - it waits on another project;
--   - a run of it is already queued or under way (started by hand, by its link, or by something that happened);
--   - something started it less than its gap ago (its own gap, and never under 15 minutes whatever its schedule says);
--   - its owner may no longer use AI in the workspace, or "Run now" would refuse it for any other reason;
--   - the workspace's agents are paused, when no run could be made: its gap is not used up by that;
--   - its row is held by another change at this instant.
-- What is passed over is dropped, never kept for later. At most 20 tasks are started by one thing that happened.
create function private.scheduled_fire_event(p_org uuid, p_on text, p_project uuid, p_task uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
  v_gap integer;
  v_ok boolean;
  v_started integer := 0;
  v_facts jsonb;
begin
  if p_org is null or p_on is null or p_on not in ('build_finished', 'task_verified', 'site_published') then
    return 0;
  end if;
  if private.agents_paused(p_org) then
    return 0;
  end if;
  v_facts := jsonb_build_object(
    'on', p_on, 'projectId', p_project, 'taskId', p_task,
    'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  for v in
    select t.id, t.org_id, t.owner_id, t.schedule -> 'repeat' ->> 'gap' as gap, t.event_last_at
    from public.scheduled_tasks t
    where t.org_id = p_org and t.state = 'active' and t.archived_at is null
      and (t.schedule -> 'repeat' ->> 'kind') = 'event'
      and (t.schedule -> 'repeat' ->> 'on') = p_on
      and ((t.schedule -> 'repeat' ->> 'projectId') is null or lower(t.schedule -> 'repeat' ->> 'projectId') = p_project::text)
      and t.resume_at is null
      -- The shortest gap there is. Tasks resting inside it don't take the places of those that could start.
      and (t.event_last_at is null or t.event_last_at <= now() - interval '15 minutes')
    order by t.event_last_at nulls first, t.created_at, t.id
    limit 100
    for update skip locked
  loop
    v_gap := greatest(15, case when v.gap ~ '^[0-9]{1,5}$' then v.gap::integer else 1440 end);
    if v.event_last_at is not null and v.event_last_at > now() - make_interval(mins => v_gap) then
      continue;
    end if;
    -- As the task's owner, through "Run now" itself.
    v_ok := true;
    begin
      perform public.app_scheduled_task_run_now(v.org_id, v.owner_id, v.id);
    exception
      when sqlstate 'P0001' then
        v_ok := false;
      when insufficient_privilege then
        v_ok := false;
    end;
    if not v_ok then
      continue;
    end if;
    -- What happened belongs to the run just queued: the one whose due time is the task's next time now.
    update public.scheduled_tasks t set event_facts = v_facts, event_due = t.next_run_at, event_last_at = now() where t.id = v.id;
    v_started := v_started + 1;
    exit when v_started >= 20;
  end loop;
  return v_started;
end;
$$;
revoke all on function private.scheduled_fire_event(uuid, text, uuid, uuid) from public, anon, authenticated;

-- A build finished: its run ended with a change to show for it (applied, waiting for review, or kept as a partial change). One
-- that failed, was cancelled or was cut off starts nothing, and nor does one that changed no files or whose change the rules
-- stopped: there is nothing there to write about.
create function private.scheduled_on_build_finished()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    if exists (select 1 from public.change_proposals p where p.id = new.proposal_id and p.status = 'blocked') then
      return null;
    end if;
    perform private.scheduled_fire_event(new.org_id, 'build_finished', new.project_id, new.task_id);
  exception when others then
    null;
  end;
  return null;
end;
$$;
revoke all on function private.scheduled_on_build_finished() from public, anon, authenticated;
create trigger scheduled_tasks_on_build_finished after update on public.agent_runs
  for each row when (new.status = 'finished' and old.status is distinct from 'finished' and new.proposal_id is not null)
  execute function private.scheduled_on_build_finished();

-- A task was verified: its checks passed.
create function private.scheduled_on_task_verified()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.scheduled_fire_event(new.org_id, 'task_verified', new.project_id, new.id);
  exception when others then
    null;
  end;
  return null;
end;
$$;
revoke all on function private.scheduled_on_task_verified() from public, anon, authenticated;
create trigger scheduled_tasks_on_task_verified after update on public.tasks
  for each row when (new.state = 'VERIFIED' and old.state is distinct from 'VERIFIED')
  execute function private.scheduled_on_task_verified();

-- A site was published: its live version became another one (a first publish, a new version, or an older one put back). A site
-- taken offline has no live version, and starts nothing.
create function private.scheduled_on_site_published()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.scheduled_fire_event(new.org_id, 'site_published', new.project_id, null);
  exception when others then
    null;
  end;
  return null;
end;
$$;
revoke all on function private.scheduled_on_site_published() from public, anon, authenticated;
create trigger scheduled_tasks_on_site_published after update on public.sites
  for each row when (new.live_deployment_id is not null and new.live_deployment_id is distinct from old.live_deployment_id)
  execute function private.scheduled_on_site_published();

-- What was left for a run goes when that run can no longer come: the task was paused, removed or ended, or went back to waiting. A Run now, or a call of the task's link, that arrives before the queued run is made takes that run's place, and what
-- happened stays for it.
create function private.scheduled_event_dropped()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.event_facts := null;
  new.event_due := null;
  return new;
end;
$$;
revoke all on function private.scheduled_event_dropped() from public, anon, authenticated;
create trigger scheduled_tasks_event_dropped before update on public.scheduled_tasks
  for each row when (
    old.event_due is not null and new.event_due is not distinct from old.event_due
    and (new.state <> 'active' or new.archived_at is not null or new.next_run_at is null or new.next_run_at = 'infinity'))
  execute function private.scheduled_event_dropped();

-- A run that something started and that was passed over (its owner's plan was used up, or the server was down past it) used
-- nothing: its gap is given back, so the next thing that happens can start the task.
create function private.scheduled_event_passed_over()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.scheduled_tasks t set event_last_at = null
  where t.id = new.task_id and t.event_last_at is not null and (new.from_event or t.event_due = new.due_at);
  return null;
end;
$$;
revoke all on function private.scheduled_event_passed_over() from public, anon, authenticated;
create trigger scheduled_task_runs_event_passed_over after update on public.scheduled_task_runs
  for each row when (new.status = 'skipped' and old.status is distinct from 'skipped')
  execute function private.scheduled_event_passed_over();

-- What happened to start this run, for the runner, which asks for every run. It is given to the run it queued, or to the one that
-- took that run's place, and to no other: asked a second time, for another try of the same run, the answer is the same. Null when
-- there is nothing.
create function public.app_scheduled_run_event(p_run uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task uuid;
  v_run_due timestamptz;
  v_from_event boolean;
  v_event jsonb;
  v_waiting jsonb;
  v_due timestamptz;
begin
  select r.task_id into v_task from public.scheduled_task_runs r where r.id = p_run;
  if not found then
    return null;
  end if;
  -- The task's row is locked before the run's, as everywhere else that takes both (v106).
  select t.event_facts, t.event_due into v_waiting, v_due from public.scheduled_tasks t where t.id = v_task for update;
  select r.due_at, r.from_event, r.event into v_run_due, v_from_event, v_event from public.scheduled_task_runs r where r.id = p_run for update;
  if v_from_event then
    return v_event;
  end if;
  if v_due is null then
    return null;
  end if;
  if v_due <= v_run_due then
    update public.scheduled_task_runs r set from_event = true, event = v_waiting where r.id = p_run;
    update public.scheduled_tasks t set event_facts = null, event_due = null where t.id = v_task;
    return v_waiting;
  end if;
  return null;
end;
$$;

revoke all on function public.app_scheduled_run_event(uuid) from public, anon, authenticated;
grant execute on function public.app_scheduled_run_event(uuid) to service_role;
