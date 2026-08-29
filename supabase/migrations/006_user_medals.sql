-- Medalhas e níveis: cada simulado oficial completo evolui o aluno.

alter table public.profiles
  add column if not exists exam_completions int not null default 0;

-- Sincroniza contagem com simulados já feitos.
update public.profiles p
set exam_completions = coalesce(
  (
    select count(*)::int
    from public.attempts a
    where a.user_id = p.id
      and a.mode = 'exam'
  ),
  0
);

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
  v_prev_completions int;
  v_new_completions int;
  v_prev_level int;
  v_new_level int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> 30 then
    raise exception 'exactly 30 answers required';
  end if;

  select exam_completions
  into v_prev_completions
  from public.profiles
  where id = auth.uid();

  v_prev_completions := coalesce(v_prev_completions, 0);
  v_prev_level := v_prev_completions + 1;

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

  update public.profiles
  set exam_completions = exam_completions + 1
  where id = auth.uid()
  returning exam_completions into v_new_completions;

  v_new_level := v_new_completions + 1;

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score', v_score,
    'apto', v_apto,
    'points', v_points,
    'exam_completions', v_new_completions,
    'level', v_new_level,
    'previous_level', v_prev_level,
    'leveled_up', v_new_level > v_prev_level
  );
end;
$$;

drop function if exists public.get_weekly_leaderboard(date);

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
language sql
security definer
set search_path = public
as $$
  with w as (
    select coalesce(p_week, public.week_start(now())) as ws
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

grant execute on function public.submit_exam(jsonb, integer) to authenticated;
grant execute on function public.get_weekly_leaderboard(date) to authenticated;
