export function currentWeekStartISO(date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(date);
  const y = Number(parts.find((p) => p.type === "year")!.value);
  const m = Number(parts.find((p) => p.type === "month")!.value);
  const d = Number(parts.find((p) => p.type === "day")!.value);
  // Construct a UTC noon date for that calendar day, then find Monday
  const local = new Date(Date.UTC(y, m - 1, d, 12));
  const day = local.getUTCDay(); // 0 Sun .. 6 Sat
  const diff = day === 0 ? -6 : 1 - day;
  local.setUTCDate(local.getUTCDate() + diff);
  return local.toISOString().slice(0, 10);
}

/** Today in America/Sao_Paulo as YYYY-MM-DD */
export function todayStartISO(date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(date);
}

/** Midnight at the start of a calendar day in America/Sao_Paulo as UTC ISO. */
export function spDateToUTCStart(isoDate: string): string {
  return `${isoDate}T03:00:00.000Z`;
}

/** Day of week in America/Sao_Paulo: 0 = Sunday … 6 = Saturday. */
export function getDayOfWeekSP(date = new Date()): number {
  const label = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
  }).format(date);
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[label] ?? 0;
}

/** Days until Sunday (fim da semana do ranking, seg–dom). */
export function daysUntilWeekEndSP(date = new Date()): number {
  const day = getDayOfWeekSP(date);
  if (day === 0) return 0;
  return 7 - day;
}

/** Monday of the previous week in America/Sao_Paulo as YYYY-MM-DD */
export function previousWeekStartISO(date = new Date()): string {
  const [y, m, d] = currentWeekStartISO(date).split("-").map(Number);
  const prev = new Date(Date.UTC(y, m - 1, d, 12));
  prev.setUTCDate(prev.getUTCDate() - 7);
  return prev.toISOString().slice(0, 10);
}

export function getLastWeekChampion<T extends { week_start: string }>(
  champions: T[],
  date = new Date(),
): T | null {
  const prevWeek = previousWeekStartISO(date);
  return champions.find((c) => c.week_start === prevWeek) ?? null;
}

export function previousMonthStartISO(date = new Date()): string {
  const current = currentMonthStartISO(date);
  const [y, m] = current.split("-").map(Number);
  const prev = m === 1 ? new Date(Date.UTC(y - 1, 11, 1, 12)) : new Date(Date.UTC(y, m - 2, 1, 12));
  return prev.toISOString().slice(0, 10);
}

export function getLastMonthChampion<T extends { month_start: string }>(
  champions: T[],
  date = new Date(),
): T | null {
  const prevMonth = previousMonthStartISO(date);
  return champions.find((c) => c.month_start === prevMonth) ?? null;
}

/** First day of month in America/Sao_Paulo as YYYY-MM-DD */
export function currentMonthStartISO(date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  });
  const parts = fmt.formatToParts(date);
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  return `${y}-${m}-01`;
}

export function formatMonthLabel(monthStartISO: string): string {
  const [y, m] = monthStartISO.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1, 12));
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(d);
}

/** Monday–Sunday label for a week_start ISO date (pt-BR). */
export function formatWeekRange(weekStartISO: string): string {
  const [y, m, d] = weekStartISO.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, 12));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const fmt = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || Number.isNaN(seconds)) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

/** Countdown display for exam timer (e.g. 59:05 or 1:00:00). */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  }
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
