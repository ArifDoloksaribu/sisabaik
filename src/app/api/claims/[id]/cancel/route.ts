import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { IdParam } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #13 POST /api/claims/:id/cancel (F4.4)
 * Penerima pemilik klaim aktif membatalkan → RPC cancel_claim. Listing kembali `available`
 * (view listings_live menampilkannya `expired` jika sudah lewat batas).
 * 401 not_authenticated · 404 claim_not_found · 409 claim_not_active.
 */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);
  if (!IdParam.safeParse(id).success) return fail(404, "claim_not_found", DB_ERRORS.claim_not_found.message);

  // RLS: penerima hanya melihat klaimnya sendiri → klaim orang lain = 404.
  const { data: claim } = await supabase
    .from("claims")
    .select("id, receiver_id")
    .eq("id", id)
    .maybeSingle<{ id: string; receiver_id: string }>();
  if (!claim || claim.receiver_id !== user.id) {
    return fail(404, "claim_not_found", DB_ERRORS.claim_not_found.message);
  }

  const { error } = await supabase.rpc("cancel_claim", { p_claim_id: id });
  if (error) return mapDbError(error);
  return ok({ claim_id: id, status: "cancelled" });
}
