import { AppShell, PageHeader } from "@/components/ui";
import { CohortCard } from "@/components/cohort-card";
import { NavLinks } from "@/components/nav-links";
import { COHORTS } from "@/lib/cohorts";
import { requireActiveProfile } from "@/lib/auth";

export default async function TurmasPage() {
  const { profile } = await requireActiveProfile();
  const sorted = [...COHORTS].sort((a, b) => a.order - b.order);

  return (
    <AppShell nav={<NavLinks isAdmin={profile.role === "admin"} />}>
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
