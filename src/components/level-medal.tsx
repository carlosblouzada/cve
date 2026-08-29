import { CveEmblem } from "@/components/cve-emblem";
import type { LevelDefinition } from "@/lib/levels";
import { cn } from "@/lib/utils";

export function LevelMedal({
  levelInfo,
  size = "md",
  className,
  locked = false,
}: {
  levelInfo: LevelDefinition;
  size?: "sm" | "md" | "lg";
  className?: string;
  /** Patente ainda não alcançada no mês — exibe emblema/emoji esmaecido */
  locked?: boolean;
}) {
  const emblemSize = { sm: 20, md: 24, lg: 36 }[size];
  const emojiSize = { sm: "text-sm", md: "text-base", lg: "text-xl" }[size];

  if (levelInfo.emblem) {
    return (
      <CveEmblem
        variant={locked ? "muted" : levelInfo.emblem}
        size={emblemSize}
        className={className}
      />
    );
  }

  return (
    <span
      className={cn(emojiSize, locked && "opacity-40 grayscale", className)}
      aria-hidden
    >
      {levelInfo.medal}
    </span>
  );
}
