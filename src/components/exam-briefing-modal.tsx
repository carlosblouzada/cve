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

export function ExamBriefingModal({ onStart }: { onStart: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-briefing-title"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        aria-hidden
      />
      <Card className="relative z-10 w-full max-w-lg rise-in shadow-2xl">
        <div className="flex items-center gap-3">
          <CveEmblem size={48} />
          <div>
            <p className="eyebrow">Antes de começar</p>
            <h2
              id="exam-briefing-title"
              className="display mt-1 text-2xl font-bold"
            >
              Simulado oficial
            </h2>
          </div>
        </div>
        <p className="muted mt-2 text-sm leading-relaxed">
          Leia as regras abaixo. O cronômetro só começa quando você clicar em{" "}
          <strong className="text-[var(--text)]">Iniciar prova</strong>.
        </p>

        <ul className="mt-5 space-y-3 text-sm leading-relaxed">
          <li className="flex gap-3">
            <span className="text-[var(--signal)]" aria-hidden>
              •
            </span>
            <span>
              <strong className="text-[var(--text)]">{EXAM_SIZE} questões</strong>{" "}
              com foco em legislação e direção defensiva:
              <ul className="muted mt-2 space-y-1 pl-4">
                {THEME_KEYS.map((key) => (
                  <li key={key}>
                    {THEME_LABELS[key]}: {EXAM_THEME_QUOTAS[key]}
                  </li>
                ))}
              </ul>
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-[var(--signal)]" aria-hidden>
              •
            </span>
            <span>
              <strong className="text-[var(--text)]">
                {EXAM_TIME_MINUTES} minutos
              </strong>{" "}
              para concluir (tempo mínimo oficial — Res. CONTRAN 1020/2025).
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-[var(--signal)]" aria-hidden>
              •
            </span>
            <span>
              Apto com{" "}
              <strong className="text-[var(--text)]">
                {PASS_SCORE} acertos ou mais
              </strong>{" "}
              (70%).
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-[var(--signal)]" aria-hidden>
              •
            </span>
            <span>
              Cronômetro visível no topo. Nos últimos 5 minutos ele fica em
              destaque; ao zerar, o simulado encerra.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-[var(--signal)]" aria-hidden>
              •
            </span>
            <span>
              Se todas as questões estiverem respondidas quando o tempo acabar,
              o envio é automático. Caso contrário, conclua e envie manualmente.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-[var(--signal)]" aria-hidden>
              •
            </span>
            <span>
              Pontuação: <strong className="text-[var(--text)]">1 ponto por acerto</strong>{" "}
              (máx. {EXAM_SIZE}), só conta no ranking se apto ({PASS_SCORE}+).
              Busque a nota máxima para liderar o placar.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-[var(--signal)]" aria-hidden>
              •
            </span>
            <span>
              Este simulado <strong className="text-[var(--text)]">conta no ranking</strong>{" "}
              semanal e na patente mensal.
            </span>
          </li>
        </ul>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link href="/dashboard" className="sm:mr-auto">
            <Button variant="secondary" className="w-full sm:w-auto">
              Voltar ao painel
            </Button>
          </Link>
          <Button className="w-full sm:w-auto" onClick={onStart}>
            Iniciar prova
          </Button>
        </div>
      </Card>
    </div>
  );
}
