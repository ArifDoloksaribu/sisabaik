import { notImplemented } from "@/lib/api";

/**
 * #12 /api/claims/:id/complete
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F4.2) #12 CompletePickup; kg > 3× est_kg tanpa confirm_unusual_kg → 422 (F4.3); rpc('complete_pickup')
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F4.2");
}
