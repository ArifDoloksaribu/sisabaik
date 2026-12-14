import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { fetchListing, fetchMyListings, fetchNearby } from "@/lib/listings";
import { ListingCreate, NearbyQuery } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #3–5 /api/listings
 * Spesifikasi lengkap: docs/06-api-spec.md
 */

// #3 publik: listing tersedia terdekat (RPC nearby_listings: effective_status = available, urut jarak lalu expires_at)
export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  if (params.mine === "1") return getMine();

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

// #4 listing milik donor login (semua status, terbaru dulu) + klaim ringkas terakhir yang tidak dibatalkan
async function getMine() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);

  const { items = [], error } = await fetchMyListings(supabase, user.id);
  if (error) return mapDbError(error);
  const ids = items.map((l) => l.id);
  const { data: claims, error: claimError } = ids.length
    ? await supabase
        .from("claims")
        .select("id, listing_id, status, claimed_at")
        .in("listing_id", ids)
        .neq("status", "cancelled")
        .order("claimed_at", { ascending: false })
        .returns<{ id: string; listing_id: string; status: string; claimed_at: string }[]>()
    : { data: [], error: null };
  if (claimError) return mapDbError(claimError);

  const byListing = new Map<string, { id: string; status: string; claimed_at: string }>();
  for (const c of claims ?? []) {
    if (!byListing.has(c.listing_id)) byListing.set(c.listing_id, { id: c.id, status: c.status, claimed_at: c.claimed_at });
  }
  return ok({ items: items.map((l) => ({ ...l, claim: byListing.get(l.id) ?? null })) });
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
