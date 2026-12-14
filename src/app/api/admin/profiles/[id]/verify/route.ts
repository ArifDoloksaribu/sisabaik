import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { IdParam, VerifyReceiver } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #17 PATCH /api/admin/profiles/:id/verify (F1.5)
 * Body { verified: boolean } → RPC verify_receiver (cek is_admin di dalam fungsi).
 * 403 not_admin · 404 not_found (bukan profil penerima).
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);
  if (!IdParam.safeParse(id).success) return fail(404, "not_found", "Penerima tidak ditemukan.");

  const parsed = VerifyReceiver.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return fail(400, "validation_error", "Data verifikasi tidak valid.", parsed.error.flatten().fieldErrors);
  }

  const { error } = await supabase.rpc("verify_receiver", { p_profile_id: id, p_verified: parsed.data.verified });
  if (error) return mapDbError(error);

  // RPC tidak mengembalikan apa pun; baca ulang (kolom publik) untuk memastikan profil penerima ada.
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, is_verified")
    .eq("id", id)
    .eq("role", "receiver")
    .maybeSingle<{ id: string; is_verified: boolean }>();
  if (!profile) return fail(404, "not_found", "Penerima tidak ditemukan.");
  return ok(profile);
}
