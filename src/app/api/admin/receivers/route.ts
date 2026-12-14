import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { fetchReceivers, isAdmin } from "@/lib/admin";
import { AdminReceiversQuery } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #16 GET /api/admin/receivers?verified=false (F1.5)
 * Hanya admin (RPC is_admin). 401 not_authenticated · 403 not_admin.
 */
export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);
  if (!(await isAdmin(supabase))) return fail(403, "not_admin", DB_ERRORS.not_admin.message);

  const parsed = AdminReceiversQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) {
    return fail(400, "validation_error", "Parameter tidak valid.", parsed.error.flatten().fieldErrors);
  }
  const { items, error } = await fetchReceivers(supabase, parsed.data.verified);
  if (error) return mapDbError(error);
  return ok({ items });
}
