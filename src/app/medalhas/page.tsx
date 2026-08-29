import { AppShell, Badge, Card, PageHeader } from "@/components/ui";
import { NavLinks } from "@/components/nav-links";
import { MedalLadder } from "@/components/medal-ladder";
import { MonthlyChampionBanner } from "@/components/monthly-champion-banner";
import { UserLevelBadge } from "@/components/user-level-badge";
import { requireActiveProfile } from "@/lib/auth";
import { getLevelInfo, levelFromMonthlyExams } from "@/lib/levels";
import { createClient } from "@/lib/supabase/server";
import type { MonthlyChampionRow, MonthlyMedalboardRow } from "@/lib/types";
import { cn, currentMonthStartISO, formatMonthLabel, getLastMonthChampion } from "@/lib/utils";

function MedalboardRow({
  row,
  position,
  isMe,
}: {
  row: MonthlyMedalboardRow;
  position: number;
  isMe: boolean;
}) {
  return (
    <li
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 px-5 py-3.5",
        isMe && "bg-[var(--signal-soft)]/40",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold",
            position <= 3
              ? "bg-[var(--signal-soft)] text-[var(--signal)]"
              : "bg-[var(--ink-elevated)] text-[var(--muted)]",
          )}
        >
          {position}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {row.full_name}
            {isMe && (
              <span className="ml-2 text-xs text-[var(--signal)]">(você)</span>
            )}
          </p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <UserLevelBadge level={row.level} size="sm" />
            {row.any_apto && <Badge tone="success">Apto</Badge>}
          </div>
        </div>
      </div>
      <dl className="flex shrink-0 gap-4 text-right text-sm">
        <div>
          <dt className="muted text-[10px] uppercase">Simulados</dt>
          <dd className="font-bold">{row.exam_count}</dd>
        </div>
        <div>
          <dt className="muted text-[10px] uppercase">Pontos</dt>
          <dd className="font-bold text-[var(--ok)]">{row.total_points}</dd>
        </div>
      </dl>
    </li>
  );
}

export default async function MedalhasPage() {
  const { user, profile } = await requireActiveProfile();
  const monthStart = currentMonthStartISO();
  const supabase = await createClient();

  const [{ data: monthRows }, { data: champions }] = await Promise.all([
    supabase.rpc("get_monthly_medalboard", { p_month: monthStart }),
    supabase.rpc("get_monthly_champions"),
  ]);

  const board = (monthRows as MonthlyMedalboardRow[]) ?? [];
  const pastChampions = ((champions as MonthlyChampionRow[]) ?? []).filter(
    (c) => c.month_start !== monthStart,
  );
  const lastMonthChampion = getLastMonthChampion(
    (champions as MonthlyChampionRow[]) ?? [],
  );
  const myIndex = board.findIndex((r) => r.user_id === user.id);
  const myRow = myIndex >= 0 ? board[myIndex] : null;
  const monthlyExams = myRow?.exam_count ?? 0;
  const currentLevel = levelFromMonthlyExams(monthlyExams);
  const levelInfo = getLevelInfo(currentLevel);
  const topTen = board.slice(0, 10);
  const myInTopTen = myIndex >= 0 && myIndex < 10;

  return (
    <AppShell nav={<NavLinks isAdmin={profile.role === "admin"} />}>
      <PageHeader
        eyebrow="Gamificação mensal"
        title="Medalhas do mês"
        description={`${formatMonthLabel(monthStart)} · ranking semanal é por pontos; patentes reiniciam dia 1º e premiam quem treina mais.`}
      />

      {lastMonthChampion && (
        <MonthlyChampionBanner
          champion={lastMonthChampion}
          userId={user.id}
          className="mb-5"
        />
      )}

      {myRow && (
        <Card className="rise-in-delay mb-5 border-[color-mix(in_srgb,var(--signal)_30%,var(--line))]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Sua posição no mês
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="display text-3xl font-bold text-[var(--signal)]">
                #{myIndex + 1}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-2xl" aria-hidden>
                    {levelInfo.medal}
                  </span>
                  <span className="font-semibold">{levelInfo.name}</span>
                  <UserLevelBadge level={currentLevel} showLabel={false} size="sm" />
                </div>
                <p className="muted mt-1 text-sm">
                  {monthlyExams} simulado{monthlyExams !== 1 ? "s" : ""} ·{" "}
                  {myRow.total_points} pontos no mês
                </p>
              </div>
            </div>
          </div>
        </Card>
      )}

      {board.length > 0 ? (
        <Card className="rise-in-delay mb-5 !p-0 overflow-hidden">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h2 className="display text-lg font-bold">Placar do mês</h2>
            <p className="muted mt-1 text-sm">
              Ordenado por simulados feitos; em empate, vence quem tem mais
              pontos.
            </p>
          </div>
          <ul className="divide-y divide-[var(--line)]">
            {topTen.map((row, i) => (
              <MedalboardRow
                key={row.user_id}
                row={row}
                position={i + 1}
                isMe={row.user_id === user.id}
              />
            ))}
          </ul>
          {myRow && !myInTopTen && (
            <>
              <div className="border-t border-dashed border-[var(--line)] px-5 py-2 text-center text-xs text-[var(--muted)]">
                ···
              </div>
              <ul>
                <MedalboardRow
                  row={myRow}
                  position={myIndex + 1}
                  isMe
                />
              </ul>
            </>
          )}
        </Card>
      ) : (
        <Card className="rise-in-delay mb-5">
          <p className="muted text-center text-sm">
            Ninguém fez simulado oficial neste mês ainda. Seja o primeiro!
          </p>
        </Card>
      )}

      <Card className="rise-in-delay">
        <h2 className="display mb-4 text-lg font-bold">Trilha de patentes</h2>
        <MedalLadder currentLevel={currentLevel} />
      </Card>

      {pastChampions.length > 0 && (
        <section className="rise-in-delay mt-10 space-y-4">
          <div>
            <h2 className="display text-lg font-bold">Hall da fama mensal</h2>
            <p className="muted mt-1 text-sm">
              Campeões de meses encerrados — quem mais treinou em cada mês.
            </p>
          </div>

          <ul className="space-y-3">
            {pastChampions.map((c) => {
              const isMe = c.user_id === user.id;
              return (
                <li key={c.month_start}>
                  <Card
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3",
                      isMe && "ring-1 ring-[var(--signal)]/55",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                        {formatMonthLabel(c.month_start)}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span aria-hidden>🥇</span>
                        <span className="font-semibold">{c.full_name}</span>
                        {isMe && (
                          <Badge tone="warn">Você</Badge>
                        )}
                        <UserLevelBadge level={c.level} size="sm" />
                        {c.any_apto && <Badge tone="success">Apto</Badge>}
                      </div>
                    </div>
                    <dl className="flex shrink-0 gap-4 text-right text-sm">
                      <div>
                        <dt className="muted text-[10px] uppercase">Simulados</dt>
                        <dd className="font-bold">{c.exam_count}</dd>
                      </div>
                      <div>
                        <dt className="muted text-[10px] uppercase">Pontos</dt>
                        <dd className="font-bold text-[var(--ok)]">
                          {c.total_points}
                        </dd>
                      </div>
                    </dl>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </AppShell>
  );
}
