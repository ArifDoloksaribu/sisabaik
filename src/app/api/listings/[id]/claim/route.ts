import { notImplemented } from "@/lib/api";

/**
 * #8 /api/listings/:id/claim (contoh handler lengkap ada di docs/06)
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F3.5) #8 rpc('claim_listing', { p_listing_id }) → 201 { claim_id, pickup_code, listing_id }
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F3.5");
}
