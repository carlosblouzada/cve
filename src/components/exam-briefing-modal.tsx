"use client";

import Link from "next/link";
import { Button, Card } from "@/components/ui";
import { CveEmblem } from "@/components/cve-emblem";
import {
  EXAM_SIZE,
  EXAM_THEME_QUOTAS,
  EXAM_TIME_MINUTES,
  PASS_SCORE,
  THEME_LABELS,
  THEME_KEYS,
} from "@/lib/types";
import { cn } from "@/lib/utils";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--ink-elevated)] px-2 py-2.5 text-center sm:px-3 sm:py-3">
      <p className="display text-lg font-bold leading-none sm:text-xl">{value}</p>
      <p className="muted mt-1 text-[10px] font-semibold uppercase tracking-wide sm:text-xs">
        {label}
      </p>
    </div>
  );
}

function BriefingDetails({
  summary,
  children,
  className,
}: {
  summary: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <details
      className={cn(
        "group rounded-xl border border-[var(--line)] bg-[var(--ink-elevated)]/50",
        className,
      )}
    >
      <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-semibold marker:content-none sm:px-4 sm:py-3">
        <span className="flex items-center justify-between gap-2">
          {summary}
          <span
            className="text-[var(--muted)] transition group-open:rotate-180"
            aria-hidden
          >
            ▾
          </span>
        </span>
      </summary>
      <div className="border-t border-[var(--line)] px-3 pb-3 pt-2 text-sm leading-relaxed sm:px-4 sm:pb-4">
        {children}
      </div>
    </details>
  );
}

export function ExamBriefingModal({ onStart }: { onStart: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-briefing-title"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        aria-hidden
      />
      <Card className="relative z-10 flex max-h-[min(92dvh,640px)] w-full max-w-lg flex-col overflow-hidden !p-0 shadow-2xl rise-in sm:max-h-[85vh] sm:rounded-2xl">
        <div className="overflow-y-auto overscroll-contain px-4 pb-3 pt-4 sm:px-6 sm:pb-4 sm:pt-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <CveEmblem size={40} className="sm:hidden" />
            <CveEmblem size={48} className="hidden sm:block" />
            <div className="min-w-0">
              <p className="eyebrow text-[10px] sm:text-xs">Antes de começar</p>
              <h2
                id="exam-briefing-title"
                className="display mt-0.5 text-xl font-bold sm:mt-1 sm:text-2xl"
              >
                Simulado oficial
              </h2>
            </div>
          </div>

          <p className="muted mt-2 text-xs leading-relaxed sm:text-sm">
            O cronômetro só começa em{" "}
            <strong className="text-[var(--text)]">Iniciar prova</strong>.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-3">
            <Stat label="Questões" value={String(EXAM_SIZE)} />
            <Stat label="Tempo" value={`${EXAM_TIME_MINUTES}m`} />
            <Stat label="Apto" value={`${PASS_SCORE}+`} />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[var(--text)] sm:mt-4 sm:text-sm">
            <strong>1 ponto por acerto</strong> (máx. {EXAM_SIZE}). Pontua no
            ranking e na patente mensal se apto.
          </p>

          <div className="mt-3 space-y-2 sm:mt-4">
            <BriefingDetails summary="Distribuição das questões">
              <ul className="muted space-y-1">
                {THEME_KEYS.map((key) => (
                  <li key={key} className="flex justify-between gap-3">
                    <span>{THEME_LABELS[key]}</span>
                    <span className="shrink-0 font-semibold text-[var(--text)]">
                      {EXAM_THEME_QUOTAS[key]}
                    </span>
                  </li>
                ))}
              </ul>
            </BriefingDetails>

            <BriefingDetails summary="Durante a prova">
              <ul className="muted list-disc space-y-2 pl-4">
                <li>
                  Cronômetro no topo; destaque nos últimos 5 minutos. Ao zerar,
                  o simulado encerra.
                </li>
                <li>
                  Se todas as questões estiverem respondidas no fim do tempo, o
                  envio é automático.
                </li>
                <li>
                  Tempo mínimo oficial: Res. CONTRAN 1020/2025 ({EXAM_TIME_MINUTES}{" "}
                  min).
                </li>
              </ul>
            </BriefingDetails>
          </div>
        </div>

        <div className="shrink-0 border-t border-[var(--line)] bg-[var(--ink-panel)] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Link href="/dashboard" className="sm:mr-auto">
              <Button variant="secondary" className="w-full sm:w-auto">
                Voltar ao painel
              </Button>
            </Link>
            <Button className="w-full sm:w-auto" onClick={onStart}>
              Iniciar prova
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
