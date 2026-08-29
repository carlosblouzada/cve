import { THEME_KEYS, type QuestionTheme } from "@/lib/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function getThemeQuestionCounts(
  supabase: SupabaseClient,
): Promise<Partial<Record<QuestionTheme, number>>> {
  const entries = await Promise.all(
    THEME_KEYS.map(async (theme) => {
      const { count } = await supabase
        .from("questions")
        .select("*", { count: "exact", head: true })
        .eq("active", true)
        .eq("theme", theme);
      return [theme, count ?? 0] as const;
    }),
  );

  return Object.fromEntries(entries);
}
