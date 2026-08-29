import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell, Card, PageHeader } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/server";

export default async function AdminHomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { count: qCount } = await supabase
    .from("questions")
    .select("*", { count: "exact", head: true });
  const { count: studentCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "student");
  const { count: attemptCount } = await supabase
    .from("attempts")
    .select("*", { count: "exact", head: true });

  return (
    <AppShell nav={<NavLinks isAdmin />}>
      <PageHeader
        eyebrow="Administração"
        title="Painel admin"
        description="Gerencie banco de questões, turma e códigos de acesso"
      />

      <div className="rise-in-delay grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Questões
          </p>
          <p className="stat-value mt-3">{qCount ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Alunos
          </p>
          <p className="stat-value mt-3">{studentCount ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Simulados
          </p>
          <p className="stat-value mt-3">{attemptCount ?? 0}</p>
        </Card>
      </div>

      <div className="rise-in-delay-2 mt-5 grid gap-3 sm:grid-cols-3">
        {[
          { href: "/admin/questoes", label: "Gerenciar questões" },
          { href: "/admin/codigos", label: "Códigos da turma" },
          { href: "/admin/alunos", label: "Alunos" },
        ].map((item) => (
          <Link key={item.href} href={item.href}>
            <Card className="transition hover:border-[color-mix(in_srgb,var(--signal)_40%,var(--line))]">
              <p className="font-semibold">{item.label}</p>
              <p className="muted mt-1 text-sm">Abrir →</p>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
