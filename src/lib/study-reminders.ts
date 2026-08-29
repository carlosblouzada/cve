import type { RivalInfo } from "@/lib/competition";
import type { LevelDefinition } from "@/lib/levels";
import {
  EXAM_SIZE,
  EXAM_TIME_MINUTES,
  PASS_SCORE,
} from "@/lib/types";
import { formatWeekRange } from "@/lib/utils";

export type StudyReminderSeverity = "urgent" | "warn" | "info" | "success";

export type StudyReminderStat = {
  label: string;
  value: string;
  hint?: string;
  tone?: "signal" | "ok" | "bad" | "muted";
};

export type StudyReminderDigest = {
  severity: StudyReminderSeverity;
  headline: string;
  subheadline: string;
  stats: StudyReminderStat[];
  tips: string[];
  primaryCta: { href: string; label: string };
  secondaryCta?: { href: string; label: string };
  shouldNotifyExternally: boolean;
  pushTitle?: string;
  pushBody?: string;
};

export type StudyReminderContext = {
  firstName: string;
  weekStart: string;
  studyStreak: number;
  studiedToday: boolean;
  examsThisWeek: number;
  practiceThisWeek: number;
  monthlyExams: number;
  monthlyPoints: number;
  weeklyRank: number | null;
  weeklyPoints: number;
  weeklyBoardSize: number;
  monthlyRank: number | null;
  daysUntilWeekEnd: number;
  untilNextLevel: number;
  levelInfo: LevelDefinition;
  nextLevel: LevelDefinition | null;
  weeklyRival: RivalInfo | null;
  monthlyRival: RivalInfo | null;
  lastExam: {
    score: number;
    apto: boolean;
    createdAt: string;
  } | null;
};

function formatRelativeDays(isoDate: string): string {
  const then = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - then.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  return `há ${days} dias`;
}

export function buildStudyReminderDigest(
  ctx: StudyReminderContext,
): StudyReminderDigest {
  const stats: StudyReminderStat[] = [];
  const tips: string[] = [];
  let severity: StudyReminderSeverity = "info";
  let headline = `${ctx.firstName}, hora de treinar`;
  let subheadline =
    "Simulado oficial vale pontos no ranking semanal e na patente mensal.";

  const weekRange = formatWeekRange(ctx.weekStart);
  const streakAtRisk = ctx.studyStreak > 0 && !ctx.studiedToday;
  const noExamThisWeek = ctx.examsThisWeek === 0;
  const lastDayOfWeek = ctx.daysUntilWeekEnd === 0;

  stats.push({
    label: "Semana do ranking",
    value: weekRange,
    hint:
      ctx.daysUntilWeekEnd === 0
        ? "Último dia — fecha hoje (domingo)"
        : ctx.daysUntilWeekEnd === 1
          ? "Falta 1 dia (domingo)"
          : `Faltam ${ctx.daysUntilWeekEnd} dias até domingo`,
    tone: lastDayOfWeek && noExamThisWeek ? "bad" : "muted",
  });

  stats.push({
    label: "Sequência de estudo",
    value:
      ctx.studyStreak > 0
        ? `${ctx.studyStreak} dia${ctx.studyStreak !== 1 ? "s" : ""}`
        : "Nenhuma",
    hint: ctx.studiedToday
      ? "Você já estudou hoje — sequência protegida"
      : streakAtRisk
        ? "Estude hoje ou perde a sequência"
        : "Simulado ou treino conta",
    tone: ctx.studiedToday ? "ok" : streakAtRisk ? "bad" : "muted",
  });

  stats.push({
    label: "Simulados esta semana",
    value: String(ctx.examsThisWeek),
    hint:
      ctx.weeklyRank != null
        ? `#${ctx.weeklyRank} no ranking · ${ctx.weeklyPoints} pts`
        : ctx.examsThisWeek === 0
          ? "Ainda fora do ranking semanal"
          : `${ctx.weeklyPoints} pts acumulados`,
    tone:
      ctx.examsThisWeek === 0
        ? "bad"
        : ctx.weeklyRank === 1
          ? "ok"
          : "signal",
  });

  if (ctx.practiceThisWeek > 0) {
    stats.push({
      label: "Treinos por tema",
      value: String(ctx.practiceThisWeek),
      hint: "Contam na sequência, sem pontos no ranking",
      tone: "muted",
    });
  }

  stats.push({
    label: "Patente do mês",
    value: `${ctx.levelInfo.medal} ${ctx.levelInfo.name}`,
    hint: ctx.nextLevel
      ? `Próxima: ${ctx.nextLevel.medal} ${ctx.nextLevel.name} — faltam ${ctx.untilNextLevel} simulado${ctx.untilNextLevel !== 1 ? "s" : ""}`
      : "Patente máxima do mês",
    tone: ctx.untilNextLevel > 0 ? "signal" : "ok",
  });

  stats.push({
    label: "Simulados no mês",
    value: String(ctx.monthlyExams),
    hint:
      ctx.monthlyRank != null
        ? `#${ctx.monthlyRank} no ranking mensal · ${ctx.monthlyPoints} pts`
        : "Faça um simulado para entrar no ranking mensal",
    tone: ctx.monthlyExams > 0 ? "signal" : "muted",
  });

  if (ctx.lastExam) {
    stats.push({
      label: "Último simulado",
      value: `${ctx.lastExam.score}/${EXAM_SIZE}`,
      hint: `${ctx.lastExam.apto ? "Apto" : "Em treinamento"} · ${formatRelativeDays(ctx.lastExam.createdAt)} · meta ${PASS_SCORE}+ acertos`,
      tone: ctx.lastExam.apto ? "ok" : "bad",
    });
  } else {
    stats.push({
      label: "Último simulado",
      value: "Nenhum ainda",
      hint: `Prova real: ${EXAM_SIZE} questões · ${EXAM_TIME_MINUTES} min (DETRAN)`,
      tone: "muted",
    });
  }

  if (ctx.weeklyRival) {
    stats.push({
      label: ctx.weeklyRival.isChasing ? "Quem te persegue" : "Rival semanal",
      value: ctx.weeklyRival.name,
      hint: ctx.weeklyRival.gapLabel,
      tone: ctx.weeklyRival.isChasing ? "signal" : "muted",
    });
  }

  if (ctx.monthlyRival) {
    stats.push({
      label: ctx.monthlyRival.isChasing ? "2º no mensal" : "Rival mensal",
      value: ctx.monthlyRival.name,
      hint: ctx.monthlyRival.gapLabel,
      tone: "muted",
    });
  }

  if (streakAtRisk) {
    severity = ctx.studyStreak >= 3 ? "urgent" : "warn";
    headline =
      ctx.studyStreak >= 3
        ? `Não perca sua sequência de ${ctx.studyStreak} dias!`
        : "Sua sequência de estudo termina hoje";
    subheadline =
      "Faça um simulado ou treino por tema ainda hoje para manter a sequência.";
    tips.push("Treino rápido por tema (10 questões) também conta na sequência.");
  } else if (lastDayOfWeek && noExamThisWeek) {
    severity = "urgent";
    headline = "Último dia da semana — ranking fecha hoje";
    subheadline =
      "Você ainda não fez simulado oficial nesta semana. Os pontos zeram na segunda.";
  } else if (noExamThisWeek && ctx.daysUntilWeekEnd <= 2) {
    severity = "warn";
    headline = "Faltam poucos dias para fechar o ranking";
    subheadline = `Você ainda não fez simulado esta semana (${weekRange}).`;
  } else if (noExamThisWeek) {
    severity = "warn";
    headline = "Nenhum simulado oficial esta semana";
    subheadline =
      "Um simulado de 60 min já coloca você no ranking e soma pontos mensais.";
  } else if (ctx.lastExam && !ctx.lastExam.apto) {
    severity = "warn";
    headline = "Continue até bater a meta de apto";
    subheadline = `Seu último resultado foi ${ctx.lastExam.score}/${EXAM_SIZE}. A prova exige ${PASS_SCORE}+ acertos (70%).`;
    tips.push("Use o treino por tema para reforçar pontos fracos antes do próximo simulado.");
  } else if (ctx.studiedToday) {
    severity = "success";
    headline = "Bom trabalho hoje!";
    subheadline =
      ctx.examsThisWeek > 0
        ? "Você já estudou hoje. Se quiser, encaixe mais um simulado antes do domingo."
        : "Você treinou hoje. Que tal um simulado oficial para pontuar no ranking?";
  } else if (ctx.untilNextLevel > 0 && ctx.untilNextLevel <= 2) {
    severity = "info";
    headline = "Patente mensal quase no próximo nível";
    subheadline = ctx.nextLevel
      ? `Faltam ${ctx.untilNextLevel} simulado${ctx.untilNextLevel !== 1 ? "s" : ""} para ${ctx.nextLevel.name}.`
      : "Continue acumulando simulados no mês.";
  }

  if (ctx.weeklyRival && !ctx.weeklyRival.isChasing && ctx.weeklyRival.gap > 0) {
    tips.push(
      `${ctx.weeklyRival.name} está ${ctx.weeklyRival.gap} pts à sua frente — um bom simulado pode ultrapassar.`,
    );
  }

  if (ctx.weeklyRival?.isChasing && ctx.weeklyRival.gap <= 3) {
    tips.push(
      `${ctx.weeklyRival.name} está colado no ranking — mantenha o ritmo esta semana.`,
    );
  }

  tips.push(
    `Simulado oficial: ${EXAM_SIZE} questões · ${EXAM_TIME_MINUTES} min · apto com ${PASS_SCORE}+ acertos.`,
  );

  const shouldNotifyExternally =
    streakAtRisk ||
    (noExamThisWeek && ctx.daysUntilWeekEnd <= 2) ||
    (lastDayOfWeek && noExamThisWeek);

  const pushTitle = streakAtRisk
    ? `CVE: sequência de ${ctx.studyStreak} dias em risco`
    : lastDayOfWeek && noExamThisWeek
      ? "CVE: último dia do ranking semanal"
      : noExamThisWeek
        ? "CVE: simulado pendente esta semana"
        : "CVE Simulados";

  const pushBody = streakAtRisk
    ? `${ctx.firstName}, estude hoje (simulado ou treino) para não zerar a sequência.`
    : lastDayOfWeek && noExamThisWeek
      ? `${ctx.firstName}, o ranking fecha hoje. Faça seu simulado de 60 min.`
      : noExamThisWeek
        ? `${ctx.firstName}, você ainda não pontuou esta semana. ${ctx.daysUntilWeekEnd} dia(s) até domingo.`
        : subheadline;

  return {
    severity,
    headline,
    subheadline,
    stats,
    tips: tips.slice(0, 3),
    primaryCta: {
      href: "/simulado",
      label:
        noExamThisWeek || !ctx.lastExam
          ? "Iniciar simulado oficial"
          : "Novo simulado oficial",
    },
    secondaryCta:
      ctx.lastExam && !ctx.lastExam.apto
        ? { href: "/treino", label: "Treinar tema fraco" }
        : { href: "/ranking", label: "Ver ranking" },
    shouldNotifyExternally,
    pushTitle,
    pushBody,
  };
}
