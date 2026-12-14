import { fail, notImplemented, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { fetchListing, fetchNearby } from "@/lib/listings";
import { ListingCreate, NearbyQuery } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #3–5 /api/listings
 * Spesifikasi lengkap: docs/06-api-spec.md
 */

// #3 publik: listing tersedia terdekat (RPC nearby_listings: effective_status = available, urut jarak lalu expires_at)
export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  // TODO(F2.5) #4 ?mine=1 → listings_live milik donor + claim ringkas
  if (params.mine === "1") return notImplemented("F2.5");

  const parsed = NearbyQuery.safeParse(params);
  if (!parsed.success) {
    return fail(400, "validation_error", "Parameter lokasi tidak valid.", parsed.error.flatten().fieldErrors);
  }
  const { lat, lng, radius_km, limit } = parsed.data;

  const supabase = await createClient();
  const { items, error } = await fetchNearby(supabase, { lat, lng, radius_km, limit });
  if (error) return mapDbError(error);
  return ok({ items });
}

// #5 donor membuat listing; donor_id dari sesi, bukan body
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);

  const body = await req.json().catch(() => null);
  const parsed = ListingCreate.safeParse(body);
  if (!parsed.success) {
    return fail(400, "validation_error", "Data listing tidak valid.", parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  if (input.photo_path && !input.photo_path.startsWith(`${user.id}/`)) {
    return fail(400, "validation_error", "Foto tidak valid.", { photo_path: ["Foto harus diunggah dari akun ini"] });
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle<{ role: string }>();
  if (profile?.role !== "donor") return fail(403, "forbidden", "Hanya akun donor yang bisa memposting.");

  const { data: created, error } = await supabase
    .from("listings")
    .insert({ ...input, donor_id: user.id })
    .select("id")
    .single<{ id: string }>();
  if (error) return mapDbError(error);

  const { listing, error: readErr } = await fetchListing(supabase, created.id);
  if (readErr) return mapDbError(readErr);
  return ok(listing, 201);
}
