"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell, Badge, Button, Card, Input, Label } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/client";

type ClassCode = {
  id: string;
  code: string;
  active: boolean;
  created_at: string;
};

export default function AdminCodigosPage() {
  const [codes, setCodes] = useState<ClassCode[]>([]);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const supabase = createClient();
    const { data } = await supabase
      .from("class_codes")
      .select("*")
      .order("created_at", { ascending: false });
    setCodes((data as ClassCode[]) ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error: err } = await supabase.from("class_codes").insert({
      code: code.trim().toUpperCase(),
      created_by: user?.id,
      active: true,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setCode("");
    await load();
  }

  async function toggle(c: ClassCode) {
    const supabase = createClient();
    await supabase
      .from("class_codes")
      .update({ active: !c.active })
      .eq("id", c.id);
    await load();
  }

  return (
    <AppShell nav={<NavLinks isAdmin />}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Códigos da turma</h1>
        <Card>
          <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label htmlFor="code">Novo código</Label>
              <Input
                id="code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="CVE2026B"
              />
            </div>
            <Button type="submit">Criar</Button>
          </form>
          {error && <p className="mt-2 text-sm text-[var(--bad)]">{error}</p>}
        </Card>
        <div className="space-y-2">
          {codes.map((c) => (
            <Card
              key={c.id}
              className="flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-mono text-lg font-bold">{c.code}</p>
                <Badge tone={c.active ? "success" : "neutral"}>
                  {c.active ? "Ativo" : "Revogado"}
                </Badge>
              </div>
              <Button variant="secondary" onClick={() => toggle(c)}>
                {c.active ? "Revogar" : "Reativar"}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
