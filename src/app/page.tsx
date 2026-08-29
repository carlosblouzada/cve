import Link from "next/link";
import { getAuthUser } from "@/lib/auth";
import { Button, Card } from "@/components/ui";
import { CohortCard } from "@/components/cohort-card";
import { CveLogo } from "@/components/cve-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { COHORTS } from "@/lib/cohorts";

export default async function HomePage() {
  const user = await getAuthUser();

  return (
    <div className="page-shell relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div className="page-content w-full max-w-3xl text-center">
        <div className="rise-in mx-auto flex justify-center">
          <CveLogo href="/" size={88} textClassName="text-3xl sm:text-4xl" />
        </div>
        <p className="eyebrow rise-in-delay mx-auto mt-5 justify-center">
          Condutor de Veículo de Emergência
        </p>
        <h1 className="display rise-in-delay mt-3 text-4xl font-bold sm:text-5xl">
          Treine a prova oficial
        </h1>
        <p className="muted rise-in-delay-2 mx-auto mt-5 max-w-xl text-base sm:text-lg">
          Treine a prova oficial com 30 questões. Apto a partir de 21 acertos.
          Ranking semanal para a turma evoluir junto.
        </p>

        <div className="rise-in-delay-2 mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {user ? (
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button className="w-full px-8 py-3 text-base">
                Ir para o painel
              </Button>
            </Link>
          ) : (
            <>
              <Link href="/cadastro" className="w-full sm:w-auto">
                <Button className="w-full px-8 py-3 text-base">
                  Criar conta
                </Button>
              </Link>
              <Link href="/login" className="w-full sm:w-auto">
                <Button
                  variant="secondary"
                  className="w-full px-8 py-3 text-base"
                >
                  Entrar
                </Button>
              </Link>
            </>
          )}
        </div>

        <div className="mt-12 grid gap-3 text-left sm:grid-cols-3">
          {[
            { title: "30 questões", desc: "Sorteio inteligente do banco" },
            { title: "Apto ≥ 21", desc: "Mesmo critério da prova oficial" },
            { title: "Ranking semanal", desc: "Gamificação em tempo real" },
          ].map((item) => (
            <Card key={item.title} className="!p-4">
              <p className="display text-xl font-bold text-[var(--signal)]">
                {item.title}
              </p>
              <p className="muted mt-1 text-sm">{item.desc}</p>
            </Card>
          ))}
        </div>

        <div className="rise-in-delay-2 mt-14 text-left">
          <p className="eyebrow">Turmas 2026</p>
          <h2 className="display mt-2 text-2xl font-bold sm:text-3xl">
            Quem já passou pelo curso
          </h2>
          <p className="muted mt-2 max-w-2xl text-sm sm:text-base">
            Duas turmas formadas em 2026. A Turma 02 tem foto oficial do
            encerramento do curso.
          </p>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            {COHORTS.map((cohort) => (
              <CohortCard key={cohort.id} cohort={cohort} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
