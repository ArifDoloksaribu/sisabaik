import { notImplemented } from "@/lib/api";

/**
 * #14–15 /api/impact
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F5.2) #14 publik: ImpactQuery → impact_totals + impact_daily (isi nol hari kosong); #15 ?mine=1 (F5.4)
export async function GET(_req: Request) {
  return notImplemented("F5.2");
}
