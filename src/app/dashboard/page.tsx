import Link from "next/link";
import { AppShell, Badge, Button, Card, PageHeader } from "@/components/ui";
import { LevelMedal } from "@/components/level-medal";
import { NavLinks } from "@/components/nav-links";
import { StudyReminderPanel } from "@/components/study-reminder-panel";
import { StudyStreakCard } from "@/components/study-streak-card";
import { debugLog } from "@/lib/debug-log";
import { assembleStudyReminderContext } from "@/lib/study-reminder-data";
import { buildStudyReminderDigest } from "@/lib/study-reminders";
import { getAuthProfile, requireAuthUser } from "@/lib/auth";
import {
  getLevelInfo,
  levelFromMonthlyExams,
} from "@/lib/levels";
import { createClient } from "@/lib/supabase/server";
import type {
  MonthlyMedalboardRow,
  WeeklyLeaderboardRow,
} from "@/lib/types";
import { EXAM_TIME_MINUTES } from "@/lib/types";
import {
  currentMonthStartISO,
  currentWeekStartISO,
  spDateToUTCStart,
  todayStartISO,
} from "@/lib/utils";

export default async function DashboardPage() {
  const pageStart = Date.now();
  const user = await requireAuthUser();
  const profile = await getAuthProfile();

  if (!profile?.active) {
    return (
      <AppShell>
        <Card>
          <h1 className="display text-2xl font-bold">Conta desativada</h1>
          <p className="muted mt-2">
            Fale com o administrador da turma para reativar o acesso.
          </p>
        </Card>
      </AppShell>
    );
  }

  const supabase = await createClient();
  const weekStart = currentWeekStartISO();
  const monthStart = currentMonthStartISO();

  const dataStart = Date.now();
  const [
    { data: attempts },
    { data: weekRows },
    { data: monthRows },
    { data: streak },
    { data: weekActivity },
    { data: todayActivity },
  ] = await Promise.all([
    supabase
      .from("attempts")
      .select("score, apto, points, created_at")
      .eq("user_id", user.id)
      .eq("mode", "exam")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.rpc("get_weekly_leaderboard", { p_week: weekStart }),
    supabase.rpc("get_monthly_medalboard", { p_month: monthStart }),
    supabase.rpc("get_study_streak", { p_user_id: user.id }),
    supabase
      .from("attempts")
      .select("mode")
      .eq("user_id", user.id)
      .gte("created_at", spDateToUTCStart(weekStart)),
    supabase
      .from("attempts")
      .select("id")
      .eq("user_id", user.id)
      .gte("created_at", spDateToUTCStart(todayStartISO()))
      .limit(1),
  ]);

  debugLog({
    location: "dashboard/page.tsx:data",
    message: "dashboard data fetch",
    data: {
      authMs: dataStart - pageStart,
      dataMs: Date.now() - dataStart,
      totalMs: Date.now() - pageStart,
    },
    hypothesisId: "H-C",
    runId: "post-fix",
  });

  const weekBoard = (weekRows as WeeklyLeaderboardRow[]) ?? [];
  const monthBoard = (monthRows as MonthlyMedalboardRow[]) ?? [];
  const studyStreak = (streak as number) ?? 0;

  const myWeekRank = weekBoard.findIndex((r) => r.user_id === user.id);
  const myMonth = monthBoard.find((r) => r.user_id === user.id);
  const myMonthRank = monthBoard.findIndex((r) => r.user_id === user.id);
  const monthlyExams = myMonth?.exam_count ?? 0;
  const level = levelFromMonthlyExams(monthlyExams);
  const levelInfo = getLevelInfo(level);

  const last = attempts?.[0];
  const isAdmin = profile.role === "admin";
  const firstName = profile.full_name.split(" ")[0];

  const reminderDigest = buildStudyReminderDigest(
    assembleStudyReminderContext({
      fullName: profile.full_name,
      weekStart,
      studyStreak,
      studiedToday: (todayActivity?.length ?? 0) > 0,
      weekAttempts: weekActivity ?? [],
      weekBoard,
      monthBoard,
      userId: user.id,
      lastExam: last
        ? {
            score: last.score,
            apto: last.apto,
            createdAt: last.created_at,
          }
        : null,
    }),
  );
  const showPushOptIn = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);

  return (
    <AppShell nav={<NavLinks isAdmin={isAdmin} />}>
      <PageHeader
        eyebrow="Painel do aluno"
        title={`Olá, ${firstName}`}
        description="Escolha como quer estudar hoje."
      />

      <div className="rise-in mb-5 grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div>
            <h2 className="display text-xl font-bold">Simulado oficial</h2>
            <p className="muted mt-1 text-sm">
              30 questões · {EXAM_TIME_MINUTES} min · pontua no ranking.
            </p>
          </div>
          <Link href="/simulado" className="mt-auto">
            <Button className="w-full">Iniciar simulado</Button>
          </Link>
        </Card>

        <Card className="flex flex-col gap-4">
          <div>
            <h2 className="display text-xl font-bold">Treinar um tema</h2>
            <p className="muted mt-1 text-sm">
              Bloco por categoria. Conta na sequência, sem pontos.
            </p>
          </div>
          <Link href="/treino" className="mt-auto">
            <Button variant="secondary" className="w-full">
              Escolher categoria
            </Button>
          </Link>
        </Card>
      </div>

      <StudyReminderPanel
        digest={reminderDigest}
        showPushOptIn={showPushOptIn}
        compact
      />

      <div className="rise-in-delay grid gap-4 sm:grid-cols-3">
        <StudyStreakCard streak={studyStreak} />

        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Último simulado
          </p>
          <p className="stat-value mt-3">{last ? `${last.score}/30` : "—"}</p>
          {last && (
            <div className="mt-3">
              <Badge tone={last.apto ? "success" : "danger"}>
                {last.apto ? "Apto" : "Em treinamento"}
              </Badge>
            </div>
          )}
          {!last && (
            <p className="muted mt-2 text-sm">Faça seu primeiro simulado.</p>
          )}
        </Card>

        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Seu progresso
          </p>
          <div className="mt-3 space-y-3">
            <Link
              href="/ranking"
              className="flex items-center justify-between gap-2 rounded-lg px-1 py-0.5 transition hover:bg-[var(--hover)]"
            >
              <span className="text-sm">Ranking da semana</span>
              <span className="font-semibold text-[var(--signal)]">
                {myWeekRank >= 0 ? `#${myWeekRank + 1}` : "—"}
              </span>
            </Link>
            <Link
              href="/medalhas"
              className="flex items-center justify-between gap-2 rounded-lg px-1 py-0.5 transition hover:bg-[var(--hover)]"
            >
              <span className="text-sm">Patente do mês</span>
              <span className="flex items-center gap-1.5 font-semibold">
                <LevelMedal levelInfo={levelInfo} size="sm" />
                {levelInfo.name}
              </span>
            </Link>
          </div>
          {myMonthRank >= 0 && (
            <p className="muted mt-3 text-xs">
              #{myMonthRank + 1} no ranking mensal · {monthlyExams} simulado
              {monthlyExams !== 1 ? "s" : ""}
            </p>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
