import Link from "next/link";
import { Clock, MapPin, Scale, UtensilsCrossed, Users } from "lucide-react";
import type { NearbyListing } from "@/lib/listings";
import { CATEGORY_LABEL, ORG_TYPE_LABEL } from "@/lib/constants";
import { formatDistance, formatKg, formatTimeLeft } from "@/lib/format";

/**
 * ListingCard: foto, judul, porsi, kg, sisa waktu, jarak, nama donor. Klik → detail (L8).
 */
export function ListingCard({ listing, now }: { listing: NearbyListing; now: Date }) {
  const category = CATEGORY_LABEL[listing.category as keyof typeof CATEGORY_LABEL] ?? listing.category;
  const org = ORG_TYPE_LABEL[listing.donor_org_type as keyof typeof ORG_TYPE_LABEL] ?? listing.donor_org_type;
  const minutesLeft = (Date.parse(listing.expires_at) - now.getTime()) / 60000;

  return (
    <Link
      href={`/listing/${listing.id}`}
      className="flex gap-3 rounded-xl border border-gray-200 bg-white p-2 shadow-sm hover:border-emerald-400"
    >
      {listing.photo_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL publik Supabase Storage, ukuran sudah dikompres
        <img src={listing.photo_url} alt="" loading="lazy" className="size-24 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <UtensilsCrossed className="size-8" aria-hidden />
        </div>
      )}
      <div className="min-w-0 flex-1 py-0.5">
        <p className="truncate font-semibold">{listing.title}</p>
        <p className="truncate text-xs text-gray-500">
          {listing.donor_name} · {org} · {category}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-700">
          <span className="flex items-center gap-1">
            <Users className="size-4 text-gray-400" aria-hidden />
            {listing.portions} porsi
          </span>
          <span className="flex items-center gap-1">
            <Scale className="size-4 text-gray-400" aria-hidden />
            {formatKg(listing.est_kg)}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="size-4 text-gray-400" aria-hidden />
            {formatDistance(listing.distance_km)}
          </span>
          <span className={`flex items-center gap-1 ${minutesLeft < 60 ? "font-medium text-amber-700" : ""}`}>
            <Clock className="size-4 text-gray-400" aria-hidden />
            {formatTimeLeft(listing.expires_at, now)}
          </span>
        </div>
      </div>
    </Link>
  );
}
