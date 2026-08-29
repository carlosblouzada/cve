import { requireActiveProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getThemeQuestionCounts } from "@/lib/theme-counts";
import { TreinoClient } from "./treino-client";

export default async function TreinoPage() {
  const { profile } = await requireActiveProfile();
  const supabase = await createClient();
  const initialCounts = await getThemeQuestionCounts(supabase);

  return (
    <TreinoClient
      isAdmin={profile.role === "admin"}
      initialCounts={initialCounts}
    />
  );
}
