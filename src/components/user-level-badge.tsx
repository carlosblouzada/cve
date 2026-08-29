import { getLevelInfo } from "@/lib/levels";
import { cn } from "@/lib/utils";

export function UserLevelBadge({
  level,
  showLabel = true,
  size = "md",
  className,
}: {
  level: number;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const info = getLevelInfo(level);

  const sizeClasses = {
    sm: "gap-1 px-2 py-0.5 text-xs",
    md: "gap-1.5 px-2.5 py-1 text-xs",
    lg: "gap-2 px-3 py-1.5 text-sm",
  }[size];

  const medalSize = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-xl",
  }[size];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-[var(--signal-soft)] font-semibold text-[var(--signal)] ring-1 ring-[color-mix(in_srgb,var(--signal)_35%,transparent)]",
        sizeClasses,
        className,
      )}
      title={`${info.name} · ${info.examsRequired} simulado${info.examsRequired !== 1 ? "s" : ""} no mês`}
    >
      <span className={medalSize} aria-hidden>
        {info.medal}
      </span>
      {showLabel && <span>{info.name}</span>}
    </span>
  );
}
