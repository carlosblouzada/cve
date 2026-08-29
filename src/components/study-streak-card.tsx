import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";

export function StudyStreakCard({
  streak,
  className,
}: {
  streak: number;
  className?: string;
}) {
  const active = streak > 0;

  return (
    <Card className={cn(className)}>
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
        Sequência de estudo
      </p>
      <div className="mt-3 flex items-end gap-2">
        <p
          className={cn(
            "stat-value",
            active ? "text-[var(--signal)]" : "text-[var(--muted)]",
          )}
        >
          {streak}
        </p>
        <p className="muted pb-1 text-sm">
          dia{streak !== 1 ? "s" : ""}
        </p>
      </div>
      <p className="muted mt-2 text-sm">
        {active
          ? "Simulado ou treino conta. Não quebre a sequência!"
          : "Estude hoje para começar uma sequência."}
      </p>
    </Card>
  );
}
