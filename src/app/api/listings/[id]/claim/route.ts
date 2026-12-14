import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { IdParam } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #8 POST /api/listings/:id/claim (F3.5, F6.4)
 * RPC claim_listing atomik: kunci baris listing (available & belum lewat batas), maks 3 klaim aktif.
 * 409 listing_unavailable · 422 too_many_active_claims · 403 not_receiver.
 */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);
  if (!IdParam.safeParse(id).success) return fail(404, "not_found", "Listing tidak ditemukan.");

  const { data, error } = await supabase
    .rpc("claim_listing", { p_listing_id: id })
    .single<{ claim_id: string; pickup_code: string }>();
  if (error) return mapDbError(error);
  return ok({ ...data, listing_id: id }, 201);
}
