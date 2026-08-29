-- Corrige comparação enum question_theme vs text em start_practice / submit_practice.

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

grant execute on function public.start_practice(text, integer) to authenticated;
grant execute on function public.submit_practice(jsonb, text, integer) to authenticated;
