import { notImplemented } from "@/lib/api";

/**
 * #16 /api/admin/receivers
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F1.5) #16 is_admin → profiles role=receiver & is_verified=false
export async function GET(_req: Request) {
  return notImplemented("F1.5");
}
