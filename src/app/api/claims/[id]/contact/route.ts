import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { IdParam } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #11 GET /api/claims/:id/contact
 * Kontak pihak lawan (nama, HP, alamat) hanya untuk pihak dalam klaim aktif (RPC claim_contact).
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

  const { data, error } = await supabase
    .rpc("claim_contact", { p_claim_id: id })
    .maybeSingle<{ display_name: string; phone: string | null; address: string | null }>();
  if (error) return mapDbError(error);
  return data ? ok(data) : notFound();
}
