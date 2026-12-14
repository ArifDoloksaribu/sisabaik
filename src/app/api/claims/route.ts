import { notImplemented } from "@/lib/api";

/**
 * #9 /api/claims
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F3.6) #9 ?as=receiver|donor&status= → claims + listing ringkas + counterpart. JANGAN sertakan pickup_code
export async function GET(_req: Request) {
  return notImplemented("F3.6");
}
