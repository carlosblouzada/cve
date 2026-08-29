import { createClient } from "@/lib/supabase/server";
import { requireActiveProfile } from "@/lib/auth";
import type { WeeklyLeaderboardRow } from "@/lib/types";
import { currentWeekStartISO } from "@/lib/utils";
import { RankingClient } from "./ranking-client";

export default async function RankingPage() {
  const { user, profile } = await requireActiveProfile();
  const supabase = await createClient();
  const weekStart = currentWeekStartISO();

  const { data } = await supabase.rpc("get_weekly_leaderboard", {
    p_week: weekStart,
  });

  return (
    <RankingClient
      isAdmin={profile.role === "admin"}
      userId={user.id}
      initialRows={(data as WeeklyLeaderboardRow[]) ?? []}
    />
  );
}
