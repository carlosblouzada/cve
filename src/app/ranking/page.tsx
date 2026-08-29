import { createClient } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth";
import { getMonthlyRival, getWeeklyRival } from "@/lib/competition";
import type {
  MonthlyMedalboardRow,
  WeeklyChampionRow,
  WeeklyLeaderboardRow,
} from "@/lib/types";
import { currentMonthStartISO, currentWeekStartISO } from "@/lib/utils";
import { RankingClient } from "./ranking-client";

export default async function RankingPage() {
  const { user, profile } = await requireActiveProfile();
  const supabase = await createClient();
  const weekStart = currentWeekStartISO();
  const monthStart = currentMonthStartISO();

  const [{ data }, { data: champions }, { data: monthRows }] = await Promise.all([
    supabase.rpc("get_weekly_leaderboard", { p_week: weekStart }),
    supabase.rpc("get_weekly_champions"),
    supabase.rpc("get_monthly_medalboard", { p_month: monthStart }),
  ]);

  const weekBoard = (data as WeeklyLeaderboardRow[]) ?? [];
  const monthBoard = (monthRows as MonthlyMedalboardRow[]) ?? [];

  return (
    <RankingClient
      isAdmin={profile.role === "admin"}
      userId={user.id}
      initialRows={weekBoard}
      initialChampions={(champions as WeeklyChampionRow[]) ?? []}
      weeklyRival={getWeeklyRival(weekBoard, user.id)}
      monthlyRival={getMonthlyRival(monthBoard, user.id)}
    />
  );
}
