export type UserRole = "student" | "admin";

export type QuestionTheme =
  | "legislacao"
  | "direcao_defensiva"
  | "primeiros_socorros"
  | "relacionamento";

export type Profile = {
  id: string;
  full_name: string;
  role: UserRole;
  active: boolean;
  created_at: string;
};

export type ExamQuestion = {
  id: string;
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  theme: QuestionTheme;
};

export type Question = ExamQuestion & {
  correct_option: "A" | "B" | "C" | "D";
  active: boolean;
  created_at: string;
};

export type AttemptMode = "exam" | "practice";

export type Attempt = {
  id: string;
  user_id: string;
  score: number;
  apto: boolean;
  points: number;
  duration_seconds: number | null;
  created_at: string;
  mode: AttemptMode;
  theme: QuestionTheme | null;
  question_count: number;
};

export type WeeklyLeaderboardRow = {
  user_id: string;
  full_name: string;
  week_start: string;
  best_score: number;
  avg_score: number;
  attempts_count: number;
  avg_duration_seconds: number;
  total_points: number;
  any_apto: boolean;
  level: number;
};

export type MonthlyMedalboardRow = {
  user_id: string;
  full_name: string;
  month_start: string;
  exam_count: number;
  total_points: number;
  best_score: number;
  avg_score: number;
  level: number;
  any_apto: boolean;
};

export type WeeklyChampionRow = {
  week_start: string;
  user_id: string | null;
  full_name: string;
  total_points: number;
  best_score: number;
  avg_score: number;
  attempts_count: number;
  avg_duration_seconds: number;
  any_apto: boolean;
  level: number;
  finalized_at: string;
};

export type MonthlyChampionRow = {
  month_start: string;
  user_id: string | null;
  full_name: string;
  exam_count: number;
  total_points: number;
  best_score: number;
  avg_score: number;
  level: number;
  any_apto: boolean;
  finalized_at: string;
};

export const THEME_LABELS: Record<QuestionTheme, string> = {
  legislacao: "Legislação e sinalização",
  direcao_defensiva: "Direção defensiva",
  primeiros_socorros: "Primeiros socorros / ambiente",
  relacionamento: "Relacionamento e ética",
};

export const PASS_SCORE = 21;
export const EXAM_SIZE = 30;
/** Distribuição fixa do simulado oficial (30 questões) */
export const EXAM_THEME_QUOTAS: Record<QuestionTheme, number> = {
  legislacao: 12,
  direcao_defensiva: 12,
  primeiros_socorros: 3,
  relacionamento: 3,
};
/** Prova teórica no DETRAN — Res. CONTRAN 1020/2025, art. 31 §2º (mín. 60 min) */
export const EXAM_TIME_MINUTES = 60;
export const EXAM_TIME_SECONDS = EXAM_TIME_MINUTES * 60;
export const PRACTICE_MIN = 10;
export const PRACTICE_MAX = 30;
export const PRACTICE_SIZES = [10, 15, 20, 25, 30] as const;

export const THEME_KEYS = Object.keys(THEME_LABELS) as QuestionTheme[];
