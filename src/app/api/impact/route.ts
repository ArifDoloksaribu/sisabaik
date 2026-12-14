import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { fetchImpact, fetchMyImpact } from "@/lib/impact";
import { ImpactQuery } from "@/lib/schemas";
import { createClient, getSessionProfile } from "@/lib/supabase/server";

/**
 * #14–15 /api/impact
 * Spesifikasi lengkap: docs/06-api-spec.md
 */

// #14 publik: totals (impact_totals, atau impact_daily per kota) + daily `days` hari terakhir (WIB, nol diisi)
export async function GET(req: Request) {
  const parsed = ImpactQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) {
    return fail(400, "validation_error", "Parameter tidak valid.", parsed.error.flatten().fieldErrors);
  }
  const supabase = await createClient();

  // #15 dampak milik donor/penerima login (F5.4)
  if (parsed.data.mine) {
    const profile = await getSessionProfile();
    if (!profile) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);
    if (profile.role === "admin") return fail(403, "forbidden", "Kontribusi hanya untuk donor atau penerima.");
    const { impact, error } = await fetchMyImpact(supabase, profile.id, profile.role);
    if (error) return mapDbError(error);
    return ok(impact);
  }

  const { error, ...impact } = await fetchImpact(supabase, { days: parsed.data.days, city: parsed.data.city });
  if (error) return mapDbError(error);
  return ok(impact);
}
