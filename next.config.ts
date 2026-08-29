import type { NextConfig } from "next";
import path from "path";

const projectRoot = path.join(__dirname);

const nextConfig: NextConfig = {
  // Evita que lockfiles órfãos em pastas pai (ex.: ~/yarn.lock) quebrem a resolução de módulos
  outputFileTracingRoot: projectRoot,
  turbopack: {
    root: projectRoot,
  },
};

export default nextConfig;
