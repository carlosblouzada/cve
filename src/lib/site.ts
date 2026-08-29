/** URL pública do site (usada em Open Graph e links absolutos). */
export function getSiteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

export const SITE_NAME = "CVE Simulados — Veículo de Emergência";

export const SITE_DESCRIPTION =
  "Simulados gamificados para o curso de Condutor de Veículo de Emergência. 30 questões, apto a partir de 21 acertos, ranking semanal.";

/** Imagem de capa para compartilhamento (WhatsApp, redes sociais). */
export const SITE_COVER_IMAGE = "/turmas/2026-turma-02.jpg";
