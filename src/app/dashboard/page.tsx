import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell, Badge, Button, Card, PageHeader } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { COHORTS } from "@/lib/cohorts";
import { createClient } from "@/lib/supabase/server";
import { PASS_SCORE } from "@/lib/types";
import { currentWeekStartISO } from "@/lib/utils";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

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

  const weekStart = currentWeekStartISO();
  const { data: attempts } = await supabase
    .from("attempts")
    .select("*")
    .eq("user_id", user.id)
    .eq("mode", "exam")
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: weekRows } = await supabase.rpc("get_weekly_leaderboard", {
    p_week: weekStart,
  });

  const myRank =
    (weekRows as { user_id: string }[] | null)?.findIndex(
      (r) => r.user_id === user.id,
    ) ?? -1;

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

      <div className="rise-in-delay grid gap-4 sm:grid-cols-3">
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
            {myRank >= 0 ? `#${myRank + 1}` : "—"}
          </p>
          <p className="muted mt-2 text-sm">
            {weekRows?.length ?? 0} alunos no placar
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Simulados feitos
          </p>
          <p className="stat-value mt-3">{attempts?.length ?? 0}+</p>
          <p className="muted mt-2 text-sm">últimos registrados</p>
        </Card>
      </div>

      <Card className="rise-in-delay-2 mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="display text-2xl font-bold">Simulado oficial</h2>
          <p className="muted mt-1 text-sm">
            30 questões mistas · apto, pontos e ranking semanal.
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
            {COHORTS.length} turmas formadas em 2026 — veja a foto da 2ª turma e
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
