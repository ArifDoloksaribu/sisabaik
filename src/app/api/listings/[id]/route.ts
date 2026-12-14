import { notImplemented } from "@/lib/api";

/**
 * #6–7 /api/listings/:id
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F3.4) #6 publik: listings_live by id + photo_url
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F3.4");
}

// TODO(F2.5) #7 ListingUpdate, hanya saat available (RLS)
export async function PATCH(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F2.5");
}
