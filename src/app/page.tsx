import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button, Card } from "@/components/ui";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-4 py-12">
      <div className="page-content w-full max-w-3xl text-center">
        <p className="eyebrow rise-in mx-auto justify-center">
          Condutor de Veículo de Emergência
        </p>
        <h1 className="display rise-in-delay mt-4 text-5xl font-bold sm:text-7xl">
          CVE<span className="text-[var(--signal)]"> Simulados</span>
        </h1>
        <p className="muted rise-in-delay-2 mx-auto mt-5 max-w-xl text-base sm:text-lg">
          Treine a prova oficial com 30 questões. Apto a partir de 21 acertos.
          Ranking semanal para a turma evoluir junto.
        </p>

        <div className="rise-in-delay-2 mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/cadastro" className="w-full sm:w-auto">
            <Button className="w-full px-8 py-3 text-base">Criar conta</Button>
          </Link>
          <Link href="/login" className="w-full sm:w-auto">
            <Button variant="secondary" className="w-full px-8 py-3 text-base">
              Entrar
            </Button>
          </Link>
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
      </div>
    </div>
  );
}
