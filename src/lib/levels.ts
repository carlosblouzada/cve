export type LevelDefinition = {
  level: number;
  name: string;
  medal: string;
  /** Emblema oficial CVE em níveis altos (7+). */
  emblem?: "muted" | "gold";
  description: string;
  examsRequired: number;
};

/** Patentas mensais — progressão CNH; reinicia todo dia 1º. */
export const LEVELS: LevelDefinition[] = [
  {
    level: 1,
    name: "No Pátio",
    medal: "🅿️",
    examsRequired: 0,
    description: "Ponto de partida do mês — hora de sair do zero.",
  },
  {
    level: 2,
    name: "Pegando a Chave",
    medal: "🔑",
    examsRequired: 1,
    description: "Primeiro simulado do mês. A jornada começou.",
  },
  {
    level: 3,
    name: "Primeira Volta",
    medal: "🔄",
    examsRequired: 2,
    description: "Dois simulados. Saindo do automático.",
  },
  {
    level: 4,
    name: "Na Pista",
    medal: "🛣️",
    examsRequired: 3,
    description: "Três simulados. Pegando ritmo na prova.",
  },
  {
    level: 5,
    name: "Boa Conduta",
    medal: "🚦",
    examsRequired: 4,
    description: "Quatro simulados. Regras na cabeça.",
  },
  {
    level: 6,
    name: "Quase Apto",
    medal: "📋",
    examsRequired: 5,
    description: "Cinco simulados. A prova tá chegando.",
  },
  {
    level: 7,
    name: "Na Reta Final",
    medal: "🏁",
    emblem: "muted",
    examsRequired: 6,
    description: "Seis simulados. Foco total até o fim do mês.",
  },
  {
    level: 8,
    name: "Apto em Forma",
    medal: "✅",
    emblem: "muted",
    examsRequired: 7,
    description: "Sete simulados. Nota e consistência alinhadas.",
  },
  {
    level: 9,
    name: "Piloto da Turma",
    medal: "🪪",
    emblem: "muted",
    examsRequired: 8,
    description: "Oito simulados. Referência pra galera.",
  },
  {
    level: 10,
    name: "Lenda CVE",
    medal: "🥇",
    emblem: "gold",
    examsRequired: 9,
    description: "Nove ou mais simulados no mês. Patente máxima — emblema CVE.",
  },
];

const MAX_DEFINED_LEVEL = LEVELS[LEVELS.length - 1].level;

export function levelFromMonthlyExams(monthlyExamCount: number): number {
  return Math.min(MAX_DEFINED_LEVEL, Math.max(1, monthlyExamCount + 1));
}

export function getLevelInfo(level: number): LevelDefinition {
  const capped = Math.min(Math.max(1, level), MAX_DEFINED_LEVEL);
  return LEVELS[capped - 1];
}

export function getNextLevelInfo(level: number): LevelDefinition | null {
  if (level >= MAX_DEFINED_LEVEL) return null;
  return LEVELS[level];
}

export function examsUntilNextLevel(monthlyExamCount: number): number {
  const current = levelFromMonthlyExams(monthlyExamCount);
  if (current >= MAX_DEFINED_LEVEL) return 0;
  const next = LEVELS[current];
  return Math.max(0, next.examsRequired - monthlyExamCount);
}

/** @deprecated use levelFromMonthlyExams */
export function levelFromCompletions(examCompletions: number): number {
  return levelFromMonthlyExams(examCompletions);
}
