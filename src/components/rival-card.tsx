import { Card } from "@/components/ui";
import type { RivalInfo } from "@/lib/competition";
import { cn } from "@/lib/utils";

function RivalBlock({
  title,
  emoji,
  rival,
}: {
  title: string;
  emoji: string;
  rival: RivalInfo | null;
}) {
  if (!rival) {
    return (
      <div className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--ink)]/30 px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          {title}
        </p>
        <p className="muted mt-2 text-sm">Sem rival ainda — seja o primeiro!</p>
      </div>
    );
  }

  return (
    <div className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--ink)]/30 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
        {title}
      </p>
      <div className="mt-2 flex items-start gap-2">
        <span className="text-xl" aria-hidden>
          {emoji}
        </span>
        <div>
          <p className="font-semibold leading-snug">
            {rival.isChasing ? (
              <>
                {rival.name} te persegue
                <span className="muted ml-1 text-sm font-normal">#{rival.rank}</span>
              </>
            ) : (
              <>
                Alvo: {rival.name}
                <span className="muted ml-1 text-sm font-normal">#{rival.rank}</span>
              </>
            )}
          </p>
          <p className="mt-1 text-sm text-[var(--signal)]">{rival.gapLabel}</p>
        </div>
      </div>
    </div>
  );
}

export function RivalCard({
  weeklyRival,
  monthlyRival,
  className,
}: {
  weeklyRival: RivalInfo | null;
  monthlyRival: RivalInfo | null;
  className?: string;
}) {
  if (!weeklyRival && !monthlyRival) return null;

  return (
    <Card className={cn("rise-in-delay", className)}>
      <h2 className="display text-lg font-bold">Seus rivais</h2>
      <p className="muted mt-1 text-sm">
        Competição direta com a turma — passe quem está à frente.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <RivalBlock title="Rival da semana" emoji="⚔️" rival={weeklyRival} />
        <RivalBlock title="Rival do mês" emoji="🎯" rival={monthlyRival} />
      </div>
    </Card>
  );
}
