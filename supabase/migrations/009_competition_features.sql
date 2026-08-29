-- Campeão mensal congelado + streak de estudo.

create table if not exists public.monthly_champions (
  month_start date primary key,
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  exam_count integer not null,
  total_points integer not null,
  best_score integer not null,
  avg_score numeric not null,
  level integer not null default 1,
  any_apto boolean not null default false,
  finalized_at timestamptz not null default now()
);

alter table public.monthly_champions enable row level security;

drop policy if exists "monthly_champions_select_authenticated" on public.monthly_champions;
create policy "monthly_champions_select_authenticated"
  on public.monthly_champions
  for select
  to authenticated
  using (true);

create or replace function public._monthly_medalboard_rows(p_month date)
returns table (
  user_id uuid,
  full_name text,
  month_start date,
  exam_count integer,
  total_points integer,
  best_score integer,
  avg_score numeric,
  level integer,
  any_apto boolean
)
language sql
security definer
set search_path = public
as $$
  select
    p.id as user_id,
    p.full_name,
    public.month_start(a.created_at) as month_start,
    count(*)::int as exam_count,
    sum(a.points)::int as total_points,
    max(a.score)::int as best_score,
    round(avg(a.score)::numeric, 1) as avg_score,
    public.medal_level_from_exam_count(count(*)::int) as level,
    bool_or(a.apto) as any_apto
  from public.attempts a
  join public.profiles p on p.id = a.user_id
  where p.active = true
    and a.mode = 'exam'
    and public.month_start(a.created_at) = p_month
  group by p.id, p.full_name, public.month_start(a.created_at)
  order by exam_count desc, total_points desc, best_score desc, avg_score desc;
$$;

create or replace function public.finalize_month(p_month date)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  if p_month >= public.month_start(now()) then
    return;
  end if;

  if exists (select 1 from public.monthly_champions where month_start = p_month) then
    return;
  end if;

  select *
  into r
  from public._monthly_medalboard_rows(p_month)
  limit 1;

  if r.user_id is null then
    return;
  end if;

  insert into public.monthly_champions (
    month_start,
    user_id,
    full_name,
    exam_count,
    total_points,
    best_score,
    avg_score,
    level,
    any_apto
  )
  values (
    p_month,
    r.user_id,
    r.full_name,
    r.exam_count,
    r.total_points,
    r.best_score,
    r.avg_score,
    r.level,
    r.any_apto
  );
end;
$$;

create or replace function public.finalize_completed_months()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m date;
begin
  for m in
    select distinct public.month_start(a.created_at) as ms
    from public.attempts a
    where a.mode = 'exam'
      and public.month_start(a.created_at) < public.month_start(now())
    except
    select mc.month_start from public.monthly_champions mc
    order by 1
  loop
    perform public.finalize_month(m);
  end loop;
end;
$$;

create or replace function public.get_monthly_champions()
returns table (
  month_start date,
  user_id uuid,
  full_name text,
  exam_count integer,
  total_points integer,
  best_score integer,
  avg_score numeric,
  level integer,
  any_apto boolean,
  finalized_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.finalize_completed_months();

  return query
  select
    mc.month_start,
    mc.user_id,
    mc.full_name,
    mc.exam_count,
    mc.total_points,
    mc.best_score,
    mc.avg_score,
    mc.level,
    mc.any_apto,
    mc.finalized_at
  from public.monthly_champions mc
  order by mc.month_start desc;
end;
$$;

drop function if exists public.get_monthly_medalboard(date);

create or replace function public.get_monthly_medalboard(p_month date default null)
returns table (
  user_id uuid,
  full_name text,
  month_start date,
  exam_count integer,
  total_points integer,
  best_score integer,
  avg_score numeric,
  level integer,
  any_apto boolean
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.finalize_completed_months();

  return query
  select *
  from public._monthly_medalboard_rows(
    coalesce(p_month, public.month_start(now()))
  );
end;
$$;

create or replace function public.get_study_streak(p_user_id uuid default auth.uid())
returns integer
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_streak int := 0;
  v_check date;
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_last date;
begin
  if p_user_id is null then
    return 0;
  end if;

  select max((created_at at time zone 'America/Sao_Paulo')::date)
  into v_last
  from public.attempts
  where user_id = p_user_id;

  if v_last is null or v_last < v_today - 1 then
    return 0;
  end if;

  v_check := v_last;

  loop
    if exists (
      select 1
      from public.attempts
      where user_id = p_user_id
        and (created_at at time zone 'America/Sao_Paulo')::date = v_check
    ) then
      v_streak := v_streak + 1;
      v_check := v_check - 1;
    else
      exit;
    end if;
  end loop;

  return v_streak;
end;
$$;

select public.finalize_completed_months();

grant execute on function public.finalize_month(date) to authenticated;
grant execute on function public.finalize_completed_months() to authenticated;
grant execute on function public.get_monthly_champions() to authenticated;
grant execute on function public.get_monthly_medalboard(date) to authenticated;
grant execute on function public.get_study_streak(uuid) to authenticated;
