"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell, Badge, Button, Card } from "@/components/ui";
import { ExamBriefingModal } from "@/components/exam-briefing-modal";
import { ExamCountdown } from "@/components/exam-countdown";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/client";
import type { ExamQuestion } from "@/lib/types";
import {
  EXAM_SIZE,
  EXAM_TIME_MINUTES,
  EXAM_TIME_SECONDS,
  THEME_LABELS,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Answers = Record<string, "A" | "B" | "C" | "D">;

export default function SimuladoPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<ExamQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [examStarted, setExamStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeExpired, setTimeExpired] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const answersRef = useRef<Answers>({});
  const questionsRef = useRef<ExamQuestion[] | null>(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const { data, error: err } = await supabase.rpc("start_exam");
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      setQuestions(data as ExamQuestion[]);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const current = questions?.[index];
  const progress = Math.round((answeredCount / EXAM_SIZE) * 100);

  const submitExam = useCallback(async () => {
    const qs = questionsRef.current;
    const ans = answersRef.current;
    if (!qs || submitting) return;

    const count = Object.keys(ans).length;
    if (count < EXAM_SIZE) {
      setError(`Responda todas as ${EXAM_SIZE} questões antes de enviar.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    const payload = qs.map((q) => ({
      question_id: q.id,
      selected_option: ans[q.id],
    }));
    const elapsed = startedAt
      ? Math.round((Date.now() - startedAt) / 1000)
      : null;
    const duration =
      elapsed != null ? Math.min(elapsed, EXAM_TIME_SECONDS) : null;
    const supabase = createClient();
    const { data, error: err } = await supabase.rpc("submit_exam", {
      p_answers: payload,
      p_duration_seconds: duration,
    });
    setSubmitting(false);
    if (err) {
      setError(err.message);
      return;
    }
    const attemptId = (data as { attempt_id: string }).attempt_id;
    router.push(`/resultado/${attemptId}`);
  }, [router, startedAt, submitting]);

  const beginExam = useCallback(() => {
    setExamStarted(true);
    setStartedAt(Date.now());
  }, []);

  const handleTimeExpire = useCallback(() => {
    setTimeExpired(true);
    const count = Object.keys(answersRef.current).length;
    if (count === EXAM_SIZE) {
      void submitExam();
      return;
    }
    setError(
      `Tempo esgotado (${EXAM_TIME_MINUTES} min). Faltam ${EXAM_SIZE - count} questões — envie assim que responder todas.`,
    );
  }, [submitExam]);

  if (loading) {
    return (
      <AppShell nav={<NavLinks />}>
        <Card>
          <p className="muted">Carregando questões…</p>
        </Card>
      </AppShell>
    );
  }

  if (!questions?.length) {
    return (
      <AppShell nav={<NavLinks />}>
        <Card>
          <h1 className="display text-2xl font-bold">Não foi possível iniciar</h1>
          <p className="mt-2 text-[var(--bad)]">
            {error ?? "Banco insuficiente."}
          </p>
        </Card>
      </AppShell>
    );
  }

  const options = current
    ? ([
        ["A", current.option_a],
        ["B", current.option_b],
        ["C", current.option_c],
        ["D", current.option_d],
      ] as const)
    : [];

  return (
    <AppShell nav={<NavLinks />}>
      {!examStarted && <ExamBriefingModal onStart={beginExam} />}

      <div
        className={cn(
          "space-y-5",
          !examStarted && "pointer-events-none select-none blur-[2px]",
        )}
        aria-hidden={!examStarted}
      >
        <div className="rise-in flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Prova oficial</p>
            <h1 className="display mt-1 text-3xl font-bold">Simulado</h1>
            <p className="muted mt-1 text-sm">
              Questão {index + 1} de {EXAM_SIZE} · {answeredCount} respondidas ·
              {EXAM_TIME_MINUTES} min (padrão DETRAN) · conta no ranking
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {examStarted && startedAt != null && (
              <ExamCountdown
                startedAt={startedAt}
                onExpire={handleTimeExpire}
              />
            )}
            {!examStarted && (
              <Badge tone="neutral">Aguardando início</Badge>
            )}
            <Badge tone={answeredCount === EXAM_SIZE ? "success" : "warn"}>
              {answeredCount}/{EXAM_SIZE}
            </Badge>
          </div>
        </div>

        {timeExpired && answeredCount < EXAM_SIZE && (
          <Card className="border-[color-mix(in_srgb,var(--bad)_35%,var(--line))] bg-[var(--bad-soft)]">
            <p className="text-sm font-semibold text-[var(--bad)]">
              Tempo da prova esgotado
            </p>
            <p className="muted mt-1 text-sm">
              Na prova real do DETRAN o exame encerra aos {EXAM_TIME_MINUTES}{" "}
              minutos. Responda as questões restantes e envie o simulado.
            </p>
          </Card>
        )}

        <div className="rise-in-delay">
          <div className="mb-2 flex justify-between text-xs text-[var(--muted)]">
            <span>Progresso</span>
            <span>{progress}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {questions.map((q, i) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setIndex(i)}
              className={cn(
                "h-8 w-8 rounded-lg text-xs font-semibold transition",
                i === index && "ring-2 ring-[var(--signal)]",
                answers[q.id]
                  ? "bg-[var(--signal-soft)] text-[var(--signal)]"
                  : "bg-[var(--ink-elevated)] text-[var(--muted)] hover:text-[var(--text)]",
              )}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {current && (
          <Card className="rise-in-delay-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              {THEME_LABELS[current.theme]}
            </p>
            <p className="mt-3 text-base leading-relaxed sm:text-lg">
              {current.prompt}
            </p>
            <div className="mt-5 space-y-2.5">
              {options.map(([key, text]) => {
                const selected = answers[current.id] === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [current.id]: key }))
                    }
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3.5 text-left text-sm transition",
                      selected
                        ? "border-[var(--signal)] bg-[var(--signal-soft)]"
                        : "border-[var(--line)] bg-[var(--option-bg)] hover:border-[color-mix(in_srgb,var(--signal)_45%,var(--line))]",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                        selected
                          ? "bg-[var(--signal)] text-[#1a1200]"
                          : "bg-[var(--option-bg)] text-[var(--signal)]",
                      )}
                    >
                      {key}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{text}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        )}

        {error && <p className="text-sm text-[var(--bad)]">{error}</p>}

        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            Anterior
          </Button>
          {index < EXAM_SIZE - 1 ? (
            <Button onClick={() => setIndex((i) => i + 1)}>Próxima</Button>
          ) : (
            <Button
              onClick={() => void submitExam()}
              disabled={submitting || answeredCount < EXAM_SIZE}
            >
              {submitting ? "Enviando…" : "Enviar simulado"}
            </Button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
