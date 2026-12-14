import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { fetchListing } from "@/lib/listings";
import { IdParam, ListingUpdate } from "@/lib/schemas";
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

// #7 donor pemilik mengubah/membatalkan listing. RLS listings_update_own: hanya baris milik sendiri
// dengan status `available` yang bisa di-update → selain itu 0 baris = 404 (sesuai spec).
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);
  if (!IdParam.safeParse(id).success) return notFound();

  const parsed = ListingUpdate.safeParse(await req.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data).length === 0) {
    return fail(400, "validation_error", "Data perubahan listing tidak valid.", parsed.success ? undefined : parsed.error.flatten().fieldErrors);
  }
  const patch = parsed.data;
  if ("photo_path" in patch && patch.photo_path && !patch.photo_path.startsWith(`${user.id}/`)) {
    return fail(400, "validation_error", "Lokasi foto tidak valid.", { photo_path: ["Foto harus milik akun ini."] });
  }
  if ("expires_at" in patch && patch.expires_at && Date.parse(patch.expires_at) <= Date.now()) {
    return fail(400, "validation_error", "Batas waktu harus di masa depan.", { expires_at: ["Batas waktu sudah lewat."] });
  }

  const { data: updated, error } = await supabase
    .from("listings")
    .update(patch)
    .eq("id", id)
    .eq("donor_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return mapDbError(error);
  if (!updated) return notFound();

  const { listing, error: readError } = await fetchListing(supabase, id);
  if (readError) return mapDbError(readError);
  return listing ? ok(listing) : notFound();
}
