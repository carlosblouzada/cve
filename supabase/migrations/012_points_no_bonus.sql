-- Pontos = acertos (máx. 30). Só soma no ranking se apto (≥21). Sem bônus fixo.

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
  v_points := case when v_apto then v_score else 0 end;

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

-- Recalcula tentativas antigas (remove bônus de +5 e zera pontos de reprovados).
update public.attempts
set points = case when apto then score else 0 end
where mode = 'exam';
