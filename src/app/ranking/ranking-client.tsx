"use client";

import { useEffect, useState } from "react";
import { AppShell, Badge, Card, PageHeader } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { RivalCard } from "@/components/rival-card";
import { UserLevelBadge } from "@/components/user-level-badge";
import { WeeklyChampionBanner } from "@/components/weekly-champion-banner";
import { createClient } from "@/lib/supabase/client";
import type { RivalInfo } from "@/lib/competition";
import type { WeeklyChampionRow, WeeklyLeaderboardRow } from "@/lib/types";
import {
  cn,
  currentWeekStartISO,
  formatDuration,
  formatWeekRange,
  getLastWeekChampion,
} from "@/lib/utils";

function RankCard({
  row,
  position,
  isMe,
}: {
  row: WeeklyLeaderboardRow;
  position: number;
  isMe: boolean;
}) {
  return (
    <Card className={cn("p-4", isMe && "ring-1 ring-[var(--signal)]/55")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold",
              position <= 3
                ? "bg-[var(--signal-soft)] text-[var(--signal)]"
                : "bg-[var(--ink-elevated)] text-[var(--muted)]",
            )}
          >
            {position}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold leading-snug">{row.full_name}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <UserLevelBadge level={row.level} size="sm" />
              {row.any_apto && <Badge tone="success">Apto</Badge>}
              {isMe && <Badge tone="warn">Você</Badge>}
            </div>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="display text-xl font-bold text-[var(--ok)]">
            {row.total_points}
          </p>
          <p className="muted text-[10px] uppercase tracking-wider">pts</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-3 text-sm">
        <div>
          <dt className="muted text-[10px] uppercase tracking-wider">Melhor</dt>
          <dd className="mt-0.5 font-semibold">{row.best_score}/30</dd>
        </div>
        <div>
          <dt className="muted text-[10px] uppercase tracking-wider">Média</dt>
          <dd className="mt-0.5 font-semibold">{row.avg_score}</dd>
        </div>
        <div>
          <dt className="muted text-[10px] uppercase tracking-wider">Provas</dt>
          <dd className="mt-0.5 font-semibold">{row.attempts_count}</dd>
        </div>
        <div>
          <dt className="muted text-[10px] uppercase tracking-wider">
            Tempo médio
          </dt>
          <dd className="mt-0.5 font-semibold">
            {formatDuration(row.avg_duration_seconds)}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

function ChampionCard({
  row,
  isMe,
}: {
  row: WeeklyChampionRow;
  isMe: boolean;
}) {
  return (
    <Card className={cn("p-4", isMe && "ring-1 ring-[var(--signal)]/55")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            {formatWeekRange(row.week_start)}
          </p>
          <p className="mt-1 truncate font-semibold leading-snug">{row.full_name}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <UserLevelBadge level={row.level} size="sm" />
            {row.any_apto && <Badge tone="success">Apto</Badge>}
            {isMe && <Badge tone="warn">Você</Badge>}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg" aria-hidden>
            🏆
          </p>
          <p className="display text-xl font-bold text-[var(--ok)]">
            {row.total_points}
          </p>
          <p className="muted text-[10px] uppercase tracking-wider">pts</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-3 text-sm">
        <div>
          <dt className="muted text-[10px] uppercase tracking-wider">Melhor</dt>
          <dd className="mt-0.5 font-semibold">{row.best_score}/30</dd>
        </div>
        <div>
          <dt className="muted text-[10px] uppercase tracking-wider">Provas</dt>
          <dd className="mt-0.5 font-semibold">{row.attempts_count}</dd>
        </div>
      </dl>
    </Card>
  );
}

export function RankingClient({
  isAdmin,
  userId,
  initialRows,
  initialChampions,
  weeklyRival,
  monthlyRival,
}: {
  isAdmin: boolean;
  userId: string;
  initialRows: WeeklyLeaderboardRow[];
  initialChampions: WeeklyChampionRow[];
  weeklyRival: RivalInfo | null;
  monthlyRival: RivalInfo | null;
}) {
  const [rows, setRows] = useState(initialRows);
  const [champions, setChampions] = useState(initialChampions);
  const weekStart = currentWeekStartISO();
  const lastWeekChampion = getLastWeekChampion(champions);
  const pastChampions = lastWeekChampion
    ? champions.filter((c) => c.week_start !== lastWeekChampion.week_start)
    : champions;

  useEffect(() => {
    const supabase = createClient();

    async function loadLeaderboard() {
      const [{ data }, { data: pastChampions }] = await Promise.all([
        supabase.rpc("get_weekly_leaderboard", { p_week: weekStart }),
        supabase.rpc("get_weekly_champions"),
      ]);
      setRows((data as WeeklyLeaderboardRow[]) ?? []);
      setChampions((pastChampions as WeeklyChampionRow[]) ?? []);
    }

    const channel = supabase
      .channel("ranking-attempts")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "attempts" },
        () => {
          loadLeaderboard();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [weekStart]);

  return (
    <AppShell nav={<NavLinks isAdmin={isAdmin} />}>
      <PageHeader
        eyebrow="Gamificação"
        title="Ranking da semana"
        description={`Semana ${formatWeekRange(weekStart)} · pontos semanais · badge ao lado = patente do mês`}
      />

      {lastWeekChampion && (
        <WeeklyChampionBanner
          champion={lastWeekChampion}
          userId={userId}
          className="mb-6"
        />
      )}

      <RivalCard
        weeklyRival={weeklyRival}
        monthlyRival={monthlyRival}
        className="mb-6"
      />

      <div className="rise-in-delay mb-4">
        <h2 className="display text-lg font-bold">Ranking desta semana</h2>
        <p className="muted mt-1 text-sm">
          Só simulados oficiais contam. Atualiza em tempo real.
        </p>
      </div>

      {rows.length === 0 ? (
        <Card className="rise-in-delay">
          <p className="muted text-center text-sm">
            Ninguém treinou nesta semana ainda. Seja o primeiro!
          </p>
        </Card>
      ) : (
        <>
          <ul className="rise-in-delay space-y-3 md:hidden">
            {rows.map((r, i) => (
              <li key={r.user_id}>
                <RankCard
                  row={r}
                  position={i + 1}
                  isMe={r.user_id === userId}
                />
              </li>
            ))}
          </ul>

          <Card className="rise-in-delay hidden overflow-hidden !p-0 md:block">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--line)] text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">#</th>
                    <th className="px-4 py-3 font-semibold">Aluno</th>
                    <th className="px-4 py-3 font-semibold">Pontos</th>
                    <th className="px-4 py-3 font-semibold">Melhor</th>
                    <th className="px-4 py-3 font-semibold">Média</th>
                    <th className="px-4 py-3 font-semibold">Provas</th>
                    <th className="px-4 py-3 font-semibold">Tempo médio</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const isMe = r.user_id === userId;
                    return (
                      <tr
                        key={r.user_id}
                        className={cn(
                          "border-t border-[var(--line)]",
                          isMe && "bg-[var(--signal-soft)]",
                        )}
                      >
                        <td className="px-4 py-3 font-semibold">{i + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{r.full_name}</span>
                            <UserLevelBadge level={r.level} size="sm" />
                            {r.any_apto && <Badge tone="success">Apto</Badge>}
                            {isMe && <Badge tone="warn">Você</Badge>}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-bold text-[var(--ok)]">
                          {r.total_points}
                        </td>
                        <td className="px-4 py-3">{r.best_score}/30</td>
                        <td className="px-4 py-3">{r.avg_score}</td>
                        <td className="px-4 py-3">{r.attempts_count}</td>
                        <td className="px-4 py-3">
                          {formatDuration(r.avg_duration_seconds)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {pastChampions.length > 0 && (
        <section className="rise-in-delay mt-10 space-y-4">
          <div>
            <h2 className="display text-lg font-bold">Campeões das semanas anteriores</h2>
            <p className="muted mt-1 text-sm">
              Histórico de quem venceu cada semana encerrada.
            </p>
          </div>

          <ul className="space-y-3 md:hidden">
            {pastChampions.map((c) => (
              <li key={c.week_start}>
                <ChampionCard row={c} isMe={c.user_id === userId} />
              </li>
            ))}
          </ul>

          <Card className="hidden overflow-hidden !p-0 md:block">
            <div className="w-full overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--line)] text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Semana</th>
                    <th className="px-4 py-3 font-semibold">Campeão</th>
                    <th className="px-4 py-3 font-semibold">Pontos</th>
                    <th className="px-4 py-3 font-semibold">Melhor</th>
                    <th className="px-4 py-3 font-semibold">Provas</th>
                  </tr>
                </thead>
                <tbody>
                  {pastChampions.map((c) => {
                    const isMe = c.user_id === userId;
                    return (
                      <tr
                        key={c.week_start}
                        className={cn(
                          "border-t border-[var(--line)]",
                          isMe && "bg-[var(--signal-soft)]",
                        )}
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          {formatWeekRange(c.week_start)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span aria-hidden>🏆</span>
                            <span>{c.full_name}</span>
                            <UserLevelBadge level={c.level} size="sm" />
                            {c.any_apto && <Badge tone="success">Apto</Badge>}
                            {isMe && <Badge tone="warn">Você</Badge>}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-bold text-[var(--ok)]">
                          {c.total_points}
                        </td>
                        <td className="px-4 py-3">{c.best_score}/30</td>
                        <td className="px-4 py-3">{c.attempts_count}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </section>
      )}
    </AppShell>
  );
}
