#!/usr/bin/env node
/**
 * Valida as 30 questões do Simulado CETVE Online 02 no Supabase.
 * Uso: node scripts/validate-cetve-online-02.mjs
 * Requer NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { parseQuestionsText } from "./import-questions.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const EXPECTED = {
  1: "D", 2: "A", 3: "D", 4: "A", 5: "A", 6: "C", 7: "B", 8: "B", 9: "B", 10: "C",
  11: "D", 12: "C", 13: "A", 14: "D", 15: "D", 16: "A", 17: "B", 18: "C", 19: "C", 20: "B",
  21: "B", 22: "A", 23: "D", 24: "B", 25: "D", 26: "B", 27: "A", 28: "A", 29: "C", 30: "D",
};

function loadEnvLocal() {
  const envPath = path.join(ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const out = {};
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

function normalize(s) {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

async function main() {
  const env = { ...process.env, ...loadEnvLocal() };
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (ou ANON_KEY) em .env.local");
  }

  const mdPath = path.join(ROOT, "_docs/Simulado_CETVE_Online_02.md");
  const text = fs.readFileSync(mdPath, "utf8");
  const expectedQuestions = parseQuestionsText(text, "legislacao");

  if (expectedQuestions.length !== 30) {
    throw new Error(`Esperava 30 questões no MD, encontrou ${expectedQuestions.length}`);
  }

  const supabase = createClient(url, key);
  const { data: all, error } = await supabase
    .from("questions")
    .select("id, prompt, option_a, option_b, option_c, option_d, correct_option, theme, active");

  if (error) throw error;

  const results = [];
  let passed = 0;
  let failed = 0;

  for (const eq of expectedQuestions) {
    const num = eq.number;
    const want = EXPECTED[num] ?? eq.correct_option;
    const match = (all ?? []).find(
      (q) => normalize(q.prompt).startsWith(normalize(eq.prompt).slice(0, 50)),
    );

    const checks = [];
    if (!match) {
      checks.push("AUSENTE no banco");
      failed++;
    } else {
      if (match.correct_option !== want) {
        checks.push(`gabarito: esperado ${want}, banco ${match.correct_option}`);
      }
      if (!match.active) checks.push("inativa");
      for (const letter of ["a", "b", "c", "d"]) {
        const opt = match[`option_${letter}`];
        if (!opt?.trim()) checks.push(`option_${letter} vazia`);
      }
      const themes = ["legislacao", "direcao_defensiva", "primeiros_socorros", "relacionamento"];
      if (!themes.includes(match.theme)) checks.push(`tema inválido: ${match.theme}`);

      if (checks.length === 0) {
        passed++;
        checks.push("OK");
      } else {
        failed++;
      }
    }

    results.push({ num, want, id: match?.id ?? null, status: checks.join("; ") });
  }

  const { count: totalActive } = await supabase
    .from("questions")
    .select("*", { count: "exact", head: true })
    .eq("active", true);

  console.log("\n=== Validação Simulado CETVE Online 02 ===\n");
  for (const r of results) {
    const icon = r.status === "OK" ? "✓" : "✗";
    console.log(`${icon} Q${String(r.num).padStart(2)} (${r.want}) — ${r.status}`);
  }

  console.log(`\n--- Resumo ---`);
  console.log(`Questões validadas: ${passed}/30 OK, ${failed} com problema`);
  console.log(`Total ativas no banco: ${totalActive ?? "?"}`);

  if (failed > 0) {
    process.exit(1);
  }
  console.log("\n✓ Todas as 30 questões estão no banco com gabarito correto.\n");
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
