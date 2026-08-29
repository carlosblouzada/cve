export type Cohort = {
  id: string;
  name: string;
  year: number;
  order: number;
  /** Código sugerido para cadastro (Admin → Códigos) */
  suggestedCode: string;
  photoUrl?: string;
  description: string;
  /** Texto curto quando não há foto */
  note?: string;
};

export const COHORTS: Cohort[] = [
  {
    id: "2026-1",
    name: "1ª Turma",
    year: 2026,
    order: 1,
    suggestedCode: "CVE2026-1",
    description:
      "Primeira turma do curso Condutor de Veículo de Emergência em 2026.",
    note: "Foto de turma não disponível.",
  },
  {
    id: "2026-2",
    name: "2ª Turma",
    year: 2026,
    order: 2,
    suggestedCode: "CVE2026-2",
    photoUrl: "/turmas/2026-segunda-turma.jpg",
    description:
      "Segunda turma do curso em 2026 — formação prática com viaturas de emergência.",
  },
];

export function getCohortById(id: string) {
  return COHORTS.find((c) => c.id === id);
}
