import { fail, notImplemented, ok } from "@/lib/api";
import { mapDbError } from "@/lib/errors";
import { fetchListing } from "@/lib/listings";
import { IdParam } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #6–7 /api/listings/:id
 * Spesifikasi lengkap: docs/06-api-spec.md
 */

const notFound = () => fail(404, "not_found", "Listing tidak ditemukan.");

// #6 publik: listings_live by id + photo_url (effective_status = expired jika lewat batas, F6.1)
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!IdParam.safeParse(id).success) return notFound();
  const supabase = await createClient();
  const { listing, error } = await fetchListing(supabase, id);
  if (error) return mapDbError(error);
  return listing ? ok(listing) : notFound();
}

// TODO(F2.5) #7 ListingUpdate, hanya saat available (RLS)
export async function PATCH(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  void ctx;
  return notImplemented("F2.5");
}
