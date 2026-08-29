import { requireActiveProfile } from "@/lib/auth";
import { debugLog } from "@/lib/debug-log";
import { createClient } from "@/lib/supabase/server";
import { getThemeQuestionCounts } from "@/lib/theme-counts";
import { TreinoClient } from "./treino-client";

export default async function TreinoPage() {
  const pageStart = Date.now();
  const { profile } = await requireActiveProfile();
  const supabase = await createClient();
  const countsStart = Date.now();
  const initialCounts = await getThemeQuestionCounts(supabase);
  debugLog({
    location: "treino/page.tsx:data",
    message: "treino page load",
    data: {
      authMs: countsStart - pageStart,
      countsMs: Date.now() - countsStart,
      totalMs: Date.now() - pageStart,
    },
    hypothesisId: "H-C",
    runId: "post-fix",
  });

  return (
    <TreinoClient
      isAdmin={profile.role === "admin"}
      initialCounts={initialCounts}
    />
  );
}
