import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { IdParam } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #10 GET /api/claims/:id/code (F3.6)
 * Satu-satunya jalan membaca pickup_code: RPC my_pickup_code hanya mengembalikan kode
 * untuk penerima pemilik klaim aktif. Selain itu 404.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);
  const notFound = () => fail(404, "claim_not_found", DB_ERRORS.claim_not_found.message);
  if (!IdParam.safeParse(id).success) return notFound();

  const { data, error } = await supabase.rpc("my_pickup_code", { p_claim_id: id });
  if (error) return mapDbError(error);
  return typeof data === "string" && data ? ok({ pickup_code: data }) : notFound();
}
