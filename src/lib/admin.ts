import type { SupabaseClient } from "@supabase/supabase-js";

export type ReceiverRow = { id: string; display_name: string; org_type: string | null; city: string | null; created_at: string };

/** Admin? (RPC is_admin, berbasis sesi). */
export async function isAdmin(supabase: SupabaseClient) {
  const { data } = await supabase.rpc("is_admin");
  return data === true;
}

/** #16 penerima menurut status verifikasi, terbaru dulu. Kolom publik saja (grant per kolom). */
export async function fetchReceivers(supabase: SupabaseClient, verified: boolean) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, org_type, city, created_at")
    .eq("role", "receiver")
    .eq("is_verified", verified)
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<ReceiverRow[]>();
  if (error) return { error };
  return { items: data ?? [] };
}
