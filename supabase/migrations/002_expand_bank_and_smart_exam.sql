-- Expand question bank + smart exam selection (avoid recent repeats)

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

  -- With a larger bank, exclude questions from the last 3 attempts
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
  -- Postgres forbids column refs in LIMIT; use row_number instead of limit (30 - p.n)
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

grant execute on function public.start_exam() to authenticated;
