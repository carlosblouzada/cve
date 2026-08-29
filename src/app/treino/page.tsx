"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell, Badge, Button, Card, PageHeader } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { createClient } from "@/lib/supabase/client";
import {
  PRACTICE_SIZES,
  THEME_KEYS,
  THEME_LABELS,
  type QuestionTheme,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const THEME_BLURBS: Record<QuestionTheme, string> = {
  legislacao: "Normas, placas e regras de circulação",
  direcao_defensiva: "Antecipação, riscos e condução segura",
  primeiros_socorros: "Atendimento inicial e cena segura",
  relacionamento: "Ética, comunicação e trabalho em equipe",
};

export default function TreinoPage() {
  const router = useRouter();
  const [theme, setTheme] = useState<QuestionTheme | null>(null);
  const [count, setCount] = useState<(typeof PRACTICE_SIZES)[number]>(15);
  const [counts, setCounts] = useState<Partial<Record<QuestionTheme, number>>>(
    {},
  );
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      const [{ data: profile }, { data: questions }] = await Promise.all([
        supabase.from("profiles").select("role, active").eq("id", user.id).single(),
        supabase.from("questions").select("theme").eq("active", true),
      ]);
      if (cancelled) return;
      if (!profile?.active) {
        setError("Conta desativada.");
        setLoading(false);
        return;
      }
      setIsAdmin(profile.role === "admin");
      const map: Partial<Record<QuestionTheme, number>> = {};
      for (const row of questions ?? []) {
        const t = row.theme as QuestionTheme;
        map[t] = (map[t] ?? 0) + 1;
      }
      setCounts(map);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const availableForTheme = theme ? (counts[theme] ?? 0) : 0;
  const maxAllowed = Math.min(30, availableForTheme);
  const sizeOptions = useMemo(
    () =>
      theme
        ? PRACTICE_SIZES.filter((n) => n <= maxAllowed)
        : [...PRACTICE_SIZES],
    [theme, maxAllowed],
  );

  useEffect(() => {
    if (theme && count > maxAllowed && maxAllowed >= 10) {
      const fallback =
        [...PRACTICE_SIZES].reverse().find((n) => n <= maxAllowed) ?? 10;
      setCount(fallback as (typeof PRACTICE_SIZES)[number]);
    }
  }, [theme, count, maxAllowed]);

  function start() {
    if (!theme) {
      setError("Escolha um tema para treinar.");
      return;
    }
    if (availableForTheme < 10) {
      setError("Este tema ainda não tem questões suficientes.");
      return;
    }
    const n = Math.min(count, maxAllowed);
    router.push(`/treino/sessao?theme=${theme}&n=${n}`);
  }

  if (loading) {
    return (
      <AppShell nav={<NavLinks isAdmin={isAdmin} />}>
        <Card>
          <p className="muted">Carregando temas…</p>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell nav={<NavLinks isAdmin={isAdmin} />}>
      <PageHeader
        eyebrow="Treino livre"
        title="Treinar por categoria"
        description="Escolha um tema e monte um bloco de 10 a 30 questões. Não conta no ranking — o simulado oficial continua sendo o principal."
      />

      <div className="rise-in-delay space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {THEME_KEYS.map((key) => {
            const n = counts[key] ?? 0;
            const selected = theme === key;
            const disabled = n < 10;
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setTheme(key);
                  setError(null);
                }}
                className={cn(
                  "rounded-2xl border px-4 py-4 text-left transition",
                  selected
                    ? "border-[var(--signal)] bg-[var(--signal-soft)]"
                    : "border-[var(--line)] bg-[var(--ink)]/40 hover:border-[color-mix(in_srgb,var(--signal)_40%,var(--line))]",
                  disabled && "cursor-not-allowed opacity-45",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="display text-lg font-bold">{THEME_LABELS[key]}</p>
                  <Badge>{n} q.</Badge>
                </div>
                <p className="muted mt-1 text-sm">{THEME_BLURBS[key]}</p>
              </button>
            );
          })}
        </div>

        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Quantidade de questões
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {sizeOptions.map((n) => {
              const disabled = !!theme && n > maxAllowed;
              return (
                <button
                  key={n}
                  type="button"
                  disabled={disabled}
                  onClick={() => setCount(n)}
                  className={cn(
                    "h-10 min-w-12 rounded-xl px-3 text-sm font-semibold transition",
                    count === n
                      ? "bg-[var(--signal)] text-[#1a1200]"
                      : "bg-[var(--ink-elevated)] text-[var(--muted)] hover:text-[var(--text)]",
                    disabled && "opacity-40",
                  )}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <p className="muted mt-3 text-sm">
            {theme
              ? `Treino de ${THEME_LABELS[theme]} com ${Math.min(count, maxAllowed)} questões.`
              : "Selecione um tema acima para começar."}
          </p>
        </Card>

        {error && <p className="text-sm text-[var(--bad)]">{error}</p>}

        <div className="flex flex-wrap gap-3">
          <Button onClick={start} disabled={!theme}>
            Iniciar treino
          </Button>
          <Link href="/simulado">
            <Button variant="secondary">Simulado oficial (30 q.)</Button>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
