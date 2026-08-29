"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui";
import { EXAM_TIME_SECONDS } from "@/lib/types";
import { cn, formatCountdown } from "@/lib/utils";

export function ExamCountdown({
  startedAt,
  onExpire,
}: {
  startedAt: number;
  onExpire?: () => void;
}) {
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const [remaining, setRemaining] = useState(() =>
    Math.max(
      0,
      Math.ceil((startedAt + EXAM_TIME_SECONDS * 1000 - Date.now()) / 1000),
    ),
  );

  useEffect(() => {
    expiredRef.current = false;
    const tick = () => {
      const next = Math.max(
        0,
        Math.ceil((startedAt + EXAM_TIME_SECONDS * 1000 - Date.now()) / 1000),
      );
      setRemaining(next);
      if (next === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpireRef.current?.();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const tone =
    remaining === 0 ? "danger" : remaining <= 300 ? "warn" : "neutral";

  return (
    <Badge tone={tone}>
      <span
        className={cn(
          "tabular-nums",
          remaining > 0 && remaining <= 60 && "animate-pulse",
        )}
        aria-live="polite"
        aria-label={`Tempo restante: ${formatCountdown(remaining)}`}
      >
        {remaining === 0 ? "Tempo esgotado" : formatCountdown(remaining)}
      </span>
    </Badge>
  );
}
