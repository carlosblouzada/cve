"use client";

import { useEffect, useState } from "react";
import { AppShell, Badge, Button, Card } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

export default function AdminAlunosPage() {
  const [students, setStudents] = useState<Profile[]>([]);

  async function load() {
    const supabase = createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("role", "student")
      .order("created_at", { ascending: false });
    setStudents((data as Profile[]) ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(p: Profile) {
    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ active: !p.active })
      .eq("id", p.id);
    await load();
  }

  return (
    <AppShell nav={<NavLinks isAdmin />}>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Alunos</h1>
        {(students ?? []).map((s) => (
          <Card
            key={s.id}
            className="flex items-center justify-between gap-3"
          >
            <div>
              <p className="font-semibold">{s.full_name}</p>
              <p className="text-xs text-slate-500">
                {new Date(s.created_at).toLocaleString("pt-BR")}
              </p>
              <div className="mt-1">
                <Badge tone={s.active ? "success" : "danger"}>
                  {s.active ? "Ativo" : "Desativado"}
                </Badge>
              </div>
            </div>
            <Button variant="secondary" onClick={() => toggle(s)}>
              {s.active ? "Desativar" : "Ativar"}
            </Button>
          </Card>
        ))}
        {students.length === 0 && (
          <Card>
            <p className="text-slate-400">Nenhum aluno cadastrado ainda.</p>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
