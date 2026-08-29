import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export type AuthProfile = Pick<
  Profile,
  "id" | "full_name" | "role" | "active"
>;

export const getAuthUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getAuthProfile = cache(async (): Promise<AuthProfile | null> => {
  const user = await getAuthUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, role, active")
    .eq("id", user.id)
    .single();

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
