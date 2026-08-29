#!/usr/bin/env node
/**
 * Importa questões CVE a partir de PDF ou texto (.md / .txt).
 *
 * Uso:
 *   npm run import:questions -- arquivo.pdf
 *   npm run import:questions -- arquivo.pdf --import
 *   npm run import:questions -- simulado.md --theme legislacao
 *
 * Formato esperado no PDF/texto (padrão CETVE / DETRAN):
 *
 *   1) Enunciado da questão aqui...
 *   A ( ) Alternativa A
 *   B ( ) Alternativa B
 *   C ( ) Alternativa C
 *   D ( ) Alternativa D
 *
 *   Gabarito (opcional, no final):
 *   | 1 | C |
 *   ou: 1 - C
 *
 * Para --import: NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const VALID_THEMES = [
  "legislacao",
  "direcao_defensiva",
  "primeiros_socorros",
  "relacionamento",
];

const THEME_FROM_TEXT = [
  [/legisla[cç][aã]o|sinaliza[cç][aã]o/i, "legislacao"],
  [/dire[cç][aã]o defensiva/i, "direcao_defensiva"],
  [/primeiros socorros|meio ambiente|acidentes|produtos perigosos/i, "primeiros_socorros"],
  [/relacionamento|[eé]tica|atendimento/i, "relacionamento"],
];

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

function sqlEscape(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function normalizeText(raw) {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/\*\*/g, "")
    .replace(/_{2,}/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanLine(line) {
  return line.replace(/\s+/g, " ").trim();
}

function parseGabarito(text) {
  const answers = new Map();
  const section = text.split(/##?\s*Gabarito/i)[1] ?? text;
  const tail = section.slice(-8000);

  for (const m of tail.matchAll(/\|\s*(\d+)\s*\|\s*([A-Da-d])\s*\|/g)) {
    answers.set(Number(m[1]), m[2].toUpperCase());
  }

  if (answers.size === 0) {
    for (const m of tail.matchAll(/(?:^|\n)\s*(\d+)\s*[-–—.:)\]]+\s*([A-Da-d])\b/gim)) {
      answers.set(Number(m[1]), m[2].toUpperCase());
    }
  }

  return answers;
}

function parseThemeRanges(text) {
  const ranges = [];
  const section = text.match(/temas?\s+cobertos[\s\S]*$/i)?.[0] ?? "";

  for (const line of section.split("\n")) {
    const rangeMatch = line.match(
      /(?:quest[oõ]es|q\.?)\s*(\d+)\s*[–—-]\s*(\d+)/i,
    );
    if (!rangeMatch) continue;
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    for (const [pattern, theme] of THEME_FROM_TEXT) {
      if (pattern.test(line)) {
        ranges.push({ start, end, theme });
        break;
      }
    }
  }

  return ranges.sort((a, b) => a.start - b.start);
}

function themeForNumber(num, ranges, fallback) {
  for (const r of ranges) {
    if (num >= r.start && num <= r.end) return r.theme;
  }
  return fallback;
}

function parseOptions(block) {
  const options = {};
  const lines = block.split("\n");
  let current = null;
  let buf = [];

  function flush() {
    if (!current) return;
    options[current] = cleanLine(buf.join(" "));
    current = null;
    buf = [];
  }

  for (const line of lines) {
    const m = line.match(/^([A-Da-d])\s*(?:\(\s*\)|[\)\.\-:])\s*(.*)$/);
    if (m) {
      flush();
      current = m[1].toUpperCase();
      buf = [m[2]];
      continue;
    }
    if (current && line.trim()) {
      buf.push(line.trim());
    }
  }
  flush();

  const letters = ["A", "B", "C", "D"];
  const missing = letters.filter((l) => !options[l]?.trim());
  if (missing.length) return null;

  return {
    option_a: options.A,
    option_b: options.B,
    option_c: options.C,
    option_d: options.D,
  };
}

export function parseQuestionsText(text, defaultTheme = "legislacao") {
  const normalized = normalizeText(text);
  const gabarito = parseGabarito(normalized);
  const themeRanges = parseThemeRanges(normalized);

  const body = normalized.split(/##?\s*Gabarito/i)[0];
  const questions = [];

  const blocks = body.split(
    /(?=(?:^|\n)\*{0,2}\d+\)?\*{0,2}[\.\)]\s)/m,
  );

  for (const block of blocks) {
    const head = block.match(
      /^\*{0,2}(\d+)\)?\*{0,2}[\.\)]\s*([\s\S]*)$/m,
    );
    if (!head) continue;

    const num = Number(head[1]);
    const rest = head[2].trim();
    if (!rest) continue;

    const optStart = rest.search(
      /\n[A-Da-d]\s*(?:\(\s*\)|[\)\.\-:])\s/m,
    );
    if (optStart < 0) continue;

    const prompt = cleanLine(rest.slice(0, optStart));
    const optBlock = rest.slice(optStart);
    const opts = parseOptions(optBlock);
    if (!opts || prompt.length < 10) continue;

    questions.push({
      number: num,
      prompt,
      ...opts,
      correct_option: gabarito.get(num) ?? null,
      theme: themeForNumber(num, themeRanges, defaultTheme),
    });
  }

  return questions;
}

async function readInput(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const buf = fs.readFileSync(filePath);

  if (ext === ".pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buf });
    const result = await parser.getText();
    await parser.destroy();
    return result.text;
  }

  return buf.toString("utf8");
}

function toSql(questions) {
  const valid = questions.filter((q) => q.correct_option);
  const lines = valid.map(
    (q) =>
      `(${sqlEscape(q.prompt)}, ${sqlEscape(q.option_a)}, ${sqlEscape(q.option_b)}, ${sqlEscape(q.option_c)}, ${sqlEscape(q.option_d)}, ${sqlEscape(q.correct_option)}, ${sqlEscape(q.theme)})`,
  );
  return `-- Import (${valid.length} questões)\ninsert into public.questions (prompt, option_a, option_b, option_c, option_d, correct_option, theme) values\n${lines.join(",\n")};\n`;
}

async function importToSupabase(questions, env) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local",
    );
  }

  const supabase = createClient(url, key);
  const { data: existing } = await supabase.from("questions").select("prompt");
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
  const filePath = args.find((a) => !a.startsWith("--"));
  const doImport = args.includes("--import");
  const themeIdx = args.indexOf("--theme");
  const defaultTheme =
    themeIdx >= 0 && args[themeIdx + 1] ? args[themeIdx + 1] : "legislacao";

  if (!filePath) {
    console.log(`
Uso: npm run import:questions -- <arquivo.pdf|.md|.txt> [--import] [--theme legislacao]

Exemplo:
  npm run import:questions -- _docs/simulado.pdf
  npm run import:questions -- _docs/simulado.pdf --import
`);
    process.exit(1);
  }

  if (!VALID_THEMES.includes(defaultTheme)) {
    throw new Error(`Tema inválido. Use: ${VALID_THEMES.join(", ")}`);
  }

  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) throw new Error(`Arquivo não encontrado: ${abs}`);

  const text = await readInput(abs);
  const questions = parseQuestionsText(text, defaultTheme);

  if (!questions.length) {
    throw new Error(
      "Nenhuma questão encontrada. Verifique se o PDF tem formato: 1) enunciado + A/B/C/D com gabarito no final.",
    );
  }

  console.log(`\n✓ ${questions.length} questões encontradas\n`);
  for (const q of questions) {
    const gab = q.correct_option ?? "?";
    console.log(
      `${String(q.number).padStart(2)}. [${q.theme}] (${gab}) ${q.prompt.slice(0, 65)}…`,
    );
  }

  const base = path.basename(abs, path.extname(abs));
  const outSql = path.join(ROOT, "supabase", `seed_${base}.sql`);
  fs.writeFileSync(outSql, toSql(questions));
  console.log(`\n→ SQL: ${outSql}`);

  const missing = questions.filter((q) => !q.correct_option).length;
  if (missing) {
    console.log(
      `\n⚠ ${missing} sem gabarito — inclua seção "Gabarito" no PDF (ex.: | 1 | C |).`,
    );
  }

  if (doImport) {
    const env = { ...process.env, ...loadEnvLocal() };
    const result = await importToSupabase(questions, env);
    console.log(
      `\nImportação: ${result.inserted} novas, ${result.skipped} duplicadas, ${result.noAnswer} sem gabarito.`,
    );
  } else {
    console.log("\nPara inserir no banco: adicione --import ao comando.");
  }
}

const isMain = process.argv[1]?.endsWith("import-questions.mjs");
if (isMain) {
  main().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
