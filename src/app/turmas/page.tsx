import { AppShell, PageHeader } from "@/components/ui";
import { CohortCard } from "@/components/cohort-card";
import { NavLinks } from "@/components/nav-links";
import { COHORTS } from "@/lib/cohorts";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function TurmasPage() {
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

  const sorted = [...COHORTS].sort((a, b) => a.order - b.order);

  return (
    <AppShell nav={<NavLinks isAdmin={profile?.role === "admin"} />}>
      <PageHeader
        eyebrow="Histórico do curso"
        title="Turmas CVE"
        description="Registro das turmas que concluíram o curso de Condutor de Veículo de Emergência."
      />

      <div className="rise-in-delay grid gap-5 lg:grid-cols-2">
        {sorted.map((cohort) => (
          <CohortCard key={cohort.id} cohort={cohort} />
        ))}
      </div>
    </AppShell>
  );
}
