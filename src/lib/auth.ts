import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { debugLog } from "@/lib/debug-log";
import type { Profile } from "@/lib/types";

export type AuthProfile = Pick<
  Profile,
  "id" | "full_name" | "role" | "active"
>;

export const getAuthUser = cache(async () => {
  const start = Date.now();
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;
  debugLog({
    location: "auth.ts:getAuthUser",
    message: "server getAuthUser",
    data: { ms: Date.now() - start, hasUser: Boolean(user) },
    hypothesisId: "H-B",
    runId: "post-fix",
  });
  return user;
});

export const getAuthProfile = cache(async (): Promise<AuthProfile | null> => {
  const start = Date.now();
  const user = await getAuthUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, role, active")
    .eq("id", user.id)
    .single();

  debugLog({
    location: "auth.ts:getAuthProfile",
    message: "server getAuthProfile",
    data: { ms: Date.now() - start, hasProfile: Boolean(data) },
    hypothesisId: "H-B",
    runId: "post-fix",
  });

  return data;
});

export async function requireAuthUser() {
  const user = await getAuthUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireActiveProfile() {
  const user = await requireAuthUser();
  const profile = await getAuthProfile();
  if (!profile?.active) redirect("/login");
  return { user, profile };
}
