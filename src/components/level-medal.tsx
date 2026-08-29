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
  const emblemSize = { sm: 18, md: 22, lg: 32 }[size];
  const emojiSize = { sm: "text-sm", md: "text-base", lg: "text-xl" }[size];

  if (levelInfo.emblem && !locked) {
    return (
      <CveEmblem
        variant={levelInfo.emblem}
        size={emblemSize}
        className={className}
      />
    );
  }

  if (levelInfo.emblem && locked) {
    return (
      <span
        className={cn(emojiSize, "opacity-40 grayscale", className)}
        aria-hidden
      >
        {levelInfo.medal}
      </span>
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
