-- Histórico de campeões semanais: congela o 1º lugar quando a semana encerra.

create table if not exists public.weekly_champions (
  week_start date primary key,
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  total_points integer not null,
  best_score integer not null,
  avg_score numeric not null,
  attempts_count integer not null,
  avg_duration_seconds integer not null,
  any_apto boolean not null default false,
  level integer not null default 1,
  finalized_at timestamptz not null default now()
);

alter table public.weekly_champions enable row level security;

drop policy if exists "weekly_champions_select_authenticated" on public.weekly_champions;
create policy "weekly_champions_select_authenticated"
  on public.weekly_champions
  for select
  to authenticated
  using (true);

create or replace function public._weekly_leaderboard_rows(p_week date)
returns table (
  user_id uuid,
  full_name text,
  week_start date,
  best_score integer,
  avg_score numeric,
  attempts_count integer,
  avg_duration_seconds integer,
  total_points integer,
  any_apto boolean,
  level integer
)
language sql
security definer
set search_path = public
as $$
  with w as (
    select p_week as ws
  )
  select
    p.id as user_id,
    p.full_name,
    public.week_start(a.created_at) as week_start,
    max(a.score)::int as best_score,
    round(avg(a.score)::numeric, 1) as avg_score,
    count(*)::int as attempts_count,
    coalesce(round(avg(a.duration_seconds)::numeric, 0), 0)::int as avg_duration_seconds,
    sum(a.points)::int as total_points,
    bool_or(a.apto) as any_apto,
    (p.exam_completions + 1)::int as level
  from public.attempts a
  join public.profiles p on p.id = a.user_id
  cross join w
  where p.active = true
    and a.mode = 'exam'
    and public.week_start(a.created_at) = w.ws
  group by p.id, p.full_name, p.exam_completions, public.week_start(a.created_at)
  order by total_points desc, best_score desc, avg_score desc, attempts_count desc, avg_duration_seconds asc;
$$;

create or replace function public.finalize_week(p_week date)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  if p_week >= public.week_start(now()) then
    return;
  end if;

  if exists (select 1 from public.weekly_champions where week_start = p_week) then
    return;
  end if;

  select *
  into r
  from public._weekly_leaderboard_rows(p_week)
  limit 1;

  if r.user_id is null then
    return;
  end if;

  insert into public.weekly_champions (
    week_start,
    user_id,
    full_name,
    total_points,
    best_score,
    avg_score,
    attempts_count,
    avg_duration_seconds,
    any_apto,
    level
  )
  values (
    p_week,
    r.user_id,
    r.full_name,
    r.total_points,
    r.best_score,
    r.avg_score,
    r.attempts_count,
    r.avg_duration_seconds,
    r.any_apto,
    r.level
  );
end;
$$;

create or replace function public.finalize_completed_weeks()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  w date;
begin
  for w in
    select distinct public.week_start(a.created_at) as ws
    from public.attempts a
    where a.mode = 'exam'
      and public.week_start(a.created_at) < public.week_start(now())
    except
    select wc.week_start from public.weekly_champions wc
    order by 1
  loop
    perform public.finalize_week(w);
  end loop;
end;
$$;

create or replace function public.get_weekly_champions()
returns table (
  week_start date,
  user_id uuid,
  full_name text,
  total_points integer,
  best_score integer,
  avg_score numeric,
  attempts_count integer,
  avg_duration_seconds integer,
  any_apto boolean,
  level integer,
  finalized_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.finalize_completed_weeks();

  return query
  select
    wc.week_start,
    wc.user_id,
    wc.full_name,
    wc.total_points,
    wc.best_score,
    wc.avg_score,
    wc.attempts_count,
    wc.avg_duration_seconds,
    wc.any_apto,
    wc.level,
    wc.finalized_at
  from public.weekly_champions wc
  order by wc.week_start desc;
end;
$$;

create or replace function public.get_weekly_leaderboard(p_week date default null)
returns table (
  user_id uuid,
  full_name text,
  week_start date,
  best_score integer,
  avg_score numeric,
  attempts_count integer,
  avg_duration_seconds integer,
  total_points integer,
  any_apto boolean,
  level integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.finalize_completed_weeks();

  return query
  select *
  from public._weekly_leaderboard_rows(coalesce(p_week, public.week_start(now())));
end;
$$;

select public.finalize_completed_weeks();

grant execute on function public.finalize_week(date) to authenticated;
grant execute on function public.finalize_completed_weeks() to authenticated;
grant execute on function public.get_weekly_champions() to authenticated;
grant execute on function public.get_weekly_leaderboard(date) to authenticated;
