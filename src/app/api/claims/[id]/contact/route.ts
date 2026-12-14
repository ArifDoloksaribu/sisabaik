import { notImplemented } from "@/lib/api";

/**
 * #11 /api/claims/:id/contact
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F4.1) #11 rpc('claim_contact') → { display_name, phone, address }
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F4.1");
}
