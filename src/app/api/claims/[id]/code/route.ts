import { notImplemented } from "@/lib/api";

/**
 * #10 /api/claims/:id/code
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F3.6) #10 rpc('my_pickup_code') → { pickup_code } atau 404
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F3.6");
}
