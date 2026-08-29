-- Medalhas mensais: nível baseado em simulados do mês (reinicia dia 1º).

create or replace function public.month_start(ts timestamptz default now())
returns date
language sql
stable
set search_path = public
as $$
  select date_trunc('month', ts at time zone 'America/Sao_Paulo')::date;
$$;

create or replace function public.medal_level_from_exam_count(p_count int)
returns int
language sql
immutable
as $$
  select least(10, greatest(1, coalesce(p_count, 0) + 1));
$$;

create or replace function public.submit_exam(
  p_answers jsonb,
  p_duration_seconds integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt_id uuid;
  v_score int := 0;
  v_apto boolean;
  v_points int;
  ans record;
  v_correct char(1);
  v_is_correct boolean;
  v_qid uuid;
  v_sel char(1);
  v_monthly_count int;
  v_prev_level int;
  v_new_level int;
  v_monthly_points int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> 30 then
    raise exception 'exactly 30 answers required';
  end if;

  select count(*)::int
  into v_monthly_count
  from public.attempts
  where user_id = auth.uid()
    and mode = 'exam'
    and public.month_start(created_at) = public.month_start(now());

  v_prev_level := public.medal_level_from_exam_count(v_monthly_count);

  for ans in select * from jsonb_array_elements(p_answers)
  loop
    v_qid := (ans.value->>'question_id')::uuid;
    v_sel := upper(ans.value->>'selected_option');
    select correct_option into v_correct from public.questions where id = v_qid and active = true;
    if v_correct is null then
      raise exception 'invalid question';
    end if;
    v_is_correct := (v_sel = v_correct);
    if v_is_correct then
      v_score := v_score + 1;
    end if;
  end loop;

  v_apto := v_score >= 21;
  v_points := v_score + case when v_apto then 5 else 0 end;

  insert into public.attempts (
    user_id, score, apto, points, duration_seconds, mode, theme, question_count
  )
  values (
    auth.uid(), v_score, v_apto, v_points, p_duration_seconds, 'exam', null, 30
  )
  returning id into v_attempt_id;

  for ans in select * from jsonb_array_elements(p_answers)
  loop
    v_qid := (ans.value->>'question_id')::uuid;
    v_sel := upper(ans.value->>'selected_option');
    select correct_option into v_correct from public.questions where id = v_qid;
    v_is_correct := (v_sel = v_correct);
    insert into public.attempt_answers (attempt_id, question_id, selected_option, is_correct)
    values (v_attempt_id, v_qid, v_sel, v_is_correct);
  end loop;

  v_monthly_count := v_monthly_count + 1;
  v_new_level := public.medal_level_from_exam_count(v_monthly_count);

  select coalesce(sum(points), 0)::int
  into v_monthly_points
  from public.attempts
  where user_id = auth.uid()
    and mode = 'exam'
    and public.month_start(created_at) = public.month_start(now());

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score', v_score,
    'apto', v_apto,
    'points', v_points,
    'monthly_exam_count', v_monthly_count,
    'monthly_points', v_monthly_points,
    'level', v_new_level,
    'previous_level', v_prev_level,
    'leveled_up', v_new_level > v_prev_level
  );
end;
$$;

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
  ),
  monthly as (
    select
      a.user_id,
      count(*)::int as exam_count
    from public.attempts a
    where a.mode = 'exam'
      and public.month_start(a.created_at) = public.month_start(now())
    group by a.user_id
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
    public.medal_level_from_exam_count(coalesce(m.exam_count, 0)) as level
  from public.attempts a
  join public.profiles p on p.id = a.user_id
  left join monthly m on m.user_id = p.id
  cross join w
  where p.active = true
    and a.mode = 'exam'
    and public.week_start(a.created_at) = w.ws
  group by p.id, p.full_name, m.exam_count, public.week_start(a.created_at)
  order by total_points desc, best_score desc, avg_score desc, attempts_count desc, avg_duration_seconds asc;
$$;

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
language sql
security definer
set search_path = public
as $$
  with m as (
    select coalesce(p_month, public.month_start(now())) as ms
  )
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
  cross join m
  where p.active = true
    and a.mode = 'exam'
    and public.month_start(a.created_at) = m.ms
  group by p.id, p.full_name, public.month_start(a.created_at)
  order by exam_count desc, total_points desc, best_score desc, avg_score desc;
$$;

grant execute on function public.month_start(timestamptz) to authenticated;
grant execute on function public.medal_level_from_exam_count(int) to authenticated;
grant execute on function public.submit_exam(jsonb, integer) to authenticated;
grant execute on function public.get_monthly_medalboard(date) to authenticated;
