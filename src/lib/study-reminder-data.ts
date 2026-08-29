import type { SupabaseClient } from "@supabase/supabase-js";
import { getMonthlyRival, getWeeklyRival } from "@/lib/competition";
import {
  examsUntilNextLevel,
  getLevelInfo,
  getNextLevelInfo,
  levelFromMonthlyExams,
} from "@/lib/levels";
import type { StudyReminderContext } from "@/lib/study-reminders";
import type {
  MonthlyMedalboardRow,
  WeeklyLeaderboardRow,
} from "@/lib/types";
import {
  currentMonthStartISO,
  currentWeekStartISO,
  daysUntilWeekEndSP,
  spDateToUTCStart,
  todayStartISO,
} from "@/lib/utils";

type WeekAttemptRow = { mode: "exam" | "practice" };

export function assembleStudyReminderContext(input: {
  fullName: string;
  weekStart: string;
  studyStreak: number;
  studiedToday: boolean;
  weekAttempts: WeekAttemptRow[];
  weekBoard: WeeklyLeaderboardRow[];
  monthBoard: MonthlyMedalboardRow[];
  userId: string;
  lastExam: StudyReminderContext["lastExam"];
}): StudyReminderContext {
  const myWeek = input.weekBoard.find((r) => r.user_id === input.userId);
  const myMonth = input.monthBoard.find((r) => r.user_id === input.userId);
  const monthlyExams = myMonth?.exam_count ?? 0;
  const level = levelFromMonthlyExams(monthlyExams);
  const examsThisWeek = input.weekAttempts.filter((a) => a.mode === "exam").length;
  const practiceThisWeek = input.weekAttempts.filter(
    (a) => a.mode === "practice",
  ).length;

  return {
    firstName: input.fullName.split(" ")[0] || input.fullName,
    weekStart: input.weekStart,
    studyStreak: input.studyStreak,
    studiedToday: input.studiedToday,
    examsThisWeek,
    practiceThisWeek,
    monthlyExams,
    monthlyPoints: myMonth?.total_points ?? 0,
    weeklyRank: myWeek
      ? input.weekBoard.findIndex((r) => r.user_id === input.userId) + 1
      : null,
    weeklyPoints: myWeek?.total_points ?? 0,
    weeklyBoardSize: input.weekBoard.length,
    monthlyRank: myMonth
      ? input.monthBoard.findIndex((r) => r.user_id === input.userId) + 1
      : null,
    daysUntilWeekEnd: daysUntilWeekEndSP(),
    untilNextLevel: examsUntilNextLevel(monthlyExams),
    levelInfo: getLevelInfo(level),
    nextLevel: getNextLevelInfo(level),
    weeklyRival: getWeeklyRival(input.weekBoard, input.userId),
    monthlyRival: getMonthlyRival(input.monthBoard, input.userId),
    lastExam: input.lastExam,
  };
}

export async function fetchStudyReminderContext(
  supabase: SupabaseClient,
  userId: string,
  fullName: string,
): Promise<StudyReminderContext> {
  const weekStart = currentWeekStartISO();
  const weekStartUtc = spDateToUTCStart(weekStart);
  const todayUtc = spDateToUTCStart(todayStartISO());

  const [
    { data: weekAttempts },
    { data: todayAttempts },
    { data: weekRows },
    { data: monthRows },
    { data: streak },
    { data: lastAttempts },
  ] = await Promise.all([
    supabase
      .from("attempts")
      .select("mode")
      .eq("user_id", userId)
      .gte("created_at", weekStartUtc),
    supabase
      .from("attempts")
      .select("id")
      .eq("user_id", userId)
      .gte("created_at", todayUtc)
      .limit(1),
    supabase.rpc("get_weekly_leaderboard", { p_week: weekStart }),
    supabase.rpc("get_monthly_medalboard", {
      p_month: currentMonthStartISO(),
    }),
    supabase.rpc("get_study_streak", { p_user_id: userId }),
    supabase
      .from("attempts")
      .select("score, apto, created_at")
      .eq("user_id", userId)
      .eq("mode", "exam")
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  const weekBoard = (weekRows as WeeklyLeaderboardRow[]) ?? [];
  const monthBoard = (monthRows as MonthlyMedalboardRow[]) ?? [];
  const weekList = weekAttempts ?? [];
  const lastRow = lastAttempts?.[0];

  return assembleStudyReminderContext({
    fullName,
    weekStart,
    studyStreak: (streak as number) ?? 0,
    studiedToday: (todayAttempts?.length ?? 0) > 0,
    weekAttempts: weekList as WeekAttemptRow[],
    weekBoard,
    monthBoard,
    userId,
    lastExam: lastRow
      ? {
          score: lastRow.score,
          apto: lastRow.apto,
          createdAt: lastRow.created_at,
        }
      : null,
  });
}
