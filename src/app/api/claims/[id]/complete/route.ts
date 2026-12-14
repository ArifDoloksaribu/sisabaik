import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { fetchImpactTotals } from "@/lib/impact";
import { UNUSUAL_KG_FACTOR } from "@/lib/constants";
import { CompletePickup, IdParam } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #12 POST /api/claims/:id/complete (F4.2, F4.3)
 * Donor pemilik listing memasukkan kode dari penerima + kg aktual → RPC complete_pickup.
 * kg > 3× est_kg tanpa confirm_unusual_kg → 422 invalid_kg (details.confirm_required = true).
 * 400 wrong_code · 403 not_owner · 409 claim_not_active · 422 invalid_kg.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);
  if (!IdParam.safeParse(id).success) return fail(404, "claim_not_found", DB_ERRORS.claim_not_found.message);

  const parsed = CompletePickup.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return fail(400, "validation_error", "Data serah terima tidak valid.", parsed.error.flatten().fieldErrors);
  }
  const { code, actual_kg, confirm_unusual_kg } = parsed.data;

  // Perkiraan kg dari listing klaim ini (RLS: donor hanya melihat klaim atas listingnya sendiri).
  const { data: claim } = await supabase
    .from("claims")
    .select("id, listing:listings!inner(est_kg, donor_id)")
    .eq("id", id)
    .maybeSingle<{ id: string; listing: { est_kg: number; donor_id: string } }>();
  if (!claim) return fail(404, "claim_not_found", DB_ERRORS.claim_not_found.message);
  if (claim.listing.donor_id !== user.id) return fail(403, "not_owner", DB_ERRORS.not_owner.message);

  const est = Number(claim.listing.est_kg);
  if (actual_kg > UNUSUAL_KG_FACTOR * est && !confirm_unusual_kg) {
    return fail(
      422,
      "invalid_kg",
      `Berat ${actual_kg} kg jauh di atas perkiraan ${est} kg. Pastikan angkanya benar lalu konfirmasi.`,
      { confirm_required: true, est_kg: est },
    );
  }

  const { error } = await supabase.rpc("complete_pickup", { p_claim_id: id, p_code: code, p_actual_kg: actual_kg });
  if (error) return mapDbError(error);

  const { totals } = await fetchImpactTotals(supabase);
  return ok({
    claim_id: id,
    status: "completed",
    actual_kg,
    impact_totals: totals
      ? { total_kg: totals.total_kg, total_portions: totals.total_portions, handovers: totals.handovers }
      : null,
  });
}
