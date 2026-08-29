#!/usr/bin/env node
/**
 * Importa questões CVE do simulado WP ProQuiz (Professor Carlos Eduardo / CETVE).
 *
 * O site exige login — as questões não vêm no HTML público. Você precisa:
 *
 * 1. Entrar em https://professorcarloseduardo.com.br com sua conta do curso CETVE
 * 2. Abrir o simulado: /simulado-condutor-de-veiculo-de-emergencia/
 * 3. Responder o quiz até o fim (ou abrir a revisão com gabarito)
 * 4. Salvar a página: Ctrl+S → "Página da Web, completa" (.html)
 * 5. Rodar:
 *      node scripts/import-cetve-from-html.mjs caminho/do/arquivo.html
 *      node scripts/import-cetve-from-html.mjs caminho/do/arquivo.html --import
 *
 * Variáveis para --import (lê .env.local na raiz do projeto):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const CATEGORY_TO_THEME = {
  legislação: "legislacao",
  legislacao: "legislacao",
  "direção defensiva": "direcao_defensiva",
  "direcao defensiva": "direcao_defensiva",
  "primeiros socorros": "primeiros_socorros",
  "produtos perigosos": "primeiros_socorros",
  "relacionamento interpessoal": "relacionamento",
  relacionamento: "relacionamento",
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

function stripHtml(html) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCategory(raw) {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function mapTheme(category) {
  const key = normalizeCategory(category);
  return CATEGORY_TO_THEME[key] ?? "legislacao";
}

function sqlEscape(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

/**
 * WP ProQuiz: cada questão fica em .wpProQuiz_listItem
 * Gabarito (após concluir): .wpProQuiz_answerCorrect ou .wpProQuiz_correct
 */
export function parseWpProQuizHtml(html) {
  const items = [];
  const itemRegex =
    /<li[^>]*class="[^"]*wpProQuiz_listItem[^"]*"[^>]*>([\s\S]*?)<\/li>\s*(?=<li[^>]*class="[^"]*wpProQuiz_listItem|<\/ol>|<\/ul>|$)/gi;

  let match;
  let currentCategory = "Legislação";

  const blocks = [];
  const listItemMatches = html.matchAll(
    /<li[^>]*class="[^"]*wpProQuiz_listItem[^"]*"[^>]*>([\s\S]*?)<\/li>/gi,
  );
  for (const m of listItemMatches) blocks.push(m[1]);

  if (!blocks.length) {
    throw new Error(
      "Nenhuma questão encontrada. Salve a página DEPOIS de abrir o simulado logado (com as questões visíveis).",
    );
  }

  for (const block of blocks) {
    const headerMatch = block.match(
      /wpProQuiz_header_content[^>]*>([\s\S]*?)<\//i,
    );
    if (headerMatch) {
      const cat = stripHtml(headerMatch[1]);
      if (cat) currentCategory = cat;
    }

    const textMatch = block.match(
      /wpProQuiz_question_text[^>]*>([\s\S]*?)<\/div>/i,
    );
    if (!textMatch) continue;

    const prompt = stripHtml(textMatch[1]);
    if (!prompt || prompt.length < 10) continue;

    const options = [];
    const optionRegex =
      /wpProQuiz_questionListItem[^>]*>([\s\S]*?)<\/li>/gi;
    let optMatch;
    while ((optMatch = optionRegex.exec(block)) !== null) {
      const chunk = optMatch[0];
      const text =
        stripHtml(
          (chunk.match(/wpProQuiz_questionListItemText[^>]*>([\s\S]*?)<\//i) ||
            [])[1] || chunk,
        ) || stripHtml(chunk);
      if (text) options.push({ text, chunk });
    }

    if (options.length < 4) continue;

    let correctIndex = -1;
    options.forEach((opt, i) => {
      if (
        /wpProQuiz_answerCorrect|wpProQuiz_correct|answerCorrect/i.test(
          opt.chunk,
        )
      ) {
        correctIndex = i;
      }
    });

    const letters = ["A", "B", "C", "D"];
    items.push({
      prompt,
      option_a: options[0].text,
      option_b: options[1].text,
      option_c: options[2].text,
      option_d: options[3].text,
      correct_option:
        correctIndex >= 0 ? letters[correctIndex] : null,
      theme: mapTheme(currentCategory),
      category: currentCategory,
    });
  }

  return items;
}

function toSql(questions) {
  const lines = questions.map(
    (q) =>
      `(${sqlEscape(q.prompt)}, ${sqlEscape(q.option_a)}, ${sqlEscape(q.option_b)}, ${sqlEscape(q.option_c)}, ${sqlEscape(q.option_d)}, ${sqlEscape(q.correct_option ?? "A")}, ${sqlEscape(q.theme)})`,
  );
  return `-- CETVE import (${questions.length} questões)\ninsert into public.questions (prompt, option_a, option_b, option_c, option_d, correct_option, theme) values\n${lines.join(",\n")};\n`;
}

async function importToSupabase(questions, env) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local para --import",
    );
  }

  const supabase = createClient(url, key);
  const { data: existing } = await supabase
    .from("questions")
    .select("prompt");

  const known = new Set(
    (existing ?? []).map((r) => r.prompt.toLowerCase().slice(0, 80)),
  );

  let inserted = 0;
  let skipped = 0;
  let noAnswer = 0;

  for (const q of questions) {
    const key80 = q.prompt.toLowerCase().slice(0, 80);
    if (known.has(key80)) {
      skipped++;
      continue;
    }
    if (!q.correct_option) {
      noAnswer++;
      console.warn(`⚠ Sem gabarito: ${q.prompt.slice(0, 60)}…`);
      continue;
    }
    const { error } = await supabase.from("questions").insert({
      prompt: q.prompt,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      correct_option: q.correct_option,
      theme: q.theme,
      active: true,
    });
    if (error) throw error;
    known.add(key80);
    inserted++;
  }

  return { inserted, skipped, noAnswer };
}

async function main() {
  const args = process.argv.slice(2);
  const htmlPath = args.find((a) => !a.startsWith("--"));
  const doImport = args.includes("--import");

  if (!htmlPath) {
    console.log(`
Uso: node scripts/import-cetve-from-html.mjs <arquivo.html> [--import]

Passos:
  1. Login no site do Professor Carlos Eduardo (curso CETVE)
  2. Abra o simulado CVE e conclua (para ver o gabarito na revisão)
  3. Salve a página completa (.html)
  4. Rode este script no arquivo salvo
`);
    process.exit(1);
  }

  const abs = path.resolve(htmlPath);
  const html = fs.readFileSync(abs, "utf8");
  const questions = parseWpProQuizHtml(html);

  console.log(`\n✓ ${questions.length} questões CVE encontradas\n`);
  for (const [i, q] of questions.entries()) {
    const gab = q.correct_option ?? "?";
    console.log(
      `${String(i + 1).padStart(2)}. [${q.theme}] (${gab}) ${q.prompt.slice(0, 70)}…`,
    );
  }

  const outSql = path.join(ROOT, "supabase", "seed_cetve_import.sql");
  fs.writeFileSync(outSql, toSql(questions));
  console.log(`\n→ SQL gerado: ${outSql}`);

  const missing = questions.filter((q) => !q.correct_option).length;
  if (missing) {
    console.log(
      `\n⚠ ${missing} questão(ões) sem gabarito. Conclua o quiz e salve a página de REVISÃO com respostas corretas marcadas.`,
    );
  }

  if (doImport) {
    const env = { ...process.env, ...loadEnvLocal() };
    const result = await importToSupabase(questions, env);
    console.log(
      `\nImportação: ${result.inserted} novas, ${result.skipped} duplicadas ignoradas, ${result.noAnswer} sem gabarito.`,
    );
  } else {
    console.log(
      "\nPara inserir no Supabase: node scripts/import-cetve-from-html.mjs <arquivo.html> --import",
    );
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
