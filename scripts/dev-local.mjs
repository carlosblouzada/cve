#!/usr/bin/env node
/**
 * Next.js 16 falha ao resolver módulos quando o projeto está em caminhos
 * com caracteres acentuados (ex.: "Área de trabalho"). Este script sincroniza
 * o código para /home/usuario/cve-run e inicia o servidor de lá.
 */
import { spawn, execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, "..");
const runRoot = "/home/usuario/cve-run";

const hasAccent = /[^\u0000-\u007f]/.test(srcRoot);

if (!hasAccent) {
  const child = spawn("next", ["dev", ...process.argv.slice(2)], {
    cwd: srcRoot,
    stdio: "inherit",
    shell: true,
    env: { ...process.env, TMPDIR: process.env.TMPDIR ?? "/home/usuario/.cache/tmp" },
  });
  child.on("exit", (code) => process.exit(code ?? 0));
} else {
  console.log("⚠ Caminho com acentos detectado — usando cópia em /home/usuario/cve-run\n");

  execSync(
    `rsync -a --delete --exclude node_modules --exclude .next "${srcRoot}/" "${runRoot}/"`,
    { stdio: "inherit" },
  );

  execSync("npm install --no-audit --no-fund", {
    cwd: runRoot,
    stdio: "inherit",
    env: { ...process.env, TMPDIR: process.env.TMPDIR ?? "/home/usuario/.cache/tmp" },
  });

  console.log("\n→ Servidor em http://localhost:3000\n");

  const child = spawn("npm", ["run", "dev:direct", ...process.argv.slice(2).map((a) => `--${a}`)], {
    cwd: runRoot,
    stdio: "inherit",
    shell: true,
    env: { ...process.env, TMPDIR: process.env.TMPDIR ?? "/home/usuario/.cache/tmp" },
  });
  child.on("exit", (code) => process.exit(code ?? 0));
}
