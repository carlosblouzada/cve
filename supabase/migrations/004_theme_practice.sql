-- Treino por categoria: não entra no ranking / gamificação do simulado oficial.

alter table public.attempts
  add column if not exists mode text not null default 'exam',
  add column if not exists theme text,
  add column if not exists question_count int not null default 30;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'attempts_mode_check'
  ) then
    alter table public.attempts
      add constraint attempts_mode_check
      check (mode in ('exam', 'practice'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'attempts_theme_check'
  ) then
    alter table public.attempts
      add constraint attempts_theme_check
      check (
        theme is null
        or theme in (
          'legislacao',
          'direcao_defensiva',
          'primeiros_socorros',
          'relacionamento'
        )
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'attempts_question_count_check'
  ) then
    alter table public.attempts
      add constraint attempts_question_count_check
      check (question_count between 10 and 30);
  end if;
end $$;

-- Simulado oficial: só exclui questões dos últimos simulados (não treinos).
create or replace function public.start_exam()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
  v_total int;
  v_exclude_attempts int := 2;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and active = true) then
    raise exception 'inactive user';
  end if;

  select count(*) into v_total from public.questions where active = true;
  if v_total < 30 then
    raise exception 'not enough questions';
  end if;

  if v_total >= 120 then
    v_exclude_attempts := 3;
  end if;

  with recent as (
    select distinct aa.question_id
    from public.attempt_answers aa
    where aa.attempt_id in (
      select a.id
      from public.attempts a
      where a.user_id = auth.uid()
        and a.mode = 'exam'
      order by a.created_at desc
      limit v_exclude_attempts
    )
  ),
  fresh as (
    select q.id, q.prompt, q.option_a, q.option_b, q.option_c, q.option_d, q.theme
    from public.questions q
    where q.active = true
      and q.id not in (select question_id from recent)
    order by random()
    limit 30
  ),
  picked as (
    select count(*)::int as n from fresh
  ),
  backfill as (
    select id, prompt, option_a, option_b, option_c, option_d, theme
    from (
      select
        q.id,
        q.prompt,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.theme,
        row_number() over (order by random()) as rn,
        p.n as fresh_count
      from public.questions q
      cross join picked p
      where q.active = true
        and q.id not in (select id from fresh)
    ) x
    where x.rn <= greatest(30 - x.fresh_count, 0)
  ),
  exam as (
    select * from fresh
    union all
    select * from backfill
  )
  select jsonb_agg(e order by random())
  into result
  from (select * from exam limit 30) e;

  return coalesce(result, '[]'::jsonb);
end;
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
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> 30 then
    raise exception 'exactly 30 answers required';
  end if;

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

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score', v_score,
    'apto', v_apto,
    'points', v_points
  );
end;
$$;

-- Sorteia 10–30 questões de um tema específico.
create or replace function public.start_practice(p_theme text, p_count int)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
  v_total int;
  v_count int;
  v_theme question_theme;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and active = true) then
    raise exception 'inactive user';
  end if;

  begin
    v_theme := p_theme::question_theme;
  exception
    when invalid_text_representation then
      raise exception 'invalid theme';
  end;

  if p_count is null or p_count < 10 or p_count > 30 then
    raise exception 'count must be between 10 and 30';
  end if;

  select count(*) into v_total
  from public.questions
  where active = true and theme = v_theme;

  if v_total < 10 then
    raise exception 'not enough questions for theme';
  end if;

  v_count := least(p_count, v_total);

  select jsonb_agg(q order by random())
  into result
  from (
    select id, prompt, option_a, option_b, option_c, option_d, theme
    from public.questions
    where active = true and theme = v_theme
    order by random()
    limit v_count
  ) q;

  return coalesce(result, '[]'::jsonb);
end;
$$;

-- Treino: salva revisão, mas points = 0 e não conta no ranking.
create or replace function public.submit_practice(
  p_answers jsonb,
  p_theme text,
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
  v_n int;
  ans record;
  v_correct char(1);
  v_is_correct boolean;
  v_qid uuid;
  v_sel char(1);
  v_theme question_theme;
  v_expected question_theme;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  begin
    v_expected := p_theme::question_theme;
  exception
    when invalid_text_representation then
      raise exception 'invalid theme';
  end;

  if jsonb_typeof(p_answers) <> 'array' then
    raise exception 'answers must be an array';
  end if;

  v_n := jsonb_array_length(p_answers);
  if v_n < 10 or v_n > 30 then
    raise exception 'answer count must be between 10 and 30';
  end if;

  for ans in select * from jsonb_array_elements(p_answers)
  loop
    v_qid := (ans.value->>'question_id')::uuid;
    v_sel := upper(ans.value->>'selected_option');
    select correct_option, theme
      into v_correct, v_theme
    from public.questions
    where id = v_qid and active = true;

    if v_correct is null then
      raise exception 'invalid question';
    end if;
    if v_theme <> v_expected then
      raise exception 'question theme mismatch';
    end if;

    v_is_correct := (v_sel = v_correct);
    if v_is_correct then
      v_score := v_score + 1;
    end if;
  end loop;

  insert into public.attempts (
    user_id, score, apto, points, duration_seconds, mode, theme, question_count
  )
  values (
    auth.uid(), v_score, false, 0, p_duration_seconds, 'practice', p_theme, v_n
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

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score', v_score,
    'question_count', v_n,
    'theme', p_theme,
    'points', 0,
    'apto', false
  );
end;
$$;

-- Ranking só considera simulados oficiais.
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
  any_apto boolean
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
    bool_or(a.apto) as any_apto
  from public.attempts a
  join public.profiles p on p.id = a.user_id
  cross join w
  where p.active = true
    and a.mode = 'exam'
    and public.week_start(a.created_at) = w.ws
  group by p.id, p.full_name, public.week_start(a.created_at)
  order by total_points desc, best_score desc, avg_score desc, attempts_count desc, avg_duration_seconds asc;
$$;

grant execute on function public.start_exam() to authenticated;
grant execute on function public.submit_exam(jsonb, integer) to authenticated;
grant execute on function public.start_practice(text, integer) to authenticated;
grant execute on function public.submit_practice(jsonb, text, integer) to authenticated;
grant execute on function public.get_weekly_leaderboard(date) to authenticated;
