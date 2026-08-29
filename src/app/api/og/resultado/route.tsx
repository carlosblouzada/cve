import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CVE_EMBLEM_PATH } from "@/lib/brand";

export const runtime = "nodejs";

async function loadEmblemDataUrl() {
  const buffer = await readFile(
    join(process.cwd(), "public", CVE_EMBLEM_PATH.replace(/^\//, "")),
  );
  return `data:image/png;base64,${buffer.toString("base64")}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const score = searchParams.get("score") ?? "0";
  const total = searchParams.get("total") ?? "30";
  const apto = searchParams.get("apto") === "1";
  const name = searchParams.get("name")?.slice(0, 40) ?? "Aluno CVE";
  const emblem = await loadEmblemDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(145deg, #0f172a 0%, #1e293b 55%, #0c1222 100%)",
          color: "#f8fafc",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <img
            src={emblem}
            alt=""
            width={120}
            height={120}
            style={{ objectFit: "contain" }}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div
              style={{
                fontSize: 28,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: "#94a3b8",
              }}
            >
              CVE Simulados
            </div>
            <div style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.1 }}>
              {name}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
          <div style={{ fontSize: 120, fontWeight: 800, lineHeight: 1 }}>
            {score}
            <span style={{ fontSize: 48, color: "#64748b" }}>/{total}</span>
          </div>
          <div
            style={{
              marginBottom: 16,
              borderRadius: 999,
              padding: "12px 28px",
              fontSize: 28,
              fontWeight: 700,
              background: apto ? "#166534" : "#7f1d1d",
              color: "#fff",
            }}
          >
            {apto ? "Apto" : "Em treinamento"}
          </div>
        </div>

        <div style={{ fontSize: 24, color: "#94a3b8" }}>
          Condutor de Veículo de Emergência · Simulado oficial
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
