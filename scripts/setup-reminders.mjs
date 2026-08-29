#!/usr/bin/env node
/**
 * Configura lembretes automáticos (cron + Web Push + migration Supabase).
 *
 * Uso mínimo (só falta a service role do Supabase):
 *   SUPABASE_SERVICE_ROLE_KEY=sua_chave npm run setup:reminders
 *
 * Com e-mail Resend (opcional):
 *   SUPABASE_SERVICE_ROLE_KEY=... RESEND_API_KEY=re_... npm run setup:reminders
 */
import { execSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import webpush from "web-push";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const envLocalPath = path.join(root, ".env.local");
const migrationPath = path.join(
  root,
  "supabase/migrations/010_push_subscriptions.sql",
);

function log(msg) {
  console.log(msg);
}

function fail(msg) {
  console.error(`\n✗ ${msg}`);
  process.exit(1);
}

function readEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  for (const line of fs.readFileSync(filePath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const i = trimmed.indexOf("=");
    if (i === -1) continue;
    out[trimmed.slice(0, i)] = trimmed.slice(i + 1);
  }
  return out;
}

function upsertEnvFile(filePath, entries) {
  const existing = readEnvFile(filePath);
  const merged = { ...existing, ...entries };
  const lines = Object.entries(merged).map(([k, v]) => `${k}=${v}`);
  fs.writeFileSync(filePath, `${lines.join("\n")}\n`, "utf8");
}

function run(cmd, opts = {}) {
  log(`→ ${cmd}`);
  execSync(cmd, { stdio: "inherit", cwd: root, ...opts });
}

function hasCmd(name) {
  return spawnSync("which", [name], { stdio: "ignore" }).status === 0;
}

async function applyMigration(_serviceRoleKey, supabaseUrl) {
  if (hasCmd("supabase")) {
    const ref = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
    if (ref) {
      try {
        run(
          `supabase db execute --project-ref ${ref} --file "${migrationPath}"`,
        );
        log("✓ Migration 010 aplicada via Supabase CLI");
        return;
      } catch {
        log("⚠ Supabase CLI não aplicou a migration (login/link?).");
      }
    }
  }

  // Fallback: instrução única
  log("\n⚠ Aplique a migration manualmente (1× só):");
  log("  Supabase Dashboard → SQL → New query");
  log(`  Cole: ${migrationPath}`);
  log("  Run\n");
  log("  (Ou rode: supabase login && supabase db execute --project-ref SEU_REF --file supabase/migrations/010_push_subscriptions.sql)\n");
}

function setVercelEnv(name, value, environments = ["production", "preview"]) {
  if (!hasCmd("vercel") && !hasCmd("npx")) return false;
  const bin = hasCmd("vercel") ? "vercel" : "npx vercel";
  for (const env of environments) {
    try {
      execSync(`printf '%s' "${value.replace(/"/g, '\\"')}" | ${bin} env add ${name} ${env} --force`, {
        cwd: root,
        stdio: "inherit",
        shell: true,
      });
    } catch {
      log(`⚠ Falha ao definir ${name} na Vercel (${env}).`);
      return false;
    }
  }
  return true;
}

async function main() {
  log("\n=== CVE Simulados — setup de lembretes (cron) ===\n");

  const fileEnv = readEnvFile(envLocalPath);
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? fileEnv.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? fileEnv.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    fail(
      "NEXT_PUBLIC_SUPABASE_URL não encontrada. Configure .env.local antes de continuar.",
    );
  }

  if (!serviceRoleKey) {
    fail(
      [
        "Falta SUPABASE_SERVICE_ROLE_KEY.",
        "Supabase → Project Settings → API → service_role (secret).",
        "Rode de novo:",
        "  SUPABASE_SERVICE_ROLE_KEY=sua_chave npm run setup:reminders",
      ].join("\n"),
    );
  }

  const vapid = webpush.generateVAPIDKeys();
  const cronSecret = crypto.randomBytes(32).toString("hex");
  const resendApiKey = process.env.RESEND_API_KEY ?? fileEnv.RESEND_API_KEY ?? "";
  const resendFrom =
    process.env.RESEND_FROM ??
    fileEnv.RESEND_FROM ??
    "CVE Simulados <onboarding@resend.dev>";
  const vapidSubject =
    process.env.VAPID_SUBJECT ??
    fileEnv.VAPID_SUBJECT ??
    "mailto:lembretes@cve-simulados.vercel.app";

  const newEnv = {
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: vapid.publicKey,
    VAPID_PRIVATE_KEY: vapid.privateKey,
    VAPID_SUBJECT: vapidSubject,
    CRON_SECRET: cronSecret,
    SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
    NEXT_PUBLIC_SITE_URL:
      process.env.NEXT_PUBLIC_SITE_URL ??
      fileEnv.NEXT_PUBLIC_SITE_URL ??
      "https://cve-simulados.vercel.app",
  };

  if (resendApiKey) {
    newEnv.RESEND_API_KEY = resendApiKey;
    newEnv.RESEND_FROM = resendFrom;
  }

  upsertEnvFile(envLocalPath, newEnv);
  log("✓ .env.local atualizado (VAPID + CRON_SECRET + service role)");

  await applyMigration(serviceRoleKey, supabaseUrl);

  const vercelVars = [
    ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", vapid.publicKey],
    ["VAPID_PRIVATE_KEY", vapid.privateKey],
    ["VAPID_SUBJECT", vapidSubject],
    ["CRON_SECRET", cronSecret],
    ["SUPABASE_SERVICE_ROLE_KEY", serviceRoleKey],
    [
      "NEXT_PUBLIC_SITE_URL",
      newEnv.NEXT_PUBLIC_SITE_URL,
    ],
  ];

  if (resendApiKey) {
    vercelVars.push(["RESEND_API_KEY", resendApiKey], ["RESEND_FROM", resendFrom]);
  }

  log("\n--- Variáveis na Vercel (produção) ---");
  let vercelOk = true;
  for (const [name, value] of vercelVars) {
    if (!setVercelEnv(name, value)) vercelOk = false;
  }

  if (vercelOk) {
    log("✓ Variáveis enviadas à Vercel");
    try {
      run("npx vercel deploy --prod --yes");
      log("✓ Deploy de produção concluído");
    } catch {
      log("⚠ Deploy falhou. Rode manualmente: npx vercel deploy --prod");
    }
  } else {
    log("\n⚠ Configure na Vercel → Settings → Environment Variables:");
    for (const [name] of vercelVars) log(`  - ${name}`);
    log("\nDepois: npx vercel deploy --prod");
  }

  log("\n--- Cron (vercel.json) ---");
  log("  10h BRT — lembrete da manhã");
  log("  19h BRT — lembrete da noite");
  log(`  Teste: curl -H "Authorization: Bearer ${cronSecret}" \\`);
  log(`    ${newEnv.NEXT_PUBLIC_SITE_URL}/api/cron/study-reminders`);

  if (!resendApiKey) {
    log("\nℹ E-mail desativado (sem RESEND_API_KEY).");
    log("  Web Push + painel personalizado já funcionam.");
    log("  Para e-mail: RESEND_API_KEY=re_... npm run setup:reminders");
  }

  log("\n=== Pronto ===\n");
}

main().catch((err) => fail(err.message));
