"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell, Badge, Button, Card, Input, Label } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/client";
import type { Question, QuestionTheme } from "@/lib/types";
import { THEME_LABELS } from "@/lib/types";

const empty = {
  prompt: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_option: "A" as "A" | "B" | "C" | "D",
  theme: "legislacao" as QuestionTheme,
};

export default function AdminQuestoesPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    const supabase = createClient();
    const { data } = await supabase
      .from("questions")
      .select("*")
      .order("created_at", { ascending: false });
    setQuestions((data as Question[]) ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const { error: err } = await supabase.from("questions").insert(form);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    setForm(empty);
    await load();
  }

  async function toggleActive(q: Question) {
    const supabase = createClient();
    await supabase
      .from("questions")
      .update({ active: !q.active })
      .eq("id", q.id);
    await load();
  }

  return (
    <AppShell nav={<NavLinks isAdmin />}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Questões</h1>
        <Card>
          <h2 className="font-semibold">Nova questão</h2>
          <form onSubmit={onSubmit} className="mt-4 space-y-3">
            <div>
              <Label htmlFor="prompt">Enunciado</Label>
              <textarea
                id="prompt"
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                rows={3}
                value={form.prompt}
                onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              />
            </div>
            {(["a", "b", "c", "d"] as const).map((k) => (
              <div key={k}>
                <Label htmlFor={`opt_${k}`}>Opção {k.toUpperCase()}</Label>
                <Input
                  id={`opt_${k}`}
                  required
                  value={form[`option_${k}`]}
                  onChange={(e) =>
                    setForm({ ...form, [`option_${k}`]: e.target.value })
                  }
                />
              </div>
            ))}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="correct">Resposta correta</Label>
                <select
                  id="correct"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm"
                  value={form.correct_option}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      correct_option: e.target.value as "A" | "B" | "C" | "D",
                    })
                  }
                >
                  {["A", "B", "C", "D"].map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="theme">Tema</Label>
                <select
                  id="theme"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm"
                  value={form.theme}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      theme: e.target.value as QuestionTheme,
                    })
                  }
                >
                  {(Object.keys(THEME_LABELS) as QuestionTheme[]).map((t) => (
                    <option key={t} value={t}>
                      {THEME_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {error && <p className="text-sm text-rose-400">{error}</p>}
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando…" : "Adicionar"}
            </Button>
          </form>
        </Card>

        <div className="space-y-2">
          <p className="text-sm text-slate-400">{questions.length} no banco</p>
          {questions.map((q) => (
            <Card key={q.id} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={q.active ? "success" : "neutral"}>
                    {q.active ? "Ativa" : "Inativa"}
                  </Badge>
                  <Badge>{THEME_LABELS[q.theme]}</Badge>
                  <Badge tone="warn">Gab. {q.correct_option}</Badge>
                </div>
                <p className="mt-2 text-sm">{q.prompt}</p>
              </div>
              <Button variant="secondary" onClick={() => toggleActive(q)}>
                {q.active ? "Desativar" : "Ativar"}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
