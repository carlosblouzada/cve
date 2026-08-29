import Image from "next/image";
import { Badge, Card } from "@/components/ui";
import type { Cohort } from "@/lib/cohorts";

export function CohortCard({ cohort }: { cohort: Cohort }) {
  return (
    <Card className="overflow-hidden !p-0">
      {cohort.photoUrl ? (
        <div className="relative aspect-[3/4] w-full bg-[var(--ink-elevated)] sm:aspect-[4/3]">
          <Image
            src={cohort.photoUrl}
            alt={`Foto da ${cohort.name} ${cohort.year}`}
            fill
            className="object-cover object-center"
            sizes="(max-width: 640px) 100vw, 50vw"
            priority={cohort.order === 2}
          />
        </div>
      ) : (
        <div className="flex aspect-[3/4] w-full items-center justify-center bg-[var(--ink-elevated)] px-6 text-center sm:aspect-[4/3]">
          <div>
            <p className="display text-4xl font-bold text-[var(--signal)]/40">
              {cohort.year}
            </p>
            <p className="muted mt-2 text-sm">{cohort.note}</p>
          </div>
        </div>
      )}

      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="display text-xl font-bold">
            {cohort.name} · {cohort.year}
          </h2>
          <Badge tone="neutral">{cohort.suggestedCode}</Badge>
        </div>
        <p className="muted mt-2 text-sm leading-relaxed">{cohort.description}</p>
      </div>
    </Card>
  );
}
