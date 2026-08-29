import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell, Badge, Card } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/server";
import { THEME_LABELS, type AttemptMode, type QuestionTheme } from "@/lib/types";
import { formatDuration } from "@/lib/utils";

export default async function HistoricoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const { data: attempts } = await supabase
    .from("attempts")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(40);

  return (
    <AppShell nav={<NavLinks isAdmin={profile?.role === "admin"} />}>
      <div className="space-y-4">
        <div>
          <h1 className="display text-2xl font-bold">Meu histórico</h1>
          <p className="muted mt-1 text-sm">
            Simulados oficiais entram no ranking. Treinos por tema ficam só para
            revisão.
          </p>
        </div>
        <div className="space-y-3">
          {(attempts ?? []).length === 0 && (
            <Card>
              <p className="muted">
                Você ainda não fez nenhum simulado.{" "}
                <Link href="/simulado" className="text-[var(--signal)]">
                  Começar agora
                </Link>
              </p>
            </Card>
          )}
          {(attempts ?? []).map((a) => {
            const mode = (a.mode ?? "exam") as AttemptMode;
            const isPractice = mode === "practice";
            const total = a.question_count ?? 30;
            const themeLabel =
              isPractice && a.theme
                ? THEME_LABELS[a.theme as QuestionTheme]
                : null;
            return (
              <Link key={a.id} href={`/resultado/${a.id}`} className="block">
                <Card className="flex items-center justify-between gap-4 transition hover:border-[color-mix(in_srgb,var(--signal)_35%,var(--line))]">
                  <div>
                    <p className="font-semibold">
                      {a.score}/{total}
                      {!isPractice && ` · ${a.points} pts`}
                    </p>
                    <p className="muted text-sm">
                      {isPractice
                        ? `Treino${themeLabel ? ` · ${themeLabel}` : ""}`
                        : "Simulado oficial"}{" "}
                      · {new Date(a.created_at).toLocaleString("pt-BR")} ·{" "}
                      {formatDuration(a.duration_seconds)}
                    </p>
                  </div>
                  {isPractice ? (
                    <Badge>Treino</Badge>
                  ) : (
                    <Badge tone={a.apto ? "success" : "danger"}>
                      {a.apto ? "Apto" : "Em treinamento"}
                    </Badge>
                  )}
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
