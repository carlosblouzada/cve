import { LEVELS, getLevelInfo } from "@/lib/levels";
import { LevelMedal } from "@/components/level-medal";
import { cn } from "@/lib/utils";

function requirementLabel(examsRequired: number): string {
  if (examsRequired === 0) return "Todo mundo recomeça assim no dia 1º";
  return `${examsRequired} simulado${examsRequired > 1 ? "s" : ""} no mês`;
}

export function MedalLadder({ currentLevel }: { currentLevel: number }) {
  return (
    <ol className="rise-in-delay relative space-y-0">
      {LEVELS.map((def, index) => {
        const unlocked = currentLevel >= def.level;
        const isCurrent = currentLevel === def.level;
        const isLast = index === LEVELS.length - 1;
        const isLegend = def.level === 10;

        return (
          <li key={def.level} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast && (
              <span
                className={cn(
                  "absolute left-[1.125rem] top-10 bottom-0 w-px -translate-x-1/2",
                  isLegend && "left-[1.25rem]",
                  unlocked ? "bg-[var(--signal)]/40" : "bg-[var(--line)]",
                )}
                aria-hidden
              />
            )}

            <div
              className={cn(
                "relative z-10 flex shrink-0 items-center justify-center rounded-full ring-2",
                isLegend ? "h-10 w-10" : "h-9 w-9",
                isCurrent && isLegend
                  ? "bg-[var(--signal-soft)] ring-amber-400/70 shadow-[0_0_14px_rgba(234,179,8,0.35)]"
                  : isCurrent
                    ? "bg-[var(--signal-soft)] ring-[var(--signal)]"
                    : unlocked && isLegend
                      ? "bg-[var(--ink-elevated)] ring-amber-400/50"
                      : unlocked
                        ? "bg-[var(--ink-elevated)] ring-[var(--signal)]/35"
                        : "bg-[var(--ink-elevated)] ring-[var(--line)]",
                !unlocked && !isLegend && "opacity-70",
              )}
              aria-hidden
            >
              <LevelMedal
                levelInfo={def}
                size={isLegend ? "md" : "sm"}
                locked={!unlocked}
              />
            </div>

            <div
              className={cn(
                "min-w-0 flex-1 rounded-xl border px-4 py-3",
                isCurrent && isLegend
                  ? "border-amber-400/40 bg-[color-mix(in_srgb,#eab308_12%,var(--signal-soft))] ring-1 ring-amber-400/30"
                  : isCurrent
                  ? "border-[color-mix(in_srgb,var(--signal)_45%,var(--line))] bg-[var(--signal-soft)]/25 ring-1 ring-[var(--signal)]/40"
                  : unlocked
                    ? "border-[color-mix(in_srgb,var(--signal)_20%,var(--line))]"
                    : "border-[var(--line)] opacity-60",
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="display font-bold leading-snug">{def.name}</h3>
                {isCurrent && (
                  <span className="rounded-full bg-[var(--signal-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--signal)]">
                    Atual
                  </span>
                )}
                {unlocked && !isCurrent && (
                  <span className="rounded-full bg-[var(--ok-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ok)]">
                    Desbloqueada
                  </span>
                )}
                {!unlocked && (
                  <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Bloqueada
                  </span>
                )}
              </div>
              <p className="muted mt-1 text-sm">{def.description}</p>
              <p className="mt-1.5 text-xs text-[var(--muted)]">
                {requirementLabel(def.examsRequired)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function MedalLadderSummary({ currentLevel }: { currentLevel: number }) {
  const info = getLevelInfo(currentLevel);
  const next = LEVELS[currentLevel] ?? null;

  return (
    <div className="flex items-center gap-3 text-sm">
      <LevelMedal levelInfo={info} size="lg" />
      <div>
        <p className="font-semibold">{info.name}</p>
        {next ? (
          <p className="muted flex items-center gap-1.5 text-xs">
            Próxima:
            {next.emblem ? (
              <LevelMedal levelInfo={next} size="sm" locked />
            ) : (
              <span aria-hidden>{next.medal}</span>
            )}
            {next.name}
          </p>
        ) : (
          <p className="text-xs text-[var(--ok)]">Patente máxima do mês</p>
        )}
      </div>
    </div>
  );
}
