import type { SupabaseClient } from "@supabase/supabase-js";
import { photoUrl } from "./listings";

export type ClaimStatus = "active" | "completed" | "cancelled";

export type ClaimItem = {
  id: string;
  status: ClaimStatus;
  claimed_at: string;
  completed_at: string | null;
  actual_kg: number | null;
  listing: {
    id: string;
    title: string;
    portions: number;
    est_kg: number;
    expires_at: string;
    address: string;
    photo_url: string | null;
  };
  counterpart: { display_name: string; org_type: string; is_verified: boolean };
};

type Profile = { display_name: string; org_type: string; is_verified: boolean };
type Row = {
  id: string;
  status: ClaimStatus;
  claimed_at: string;
  completed_at: string | null;
  actual_kg: number | null;
  receiver: Profile;
  listing: {
    id: string;
    title: string;
    portions: number;
    est_kg: number;
    expires_at: string;
    address: string;
    photo_path: string | null;
    donor_id: string;
    donor: Profile;
  };
};

/**
 * Klaim milik penerima (as=receiver) atau klaim atas listing donor (as=donor) (#9).
 * Kolom dipilih eksplisit: pickup_code TIDAK PERNAH diambil (dan memang tidak di-grant).
 */
export async function fetchClaims(
  supabase: SupabaseClient,
  userId: string,
  q: { as: "receiver" | "donor"; status?: ClaimStatus; id?: string },
) {
  let query = supabase
    .from("claims")
    .select(
      `id, status, claimed_at, completed_at, actual_kg,
       receiver:profiles!claims_receiver_id_fkey(display_name, org_type, is_verified),
       listing:listings!inner(id, title, portions, est_kg, expires_at, address, photo_path, donor_id,
         donor:profiles!listings_donor_id_fkey(display_name, org_type, is_verified))`,
    )
    .order("claimed_at", { ascending: false });
  query = q.as === "receiver" ? query.eq("receiver_id", userId) : query.eq("listing.donor_id", userId);
  if (q.status) query = query.eq("status", q.status);
  if (q.id) query = query.eq("id", q.id);

  const { data, error } = await query.returns<Row[]>();
  if (error) return { error };
  const items: ClaimItem[] = (data ?? []).map((r) => ({
    id: r.id,
    status: r.status,
    claimed_at: r.claimed_at,
    completed_at: r.completed_at,
    actual_kg: r.actual_kg == null ? null : Number(r.actual_kg),
    listing: {
      id: r.listing.id,
      title: r.listing.title,
      portions: r.listing.portions,
      est_kg: Number(r.listing.est_kg),
      expires_at: r.listing.expires_at,
      address: r.listing.address,
      photo_url: photoUrl(supabase, r.listing.photo_path),
    },
    counterpart: q.as === "receiver" ? r.listing.donor : r.receiver,
  }));
  return { items };
}
