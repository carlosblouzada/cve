"use server";

import { revalidatePath } from "next/cache";
import { getAuthProfile, getAuthUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const user = await getAuthUser();
  if (!user) return { error: "Faça login para continuar." as const };
  const profile = await getAuthProfile();
  if (!profile?.active || profile.role !== "admin") {
    return { error: "Sem permissão de administrador." as const };
  }
  return { user } as const;
}

export async function listClassCodes() {
  const gate = await requireAdmin();
  if ("error" in gate) return gate;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("class_codes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return { error: error.message };
  return { data: data ?? [] };
}

export async function createClassCode(code: string) {
  const gate = await requireAdmin();
  if ("error" in gate) return gate;

  const trimmed = code.trim().toUpperCase();
  if (!trimmed) return { error: "Informe um código." };

  const supabase = await createClient();
  const { error } = await supabase.from("class_codes").insert({
    code: trimmed,
    created_by: gate.user.id,
    active: true,
  });

  if (error) return { error: error.message };

  revalidatePath("/admin/codigos");
  return { ok: true as const };
}

export async function toggleClassCode(id: string, active: boolean) {
  const gate = await requireAdmin();
  if ("error" in gate) return gate;

  const supabase = await createClient();
  const { error } = await supabase
    .from("class_codes")
    .update({ active: !active })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/admin/codigos");
  return { ok: true as const };
}
