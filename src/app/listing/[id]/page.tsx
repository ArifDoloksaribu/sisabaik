import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, MapPin, Scale, Store, UtensilsCrossed, Users } from "lucide-react";
import { ClaimButton } from "@/components/listings/ClaimButton";
import { Disclaimer } from "@/components/listings/Disclaimer";
import { fetchListing, type ListingStatus } from "@/lib/listings";
import { CATEGORY_LABEL, LISTING_STATUS_LABEL, ORG_TYPE_LABEL, SAFETY_ITEMS } from "@/lib/constants";
import { formatKg, formatTimeLeft, formatWib } from "@/lib/format";
import { IdParam } from "@/lib/schemas";
import { createClient, getSessionProfile } from "@/lib/supabase/server";

const STATUS_STYLE: Record<ListingStatus, string> = {
  available: "bg-emerald-100 text-emerald-800",
  claimed: "bg-blue-100 text-blue-800",
  completed: "bg-gray-200 text-gray-700",
  expired: "bg-amber-100 text-amber-800",
  cancelled: "bg-gray-200 text-gray-700",
};

/**
 * L8: Detail listing
 * Tugas: F3.4, F3.5, F6.1 (docs/progress.md)
 * Semua field, checklist, alamat, tombol Klaim (penerima). Status efektif dari listings_live:
 * lewat expires_at → "Kedaluwarsa" dan tidak bisa diklaim (F6.1, tanpa cron).
 */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdParam.safeParse(id).success) notFound();
  const supabase = await createClient();
  const [{ listing }, profile] = await Promise.all([fetchListing(supabase, id), getSessionProfile()]);
  if (!listing) notFound();

  const status = listing.effective_status;
  const now = new Date();
  const category = CATEGORY_LABEL[listing.category as keyof typeof CATEGORY_LABEL] ?? listing.category;
  const org = ORG_TYPE_LABEL[listing.donor_org_type as keyof typeof ORG_TYPE_LABEL] ?? listing.donor_org_type;

  return (
    <main className="w-full pb-4">
      {listing.photo_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL publik Supabase Storage
        <img src={listing.photo_url} alt={`Foto ${listing.title}`} className="h-56 w-full object-cover" />
      ) : (
        <div className="flex h-32 items-center justify-center bg-emerald-50 text-emerald-600">
          <UtensilsCrossed className="size-10" aria-hidden />
        </div>
      )}

      <div className="space-y-4 p-4">
        <div>
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>
            {LISTING_STATUS_LABEL[status]}
          </span>
          <h1 className="mt-1 text-xl font-semibold">{listing.title}</h1>
          <p className="flex items-center gap-1 text-sm text-gray-600">
            <Store className="size-4" aria-hidden />
            {listing.donor_name} · {org}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-gray-50 p-2">
            <dt className="flex items-center gap-1 text-xs text-gray-500">
              <Users className="size-3.5" aria-hidden /> Porsi
            </dt>
            <dd className="font-semibold">{listing.portions}</dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-2">
            <dt className="flex items-center gap-1 text-xs text-gray-500">
              <Scale className="size-3.5" aria-hidden /> Perkiraan berat
            </dt>
            <dd className="font-semibold">{formatKg(listing.est_kg)}</dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-2">
            <dt className="text-xs text-gray-500">Siap diambil</dt>
            <dd className="font-medium">{formatWib(listing.ready_at)}</dd>
          </div>
          <div className="rounded-lg bg-gray-50 p-2">
            <dt className="flex items-center gap-1 text-xs text-gray-500">
              <Clock className="size-3.5" aria-hidden /> Batas ambil
            </dt>
            <dd className="font-medium">{formatWib(listing.expires_at)}</dd>
            {status === "available" && <dd className="text-xs text-amber-700">{formatTimeLeft(listing.expires_at, now)}</dd>}
          </div>
        </dl>

        <p className="text-sm text-gray-500">Kategori: {category}</p>
        {listing.description && <p className="whitespace-pre-line text-sm">{listing.description}</p>}

        <section>
          <h2 className="text-sm font-semibold">Alamat ambil</h2>
          <p className="mt-1 flex items-start gap-1 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-gray-400" aria-hidden />
            {listing.address}, {listing.city}
          </p>
          <a
            href={`https://www.openstreetmap.org/?mlat=${listing.lat}&mlon=${listing.lng}#map=17/${listing.lat}/${listing.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-emerald-700 underline"
          >
            Buka di peta
          </a>
        </section>

        <section>
          <h2 className="text-sm font-semibold">Checklist keamanan dari donor</h2>
          <ul className="mt-1 space-y-1 text-sm">
            {SAFETY_ITEMS.map(({ key, label }) => (
              <li key={key} className="flex items-center gap-2">
                <CheckCircle2
                  className={`size-4 shrink-0 ${listing.safety_check[key] ? "text-emerald-600" : "text-gray-300"}`}
                  aria-hidden
                />
                {label}
              </li>
            ))}
          </ul>
        </section>

        <Disclaimer variant="detail" />

        {status === "available" ? (
          profile?.role === "receiver" ? (
            <ClaimButton listingId={listing.id} />
          ) : !profile ? (
            <Link
              href="/masuk"
              className="flex min-h-11 w-full items-center justify-center rounded-lg bg-emerald-600 font-medium text-white"
            >
              Masuk sebagai penerima untuk mengklaim
            </Link>
          ) : null
        ) : (
          <p className="rounded-lg bg-gray-100 p-3 text-center text-sm text-gray-600">
            {status === "expired"
              ? "Kedaluwarsa: batas ambil sudah lewat, tidak bisa diklaim."
              : status === "claimed"
                ? "Sudah diklaim penerima lain."
                : `Listing ${LISTING_STATUS_LABEL[status].toLowerCase()}.`}
          </p>
        )}
      </div>
    </main>
  );
}
