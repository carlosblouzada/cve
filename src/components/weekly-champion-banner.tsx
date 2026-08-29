import { Badge, Card } from "@/components/ui";
import { CveEmblem } from "@/components/cve-emblem";
import { UserLevelBadge } from "@/components/user-level-badge";
import type { WeeklyChampionRow } from "@/lib/types";
import { cn, formatWeekRange } from "@/lib/utils";

export function WeeklyChampionBanner({
  champion,
  userId,
  className,
}: {
  champion: WeeklyChampionRow;
  userId: string;
  className?: string;
}) {
  const isMe = champion.user_id === userId;
  const weekLabel = formatWeekRange(champion.week_start);

  return (
    <Card
      className={cn(
        "rise-in-delay relative overflow-hidden border-[color-mix(in_srgb,var(--signal)_45%,var(--line))] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--signal-soft)_80%,transparent),color-mix(in_srgb,var(--ok-soft)_40%,transparent))]",
        isMe && "ring-1 ring-[var(--signal)]/60",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute -right-6 -top-6 text-7xl opacity-20"
        aria-hidden
      >
        🏆
      </div>

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--signal)]">
            {isMe ? "Você venceu a semana!" : "Campeão da semana passada"}
          </p>
          <h2 className="display mt-2 text-2xl font-bold sm:text-3xl">
            {isMe ? "Parabéns!" : champion.full_name}
          </h2>
          <p className="muted mt-2 text-sm leading-relaxed">
            {isMe ? (
              <>
                Você liderou a semana <strong className="text-[var(--text)]">{weekLabel}</strong>{" "}
                com <strong className="text-[var(--ok)]">{champion.total_points} pontos</strong>.
                A turma inteira viu sua vitória.
              </>
            ) : (
              <>
                <strong className="text-[var(--text)]">{champion.full_name}</strong> venceu a semana{" "}
                <strong className="text-[var(--text)]">{weekLabel}</strong> com{" "}
                <strong className="text-[var(--ok)]">{champion.total_points} pontos</strong>.
              </>
            )}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <UserLevelBadge level={champion.level} size="sm" />
            {champion.any_apto && <Badge tone="success">Apto na semana</Badge>}
            <Badge>{champion.best_score}/30 melhor nota</Badge>
            <Badge>{champion.attempts_count} prova{champion.attempts_count !== 1 ? "s" : ""}</Badge>
          </div>
        </div>

        <div className="shrink-0 rounded-2xl border border-[var(--line)] bg-[color-mix(in_srgb,var(--ink)_70%,transparent)] px-5 py-4 text-center sm:min-w-[9rem]">
          <CveEmblem size={40} variant="gold" className="mx-auto" />
          <p className="display mt-2 text-3xl font-bold text-[var(--ok)]">
            {champion.total_points}
          </p>
          <p className="muted text-[10px] font-semibold uppercase tracking-wider">pontos</p>
        </div>
      </div>

      <p className="relative mt-4 border-t border-[var(--line)] pt-4 text-sm text-[var(--muted)]">
        <strong className="text-[var(--text)]">Nova semana começou.</strong> O ranking foi zerado —
        quem lidera agora?
      </p>
    </Card>
  );
}
