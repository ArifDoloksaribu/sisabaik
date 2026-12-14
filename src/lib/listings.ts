import type { SupabaseClient } from "@supabase/supabase-js";
import { PHOTO_BUCKET } from "./constants";

/** photo_path → URL publik bucket listing-photos (docs/06 #3). */
export function photoUrl(supabase: SupabaseClient, path: string | null | undefined) {
  return path ? supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl : null;
}

/** Ganti photo_path dengan photo_url pada baris listing. */
export function withPhotoUrl<T extends { photo_path: string | null }>(supabase: SupabaseClient, row: T) {
  const { photo_path, ...rest } = row;
  return { ...rest, photo_url: photoUrl(supabase, photo_path) };
}

/** Kolom bentuk #6 (detail listing) dari view listings_live. */
export const LISTING_DETAIL_COLUMNS =
  "id, title, description, category, portions, est_kg, photo_path, ready_at, expires_at, address, city, lat, lng, safety_check, status, effective_status, donor_name, donor_org_type";

export type ListingStatus = "available" | "claimed" | "completed" | "expired" | "cancelled";

export type NearbyListing = {
  id: string;
  title: string;
  category: string;
  portions: number;
  est_kg: number;
  photo_url: string | null;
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

export type ListingDetail = Omit<NearbyListing, "distance_km"> & {
  description: string | null;
  safety_check: Record<string, boolean>;
  status: ListingStatus;
  effective_status: ListingStatus;
};

/**
 * Listing tersedia terdekat (#3, F3.1). RPC nearby_listings sudah menyaring effective_status = available
 * (termasuk expires_at > now, F6.1) dan mengurutkan jarak lalu expires_at.
 */
export async function fetchNearby(
  supabase: SupabaseClient,
  q: { lat: number; lng: number; radius_km: number; limit: number },
) {
  const { data, error } = await supabase.rpc("nearby_listings", {
    p_lat: q.lat,
    p_lng: q.lng,
    p_radius_km: q.radius_km,
    p_limit: q.limit,
  });
  if (error) return { error };
  const items: NearbyListing[] = ((data ?? []) as (Omit<NearbyListing, "photo_url"> & { photo_path: string | null })[]).map(
    (row) => ({
      ...withPhotoUrl(supabase, row),
      est_kg: Number(row.est_kg),
      distance_km: Math.round(row.distance_km * 100) / 100,
    }),
  );
  return { items };
}

/** Detail satu listing (#6, F3.4) atau null. */
export async function fetchListing(supabase: SupabaseClient, id: string) {
  const { data, error } = await supabase
    .from("listings_live")
    .select(LISTING_DETAIL_COLUMNS)
    .eq("id", id)
    .maybeSingle<Omit<ListingDetail, "photo_url"> & { photo_path: string | null }>();
  if (error) return { error };
  if (!data) return { listing: null };
  const listing: ListingDetail = { ...withPhotoUrl(supabase, data), est_kg: Number(data.est_kg) };
  return { listing };
}

export type MyListing = Omit<ListingDetail, "safety_check" | "description" | "donor_name" | "donor_org_type"> & {
  created_at: string;
};

/** Listing milik donor (semua status, terbaru dulu) untuk L5. */
export async function fetchMyListings(supabase: SupabaseClient, donorId: string) {
  const { data, error } = await supabase
    .from("listings_live")
    .select("id, title, category, portions, est_kg, photo_path, ready_at, expires_at, address, city, lat, lng, status, effective_status, created_at")
    .eq("donor_id", donorId)
    .order("created_at", { ascending: false })
    .limit(50)
    .returns<(Omit<MyListing, "photo_url"> & { photo_path: string | null })[]>();
  if (error) return { error };
  const items: MyListing[] = (data ?? []).map((row) => ({ ...withPhotoUrl(supabase, row), est_kg: Number(row.est_kg) }));
  return { items };
}
