import { Badge, Card } from "@/components/ui";
import { CveEmblem } from "@/components/cve-emblem";
import { UserLevelBadge } from "@/components/user-level-badge";
import type { MonthlyChampionRow } from "@/lib/types";
import { cn, formatMonthLabel } from "@/lib/utils";

export function MonthlyChampionBanner({
  champion,
  userId,
  className,
}: {
  champion: MonthlyChampionRow;
  userId: string;
  className?: string;
}) {
  const isMe = champion.user_id === userId;
  const monthLabel = formatMonthLabel(champion.month_start);

  return (
    <Card
      className={cn(
        "rise-in-delay relative overflow-hidden border-[color-mix(in_srgb,var(--ok)_40%,var(--line))] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--ok-soft)_70%,transparent),color-mix(in_srgb,var(--signal-soft)_35%,transparent))]",
        isMe && "ring-1 ring-[var(--ok)]/55",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute -right-6 -top-6 text-7xl opacity-20"
        aria-hidden
      >
        🥇
      </div>

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ok)]">
            {isMe ? "Você venceu o mês!" : "Campeão do mês passado"}
          </p>
          <h2 className="display mt-2 text-2xl font-bold sm:text-3xl">
            {isMe ? "Parabéns!" : champion.full_name}
          </h2>
          <p className="muted mt-2 text-sm leading-relaxed">
            {isMe ? (
              <>
                Você liderou <strong className="text-[var(--text)]">{monthLabel}</strong>{" "}
                com{" "}
                <strong className="text-[var(--ok)]">
                  {champion.exam_count} simulado
                  {champion.exam_count !== 1 ? "s" : ""}
                </strong>{" "}
                e <strong className="text-[var(--ok)]">{champion.total_points} pontos</strong>.
              </>
            ) : (
              <>
                <strong className="text-[var(--text)]">{champion.full_name}</strong> liderou{" "}
                <strong className="text-[var(--text)]">{monthLabel}</strong> com{" "}
                <strong className="text-[var(--ok)]">
                  {champion.exam_count} simulado
                  {champion.exam_count !== 1 ? "s" : ""}
                </strong>
                .
              </>
            )}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <UserLevelBadge level={champion.level} size="sm" />
            {champion.any_apto && <Badge tone="success">Apto no mês</Badge>}
            <Badge>{champion.best_score}/30 melhor nota</Badge>
          </div>
        </div>

        <div className="shrink-0 rounded-2xl border border-[var(--line)] bg-[color-mix(in_srgb,var(--ink)_70%,transparent)] px-5 py-4 text-center sm:min-w-[9rem]">
          <CveEmblem size={40} variant="gold" className="mx-auto" />
          <p className="display mt-2 text-3xl font-bold text-[var(--ok)]">
            {champion.exam_count}
          </p>
          <p className="muted text-[10px] font-semibold uppercase tracking-wider">
            simulados
          </p>
        </div>
      </div>

      <p className="relative mt-4 border-t border-[var(--line)] pt-4 text-sm text-[var(--muted)]">
        <strong className="text-[var(--text)]">Novo mês começou.</strong> As patentes
        reiniciaram — quem lidera agora?
      </p>
    </Card>
  );
}
