import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppShell, Badge, Button, Card } from "@/components/ui";
import { CveEmblem } from "@/components/cve-emblem";
import { LevelMedal } from "@/components/level-medal";
import { NavLinks } from "@/components/nav-links";
import { ShareResultButton } from "@/components/share-result-button";
import { UserLevelBadge } from "@/components/user-level-badge";
import { getAuthProfile, requireAuthUser } from "@/lib/auth";
import { getLevelInfo, levelFromMonthlyExams } from "@/lib/levels";
import { getSiteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import {
  PASS_SCORE,
  THEME_LABELS,
  type AttemptMode,
  type QuestionTheme,
} from "@/lib/types";
import { cn, currentMonthStartISO, formatDuration } from "@/lib/utils";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("attempts")
    .select("score, apto, question_count, mode, user_id")
    .eq("id", id)
    .maybeSingle();

  if (!attempt || attempt.mode === "practice") {
    return { title: "Resultado · CVE Simulados" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", attempt.user_id)
    .maybeSingle();

  const firstName = profile?.full_name?.split(" ")[0] ?? "Aluno";
  const total = attempt.question_count ?? 30;
  const ogParams = new URLSearchParams({
    score: String(attempt.score),
    total: String(total),
    apto: attempt.apto ? "1" : "0",
    name: firstName,
  });
  const ogImage = `${getSiteUrl()}/api/og/resultado?${ogParams.toString()}`;

  return {
    title: `${firstName} — ${attempt.score}/${total} · CVE Simulados`,
    openGraph: {
      title: `${firstName} — ${attempt.score}/${total}`,
      description: attempt.apto
        ? "Apto no simulado oficial CVE"
        : "Resultado do simulado oficial CVE",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: "Resultado do simulado CVE",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      images: [ogImage],
    },
  };
}

export default async function ResultadoPage({ params }: Props) {
  const { id } = await params;
  const user = await requireAuthUser();
  const supabase = await createClient();

  const [{ data: attempt }, profile, { data: latestExam }] = await Promise.all([
    supabase
      .from("attempts")
      .select(
        "id, user_id, score, apto, points, mode, theme, question_count, duration_seconds, created_at",
      )
      .eq("id", id)
      .single(),
    getAuthProfile(),
    supabase
      .from("attempts")
      .select("id")
      .eq("user_id", user.id)
      .eq("mode", "exam")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!attempt || attempt.user_id !== user.id) notFound();

  const { data: answers } = await supabase
    .from("attempt_answers")
    .select(
      "selected_option, is_correct, question:questions(id, prompt, option_a, option_b, option_c, option_d, correct_option, theme)",
    )
    .eq("attempt_id", id);

  const mode = (attempt.mode ?? "exam") as AttemptMode;
  const isPractice = mode === "practice";
  const total = attempt.question_count ?? 30;
  const themeLabel =
    isPractice && attempt.theme
      ? THEME_LABELS[attempt.theme as QuestionTheme]
      : null;

  const isLatestExam = !isPractice && latestExam?.id === attempt.id;

  let levelAtAttempt = 1;
  let leveledUpMonthly = false;
  if (!isPractice && attempt.created_at) {
    const monthStart = currentMonthStartISO(new Date(attempt.created_at));
    const [y, m] = monthStart.split("-").map(Number);
    const nextMonth =
      m === 12
        ? `${y + 1}-01-01`
        : `${y}-${String(m + 1).padStart(2, "0")}-01`;

    const { count } = await supabase
      .from("attempts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("mode", "exam")
      .gte("created_at", monthStart)
      .lt("created_at", nextMonth)
      .lte("created_at", attempt.created_at);

    const monthlyCount = count ?? 0;
    levelAtAttempt = levelFromMonthlyExams(monthlyCount);
    leveledUpMonthly =
      isLatestExam &&
      levelFromMonthlyExams(monthlyCount) >
        levelFromMonthlyExams(monthlyCount - 1);
  }

  const levelInfo = getLevelInfo(levelAtAttempt);

  let isFirstApto = false;
  if (!isPractice && attempt.apto) {
    const { count } = await supabase
      .from("attempts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("mode", "exam")
      .eq("apto", true);
    isFirstApto = (count ?? 0) === 1;
  }

  const shareUrl = `${getSiteUrl()}/resultado/${id}`;
  const shareName = profile?.full_name?.split(" ")[0] ?? "Aluno";

  return (
    <AppShell nav={<NavLinks isAdmin={profile?.role === "admin"} />}>
      <div className="space-y-6">
        <Card className="text-center">
          {!isPractice && (
            <div className="mb-4 flex justify-center">
              <CveEmblem size={56} variant={attempt.apto ? "gold" : "muted"} />
            </div>
          )}
          {isPractice ? (
            <Badge>Treino · sem ranking</Badge>
          ) : (
            <Badge tone={attempt.apto ? "success" : "danger"}>
              {attempt.apto ? "Apto" : "Reprovado / Em treinamento"}
            </Badge>
          )}
          <h1 className="display mt-3 text-4xl font-bold">
            {attempt.score}
            <span className="text-2xl text-[var(--muted)]">/{total}</span>
          </h1>
          {isPractice ? (
            <>
              <p className="muted mt-2">
                {themeLabel ?? "Categoria"} · Tempo:{" "}
                {formatDuration(attempt.duration_seconds)}
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Este treino não gera pontos nem entra no ranking semanal.
              </p>
            </>
          ) : (
            <>
              <p className="muted mt-2">
                Pontos da tentativa: {attempt.points} (nota
                {attempt.apto ? " + bônus apto" : ""}) · Tempo:{" "}
                {formatDuration(attempt.duration_seconds)}
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Corte para apto: {PASS_SCORE} acertos
              </p>
              {isFirstApto && (
                <Card className="mt-5 border-[color-mix(in_srgb,var(--ok)_40%,var(--line))] bg-[var(--ok-soft)]/25 text-left">
                  <div className="flex flex-wrap items-center gap-3">
                    <CveEmblem variant="gold" size={64} />
                    <div>
                      <p className="text-sm font-semibold text-[var(--ok)]">
                        Conquista desbloqueada
                      </p>
                      <p className="display text-lg font-bold">
                        Primeiro apto — emblema CVE
                      </p>
                      <p className="muted mt-1 text-sm">
                        Você atingiu {PASS_SCORE}+ acertos pela primeira vez. Parabéns!
                      </p>
                    </div>
                  </div>
                </Card>
              )}
              {isLatestExam && leveledUpMonthly && (
                <Card className="mt-5 border-[color-mix(in_srgb,var(--signal)_35%,var(--line))] bg-[var(--signal-soft)]/30 text-left">
                  <div className="flex flex-wrap items-center gap-3">
                    <LevelMedal levelInfo={levelInfo} size="lg" />
                    <div>
                      <p className="text-sm font-semibold text-[var(--signal)]">
                        Evoluiu na patente do mês!
                      </p>
                      <p className="display text-lg font-bold">
                        Agora você é {levelInfo.name}
                      </p>
                      <UserLevelBadge level={levelAtAttempt} className="mt-2" />
                    </div>
                  </div>
                </Card>
              )}
            </>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {isPractice ? (
              <>
                <Link href="/treino">
                  <Button>Novo treino</Button>
                </Link>
                <Link href="/simulado">
                  <Button variant="secondary">Simulado oficial</Button>
                </Link>
              </>
            ) : (
              <>
                <Link href="/simulado">
                  <Button>Novo simulado</Button>
                </Link>
                <Link href="/ranking">
                  <Button variant="secondary">Ver ranking</Button>
                </Link>
                <Link href="/medalhas">
                  <Button variant="secondary">Minhas patentes</Button>
                </Link>
                <ShareResultButton
                  title={`${shareName} — ${attempt.score}/${total}`}
                  text={
                    attempt.apto
                      ? `Passei no simulado CVE com ${attempt.score}/${total}!`
                      : `Simulado CVE: ${attempt.score}/${total}`
                  }
                  url={shareUrl}
                />
              </>
            )}
          </div>
        </Card>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Revisão</h2>
          {(answers ?? []).map((row, i) => {
            const q = row.question as unknown as {
              prompt: string;
              option_a: string;
              option_b: string;
              option_c: string;
              option_d: string;
              correct_option: "A" | "B" | "C" | "D";
              theme: QuestionTheme;
            } | null;
            if (!q) return null;
            const map = {
              A: q.option_a,
              B: q.option_b,
              C: q.option_c,
              D: q.option_d,
            };
            return (
              <Card
                key={i}
                className={cn(
                  row.is_correct
                    ? "border-[color-mix(in_srgb,var(--ok)_45%,var(--line))]"
                    : "border-[color-mix(in_srgb,var(--bad)_45%,var(--line))]",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="muted text-xs">
                    {i + 1}. {THEME_LABELS[q.theme]}
                  </p>
                  <Badge tone={row.is_correct ? "success" : "danger"}>
                    {row.is_correct ? "Certo" : "Errado"}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-[var(--text)]">{q.prompt}</p>
                <p className="muted mt-2 text-sm">
                  Sua resposta:{" "}
                  <strong className="text-[var(--text)]">
                    {row.selected_option}) {map[row.selected_option as "A"]}
                  </strong>
                </p>
                {!row.is_correct && (
                  <p className="mt-1 text-sm text-[var(--ok)]">
                    Correta: {q.correct_option}) {map[q.correct_option]}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
