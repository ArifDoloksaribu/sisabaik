import { notImplemented } from "@/lib/api";

/**
 * #3–5 /api/listings
 * Spesifikasi lengkap: docs/06-api-spec.md
 * Pola: createClient() dari @/lib/supabase/server → validasi zod (@/lib/schemas) → query/RPC → mapDbError().
 */

// TODO(F3.1) #3 publik: NearbyQuery → rpc('nearby_listings'); #4 ?mine=1 → listings_live milik donor (F2.5)
export async function GET(_req: Request) {
  return notImplemented("F3.1");
}

// TODO(F2.4) #5 ListingCreate → insert listings (donor_id dari sesi) → 201
export async function POST(_req: Request) {
  return notImplemented("F2.4");
}
