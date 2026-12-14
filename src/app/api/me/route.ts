import { notImplemented } from "@/lib/api";

/**
 * #1–2 /api/me
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F1.3) #1 rpc('get_me') → profil + profile_complete
export async function GET(_req: Request) {
  return notImplemented("F1.3");
}

// TODO(F1.3) #2 ProfileUpdate → update profiles where id = user.id
export async function PUT(_req: Request) {
  return notImplemented("F1.3");
}
