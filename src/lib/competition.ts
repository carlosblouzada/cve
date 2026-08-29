import type { MonthlyMedalboardRow, WeeklyLeaderboardRow } from "@/lib/types";

export type RivalInfo = {
  name: string;
  rank: number;
  gap: number;
  gapLabel: string;
  isChasing: boolean;
};

export function getWeeklyRival(
  board: WeeklyLeaderboardRow[],
  userId: string,
): RivalInfo | null {
  if (board.length === 0) return null;

  const myIndex = board.findIndex((r) => r.user_id === userId);

  if (myIndex === -1) {
    const leader = board[0];
    return {
      name: leader.full_name.split(" ")[0],
      rank: 1,
      gap: leader.total_points,
      gapLabel: `${leader.total_points} pts para alcançar o líder`,
      isChasing: false,
    };
  }

  if (myIndex === 0) {
    if (board.length < 2) return null;
    const chaser = board[1];
    const gap = board[0].total_points - chaser.total_points;
    return {
      name: chaser.full_name.split(" ")[0],
      rank: 2,
      gap,
      gapLabel:
        gap === 0
          ? "empatado com o 2º lugar"
          : `${gap} pts de vantagem sobre o 2º`,
      isChasing: true,
    };
  }

  const rival = board[myIndex - 1];
  const gap = rival.total_points - board[myIndex].total_points;
  return {
    name: rival.full_name.split(" ")[0],
    rank: myIndex,
    gap,
    gapLabel: gap === 0 ? "empatado — desempate por nota" : `${gap} pts para passar`,
    isChasing: false,
  };
}

export function getMonthlyRival(
  board: MonthlyMedalboardRow[],
  userId: string,
): RivalInfo | null {
  if (board.length === 0) return null;

  const myIndex = board.findIndex((r) => r.user_id === userId);

  if (myIndex === -1) {
    const leader = board[0];
    return {
      name: leader.full_name.split(" ")[0],
      rank: 1,
      gap: leader.exam_count,
      gapLabel: `${leader.exam_count} simulado${leader.exam_count !== 1 ? "s" : ""} do líder`,
      isChasing: false,
    };
  }

  if (myIndex === 0) {
    if (board.length < 2) return null;
    const chaser = board[1];
    const gap = board[0].exam_count - chaser.exam_count;
    return {
      name: chaser.full_name.split(" ")[0],
      rank: 2,
      gap,
      gapLabel:
        gap === 0
          ? "empatado em simulados com o 2º"
          : `${gap} simulado${gap !== 1 ? "s" : ""} à frente do 2º`,
      isChasing: true,
    };
  }

  const rival = board[myIndex - 1];
  const gap = rival.exam_count - board[myIndex].exam_count;
  return {
    name: rival.full_name.split(" ")[0],
    rank: myIndex,
    gap,
    gapLabel:
      gap === 0
        ? "empatado — desempate por pontos"
        : `${gap} simulado${gap !== 1 ? "s" : ""} para passar`,
    isChasing: false,
  };
}
