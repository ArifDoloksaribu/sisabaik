import { notImplemented } from "@/lib/api";

/**
 * #17 /api/admin/profiles/:id/verify
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F1.5) #17 rpc('verify_receiver', { p_profile_id, p_verified })
export async function PATCH(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F1.5");
}
