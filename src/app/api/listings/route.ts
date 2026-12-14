import { fail, notImplemented, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { LISTING_DETAIL_COLUMNS, withPhotoUrl } from "@/lib/listings";
import { ListingCreate, NearbyQuery } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #3–5 /api/listings
 * Spesifikasi lengkap: docs/06-api-spec.md
 */

type NearbyRow = {
  id: string;
  title: string;
  category: string;
  portions: number;
  est_kg: number;
  photo_path: string | null;
  ready_at: string;
  expires_at: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  donor_name: string;
  donor_org_type: string;
  distance_km: number;
};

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
  const { data, error } = await supabase.rpc("nearby_listings", {
    p_lat: lat,
    p_lng: lng,
    p_radius_km: radius_km,
    p_limit: limit,
  });
  if (error) return mapDbError(error);

  const items = ((data ?? []) as NearbyRow[]).map((row) => ({
    ...withPhotoUrl(supabase, row),
    est_kg: Number(row.est_kg),
    distance_km: Math.round(row.distance_km * 100) / 100,
  }));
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

  const { data: row, error: readErr } = await supabase
    .from("listings_live")
    .select(LISTING_DETAIL_COLUMNS)
    .eq("id", created.id)
    .single<{ photo_path: string | null; est_kg: number }>();
  if (readErr) return mapDbError(readErr);

  return ok({ ...withPhotoUrl(supabase, row), est_kg: Number(row.est_kg) }, 201);
}
