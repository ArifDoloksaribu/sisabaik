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
