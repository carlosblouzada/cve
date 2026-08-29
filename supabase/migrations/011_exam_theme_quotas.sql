-- Simulado oficial: distribuição fixa por tema (30 questões).
-- Foco maior em legislação e direção defensiva; menos em primeiros socorros e relacionamento.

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
  v_theme text;
  v_need int;
  v_have int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and active = true) then
    raise exception 'inactive user';
  end if;

  -- quotas: legislacao 12, direcao_defensiva 12, primeiros_socorros 3, relacionamento 3
  for v_theme, v_need in
    select * from (values
      ('legislacao', 12),
      ('direcao_defensiva', 12),
      ('primeiros_socorros', 3),
      ('relacionamento', 3)
    ) as q(theme, quota)
  loop
    select count(*) into v_have
    from public.questions
    where active = true and theme = v_theme::question_theme;
    if v_have < v_need then
      raise exception 'not enough questions for theme %', v_theme;
    end if;
  end loop;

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
  quotas(theme, quota) as (
    values
      ('legislacao', 12),
      ('direcao_defensiva', 12),
      ('primeiros_socorros', 3),
      ('relacionamento', 3)
  ),
  ranked_fresh as (
    select
      q.id,
      q.prompt,
      q.option_a,
      q.option_b,
      q.option_c,
      q.option_d,
      q.theme,
      row_number() over (partition by q.theme order by random()) as rn,
      qt.quota
    from public.questions q
    join quotas qt on q.theme = qt.theme::question_theme
    where q.active = true
      and q.id not in (select question_id from recent)
  ),
  fresh_picked as (
    select id, prompt, option_a, option_b, option_c, option_d, theme
    from ranked_fresh
    where rn <= quota
  ),
  fresh_counts as (
    select theme, count(*)::int as n
    from fresh_picked
    group by theme
  ),
  backfill_needed as (
    select qt.theme, qt.quota - coalesce(fc.n, 0) as need
    from quotas qt
    left join fresh_counts fc on fc.theme::text = qt.theme
    where qt.quota - coalesce(fc.n, 0) > 0
  ),
  ranked_backfill as (
    select
      q.id,
      q.prompt,
      q.option_a,
      q.option_b,
      q.option_c,
      q.option_d,
      q.theme,
      row_number() over (partition by q.theme order by random()) as rn,
      bn.need
    from public.questions q
    join backfill_needed bn on q.theme = bn.theme::question_theme
    where q.active = true
      and q.id not in (select id from fresh_picked)
  ),
  backfill_picked as (
    select id, prompt, option_a, option_b, option_c, option_d, theme
    from ranked_backfill
    where rn <= need
  ),
  exam as (
    select * from fresh_picked
    union all
    select * from backfill_picked
  )
  select jsonb_agg(e order by random())
  into result
  from exam e;

  return coalesce(result, '[]'::jsonb);
end;
$$;

grant execute on function public.start_exam() to authenticated;
