import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { fetchClaims } from "@/lib/claims";
import { ClaimsQuery } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #9 GET /api/claims?as=receiver|donor&status=active|completed|cancelled
 * Klaim + listing ringkas + counterpart. pickup_code TIDAK PERNAH ada di respons ini.
 */
export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);

  const parsed = ClaimsQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) {
    return fail(400, "validation_error", "Parameter tidak valid.", parsed.error.flatten().fieldErrors);
  }
  const { items, error } = await fetchClaims(supabase, user.id, parsed.data);
  if (error) return mapDbError(error);
  return ok({ items });
}
