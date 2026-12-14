import { notImplemented } from "@/lib/api";

/**
 * #13 /api/claims/:id/cancel
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F4.4) #13 rpc('cancel_claim')
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F4.4");
}
