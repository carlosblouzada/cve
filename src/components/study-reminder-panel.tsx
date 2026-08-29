import Link from "next/link";
import type { StudyReminderDigest } from "@/lib/study-reminders";
import { Button, Card } from "@/components/ui";
import { cn } from "@/lib/utils";
import { PushNotificationsCard } from "@/components/push-notifications-card";

const severityStyles = {
  urgent:
    "border-[color-mix(in_srgb,var(--bad)_45%,var(--line))] bg-[color-mix(in_srgb,var(--bad-soft)_70%,var(--ink))]",
  warn: "border-[color-mix(in_srgb,var(--signal)_40%,var(--line))] bg-[color-mix(in_srgb,var(--signal-soft)_55%,var(--ink))]",
  info: "border-[var(--line)]",
  success:
    "border-[color-mix(in_srgb,var(--ok)_35%,var(--line))] bg-[color-mix(in_srgb,var(--ok-soft)_50%,var(--ink))]",
} as const;

const statToneStyles = {
  signal: "text-[var(--signal)]",
  ok: "text-[var(--ok)]",
  bad: "text-[var(--bad)]",
  muted: "text-[var(--muted)]",
} as const;

export function StudyReminderPanel({
  digest,
  showPushOptIn,
  compact = false,
}: {
  digest: StudyReminderDigest;
  showPushOptIn: boolean;
  compact?: boolean;
}) {
  return (
    <Card
      className={cn(
        "rise-in mb-5 overflow-hidden border",
        severityStyles[digest.severity],
      )}
      aria-labelledby="study-reminder-headline"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <p className="eyebrow">Seu plano de estudo</p>
          <h2
            id="study-reminder-headline"
            className="display mt-1 text-2xl font-bold sm:text-3xl"
          >
            {digest.headline}
          </h2>
          <p className="muted mt-2 max-w-2xl text-sm leading-relaxed sm:text-base">
            {digest.subheadline}
          </p>

          {!compact && (
            <>
              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                {digest.stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-[var(--line)] bg-[var(--ink-elevated)]/80 px-3.5 py-3"
                  >
                    <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      {stat.label}
                    </dt>
                    <dd
                      className={cn(
                        "mt-1 text-base font-semibold",
                        stat.tone
                          ? statToneStyles[stat.tone]
                          : "text-[var(--text)]",
                      )}
                    >
                      {stat.value}
                    </dd>
                    {stat.hint && (
                      <dd className="muted mt-1 text-xs leading-relaxed">
                        {stat.hint}
                      </dd>
                    )}
                  </div>
                ))}
              </dl>

              {digest.tips.length > 0 && (
                <ul className="muted mt-4 space-y-1.5 text-sm leading-relaxed">
                  {digest.tips.map((tip) => (
                    <li key={tip} className="flex gap-2">
                      <span className="text-[var(--signal)]" aria-hidden>
                        →
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <div className="flex w-full shrink-0 flex-col gap-3 lg:w-56">
          <Link href={digest.primaryCta.href}>
            <Button className="w-full">{digest.primaryCta.label}</Button>
          </Link>
          {digest.secondaryCta && (
            <Link href={digest.secondaryCta.href}>
              <Button variant="secondary" className="w-full">
                {digest.secondaryCta.label}
              </Button>
            </Link>
          )}
          {showPushOptIn && (
            <PushNotificationsCard digest={digest} className="mt-1" />
          )}
        </div>
      </div>
    </Card>
  );
}
