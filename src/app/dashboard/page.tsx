import Link from "next/link";
import { AppShell, Badge, Button, Card, PageHeader } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { UserLevelBadge } from "@/components/user-level-badge";
import { WeeklyChampionBanner } from "@/components/weekly-champion-banner";
import { COHORTS } from "@/lib/cohorts";
import { getAuthProfile, requireAuthUser } from "@/lib/auth";
import {
  examsUntilNextLevel,
  getLevelInfo,
  getNextLevelInfo,
  levelFromMonthlyExams,
} from "@/lib/levels";
import { createClient } from "@/lib/supabase/server";
import type { MonthlyMedalboardRow, WeeklyChampionRow } from "@/lib/types";
import { PASS_SCORE } from "@/lib/types";
import {
  currentMonthStartISO,
  currentWeekStartISO,
  formatMonthLabel,
  getLastWeekChampion,
} from "@/lib/utils";

export default async function DashboardPage() {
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

  const [{ data: attempts }, { data: weekRows }, { data: monthRows }, { data: champions }] =
    await Promise.all([
      supabase
        .from("attempts")
        .select("score, apto, points, created_at")
        .eq("user_id", user.id)
        .eq("mode", "exam")
        .order("created_at", { ascending: false })
        .limit(5),
      supabase.rpc("get_weekly_leaderboard", { p_week: weekStart }),
      supabase.rpc("get_monthly_medalboard", { p_month: monthStart }),
      supabase.rpc("get_weekly_champions"),
    ]);

  const lastWeekChampion = getLastWeekChampion(
    (champions as WeeklyChampionRow[]) ?? [],
  );

  const myWeekRank =
    (weekRows as { user_id: string }[] | null)?.findIndex(
      (r) => r.user_id === user.id,
    ) ?? -1;

  const monthBoard = (monthRows as MonthlyMedalboardRow[]) ?? [];
  const myMonth = monthBoard.find((r) => r.user_id === user.id);
  const myMonthRank = monthBoard.findIndex((r) => r.user_id === user.id);
  const monthlyExams = myMonth?.exam_count ?? 0;
  const monthlyPoints = myMonth?.total_points ?? 0;
  const level = levelFromMonthlyExams(monthlyExams);
  const levelInfo = getLevelInfo(level);
  const nextLevel = getNextLevelInfo(level);
  const untilNext = examsUntilNextLevel(monthlyExams);

  const last = attempts?.[0];
  const isAdmin = profile.role === "admin";
  const firstName = profile.full_name.split(" ")[0];

  return (
    <AppShell nav={<NavLinks isAdmin={isAdmin} />}>
      <PageHeader
        eyebrow="Painel do aluno"
        title={`Olá, ${firstName}`}
        description={`Prova com 30 questões · Apto com ${PASS_SCORE}+ acertos`}
      />

      {lastWeekChampion && (
        <WeeklyChampionBanner
          champion={lastWeekChampion}
          userId={user.id}
          className="mb-5"
        />
      )}

      <Card className="rise-in-delay mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="text-4xl" aria-hidden>
            {levelInfo.medal}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="display text-xl font-bold">{levelInfo.name}</h2>
              <UserLevelBadge level={level} showLabel={false} size="sm" />
            </div>
            <p className="muted mt-1 text-sm">
              Patente de {formatMonthLabel(monthStart)} · reinicia todo dia 1º
            </p>
            <p className="muted mt-1 text-sm">{levelInfo.description}</p>
            {nextLevel ? (
              <p className="mt-2 text-sm text-[var(--signal)]">
                Próxima: {nextLevel.medal} {nextLevel.name} — faltam{" "}
                {untilNext} simulado{untilNext !== 1 ? "s" : ""} neste mês
              </p>
            ) : (
              <p className="mt-2 text-sm text-[var(--ok)]">
                Patente máxima do mês! Continue acumulando pontos.
              </p>
            )}
          </div>
        </div>
        <Link href="/medalhas">
          <Button variant="secondary" className="w-full sm:w-auto">
            Ver patentes do mês
          </Button>
        </Link>
      </Card>

      <div className="rise-in-delay grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Ranking da semana
          </p>
          <p className="stat-value mt-3">
            {myWeekRank >= 0 ? `#${myWeekRank + 1}` : "—"}
          </p>
          <p className="muted mt-2 text-sm">
            {weekRows?.length ?? 0} alunos · pontos semanais
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Simulados no mês
          </p>
          <p className="stat-value mt-3">{monthlyExams}</p>
          <p className="muted mt-2 text-sm">
            {myMonthRank >= 0
              ? `#${myMonthRank + 1} em treino mensal`
              : "faça um simulado"}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Pontos do mês
          </p>
          <p className="stat-value mt-3 text-[var(--ok)]">{monthlyPoints}</p>
          <p className="muted mt-2 text-sm">soma dos simulados oficiais</p>
        </Card>
      </div>

      <Card className="rise-in-delay-2 mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="display text-2xl font-bold">Simulado oficial</h2>
          <p className="muted mt-1 text-sm">
            30 questões mistas · pontos no ranking semanal e patente mensal.
          </p>
        </div>
        <Link href="/simulado">
          <Button className="w-full px-6 sm:w-auto">Iniciar simulado</Button>
        </Link>
      </Card>

      <Card className="rise-in-delay-2 mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="display text-xl font-bold">Treinar um tema</h2>
          <p className="muted mt-1 text-sm">
            Bloco de 10 a 30 questões de uma categoria. Só para estudo — sem
            pontos no ranking.
          </p>
        </div>
        <Link href="/treino">
          <Button variant="secondary" className="w-full px-6 sm:w-auto">
            Escolher categoria
          </Button>
        </Link>
      </Card>

      <Card className="rise-in-delay-2 mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="display text-xl font-bold">Turmas do curso</h2>
          <p className="muted mt-1 text-sm">
            {COHORTS.length} turmas formadas em 2026 — veja a foto da Turma 02 e
            o histórico.
          </p>
        </div>
        <Link href="/turmas">
          <Button variant="secondary" className="w-full px-6 sm:w-auto">
            Ver turmas
          </Button>
        </Link>
      </Card>
    </AppShell>
  );
}
