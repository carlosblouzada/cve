import { CveEmblem } from "@/components/cve-emblem";
import type { LevelDefinition } from "@/lib/levels";
import { cn } from "@/lib/utils";

export function LevelMedal({
  levelInfo,
  size = "md",
  className,
}: {
  levelInfo: LevelDefinition;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const emblemSize = { sm: 18, md: 22, lg: 32 }[size];
  const emojiSize = { sm: "text-sm", md: "text-base", lg: "text-xl" }[size];

  if (levelInfo.emblem) {
    return (
      <CveEmblem
        variant={levelInfo.emblem}
        size={emblemSize}
        className={className}
      />
    );
  }

  return (
    <span className={cn(emojiSize, className)} aria-hidden>
      {levelInfo.medal}
    </span>
  );
}
