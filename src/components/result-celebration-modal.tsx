"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card } from "@/components/ui";
import { CveEmblem } from "@/components/cve-emblem";
import { LevelMedal } from "@/components/level-medal";
import { UserLevelBadge } from "@/components/user-level-badge";
import type { LevelDefinition } from "@/lib/levels";
import { PASS_SCORE } from "@/lib/types";

type Props = {
  leveledUp: boolean;
  levelInfo: LevelDefinition;
  level: number;
  isFirstApto: boolean;
  points: number;
  apto: boolean;
};

export function ResultCelebrationModal({
  leveledUp,
  levelInfo,
  level,
  isFirstApto,
  points,
  apto,
}: Props) {
  const [open, setOpen] = useState(false);
  const isLegend = leveledUp && levelInfo.level === 10;

  useEffect(() => {
    if (leveledUp || isFirstApto) setOpen(true);
  }, [leveledUp, isFirstApto]);

  if (!open) return null;

  const showBoth = isFirstApto && leveledUp;
  const title = showBoth
    ? "Conquistas desbloqueadas!"
    : isFirstApto
      ? "Primeiro apto!"
      : isLegend
        ? "Lenda CVE — emblema desbloqueado!"
        : leveledUp
          ? "Nova patente do mês!"
          : "Conquista";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
    >
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-hidden
        onClick={() => setOpen(false)}
      />
      <Card className="relative z-10 w-full max-w-md rise-in text-center shadow-2xl">
        <p className="eyebrow">Conquista desbloqueada</p>
        <h2 id="celebration-title" className="display mt-1 text-2xl font-bold">
          {title}
        </h2>

        <div className="mt-6 flex justify-center gap-4">
          {isFirstApto && !isLegend && (
            <div>
              <span className="text-6xl" aria-hidden>
                ✅
              </span>
              {showBoth && (
                <p className="muted mt-2 text-xs">Primeiro apto</p>
              )}
            </div>
          )}
          {leveledUp && (
            <div>
              {isLegend ? (
                <CveEmblem variant="gold" size={80} priority />
              ) : (
                <LevelMedal levelInfo={levelInfo} size="lg" />
              )}
              {showBoth && (
                <p className="muted mt-2 text-xs">{levelInfo.name}</p>
              )}
            </div>
          )}
        </div>

        {isFirstApto && (
          <p className="mt-4 text-sm leading-relaxed">
            Você atingiu <strong>{PASS_SCORE}+ acertos</strong> pela primeira vez.
            Continue buscando a nota máxima para subir no ranking.
          </p>
        )}

        {leveledUp && !showBoth && (
          <div className="mt-4 space-y-2">
            <p className="display text-xl font-bold">{levelInfo.name}</p>
            <UserLevelBadge level={level} className="justify-center" />
            <p className="muted text-sm leading-relaxed">
              {levelInfo.description}
            </p>
            {isLegend && (
              <p className="text-xs text-[var(--signal)]">
                Patente máxima do mês — emblema CVE conquistado!
              </p>
            )}
          </div>
        )}

        {showBoth && (
          <div className="mt-4 space-y-2">
            <p className="display text-lg font-bold">
              Agora você é {levelInfo.name}
            </p>
            <UserLevelBadge level={level} className="justify-center" />
          </div>
        )}

        <p className="muted mt-4 text-sm">
          {apto
            ? `+${points} pontos no ranking (${points} acertos)`
            : "Sem pontos — precisa de 21+ acertos para pontuar"}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/medalhas">
            <Button variant="secondary">Ver patentes</Button>
          </Link>
          <Button onClick={() => setOpen(false)}>Continuar</Button>
        </div>
      </Card>
    </div>
  );
}
