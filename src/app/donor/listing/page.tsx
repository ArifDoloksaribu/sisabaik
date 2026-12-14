import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, CheckCircle2, MessageCircle, PlusCircle, UtensilsCrossed } from "lucide-react";
import { CompletePickupDialog } from "@/components/claims/CompletePickupDialog";
import { CancelListingButton } from "@/components/listings/CancelListingButton";
import { fetchClaims, type ClaimItem } from "@/lib/claims";
import { fetchMyListings, type ListingStatus } from "@/lib/listings";
import { LISTING_STATUS_LABEL } from "@/lib/constants";
import { formatKg, formatTimeLeft, formatWib, waLink } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const STATUS_STYLE: Record<ListingStatus, string> = {
  available: "bg-emerald-100 text-emerald-800",
  claimed: "bg-blue-100 text-blue-800",
  completed: "bg-gray-200 text-gray-700",
  expired: "bg-amber-100 text-amber-800",
  cancelled: "bg-gray-200 text-gray-700",
};

/**
 * L5: Listing saya + klaim masuk
 * Tugas: F4.1, F4.2, F4.3 (docs/progress.md)
 * Listing donor (semua status) + siapa yang mengklaim dan kapan. Klaim aktif → Konfirmasi pickup (L6).
 * Listing yang masih tersedia bisa dibatalkan (F2.5, PATCH /api/listings/:id).
 */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const [{ items: listings = [], error }, { items: claims = [] }] = await Promise.all([
    fetchMyListings(supabase, user.id),
    fetchClaims(supabase, user.id, { as: "donor" }),
  ]);

  // Klaim per listing: yang aktif/selesai saja (yang dibatalkan tidak relevan untuk donor).
  const claimByListing = new Map<string, ClaimItem>();
  for (const c of claims) if (c.status !== "cancelled" && !claimByListing.has(c.listing.id)) claimByListing.set(c.listing.id, c);

  // Kontak penerima untuk klaim aktif (RPC claim_contact: hanya pihak dalam klaim aktif).
  const active = claims.filter((c) => c.status === "active");
  const contacts = new Map(
    await Promise.all(
      active.map(async (c) => {
        const { data } = await supabase.rpc("claim_contact", { p_claim_id: c.id }).maybeSingle<{ phone: string | null }>();
        return [c.id, data?.phone ?? null] as const;
      }),
    ),
  );

  const savedKg = sp.selesai ? Number(sp.selesai) : null;
  const now = new Date();

  return (
    <main className="w-full space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Listing saya</h1>
        <Link
          href="/donor/listing/baru"
          className="flex min-h-11 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-sm font-medium text-white"
        >
          <PlusCircle className="size-4" aria-hidden />
          Posting
        </Link>
      </div>

      {sp.baru && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          Listing aktif. Penerima terdekat sudah bisa melihatnya.
        </p>
      )}
      {savedKg != null && Number.isFinite(savedKg) && (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="size-5" aria-hidden />
          {formatKg(savedKg)} makanan terselamatkan. Terima kasih!
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Gagal memuat listing. Coba muat ulang.
        </p>
      )}

      {listings.length === 0 && !error ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center text-sm text-gray-500">
          <UtensilsCrossed className="size-8" aria-hidden />
          Belum ada listing. Posting surplus pertama Anda.
        </div>
      ) : (
        <ul className="space-y-3">
          {listings.map((l) => {
            const claim = claimByListing.get(l.id);
            const status = l.effective_status;
            const wa = claim ? waLink(contacts.get(claim.id), `Halo, makanan "${l.title}" dari SisaBaik siap diambil.`) : null;
            return (
              <li key={l.id} className="space-y-2 rounded-xl border border-gray-200 bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/listing/${l.id}`} className="block truncate font-medium hover:underline">
                      {l.title}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {l.portions} porsi · perkiraan {formatKg(l.est_kg)} · batas {formatWib(l.expires_at)}
                      {status === "available" && ` (${formatTimeLeft(l.expires_at, now)})`}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>
                    {LISTING_STATUS_LABEL[status]}
                  </span>
                </div>

                {claim && (
                  <div className="rounded-lg bg-gray-50 p-2 text-sm">
                    <p className="flex items-center gap-1">
                      <span className="font-medium">{claim.counterpart.display_name}</span>
                      {claim.counterpart.is_verified && (
                        <BadgeCheck className="size-4 text-emerald-600" aria-label="Penerima terverifikasi" />
                      )}
                    </p>
                    <p className="text-xs text-gray-500">
                      Diklaim {formatWib(claim.claimed_at)}
                      {claim.status === "completed" && claim.completed_at && ` · diserahkan ${formatWib(claim.completed_at)}`}
                    </p>
                    {claim.status === "completed" && claim.actual_kg != null && (
                      <p className="mt-1 font-medium text-emerald-700">{formatKg(claim.actual_kg)} diselamatkan</p>
                    )}
                  </div>
                )}

                {status === "available" && <CancelListingButton listingId={l.id} />}

                {claim?.status === "active" && (
                  <div className="space-y-2">
                    <CompletePickupDialog
                      claimId={claim.id}
                      estKg={l.est_kg}
                      receiverName={claim.counterpart.display_name}
                      listingTitle={l.title}
                    />
                    {wa && (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#25D366] font-medium text-[#128C7E]"
                      >
                        <MessageCircle className="size-5" aria-hidden />
                        WhatsApp penerima
                      </a>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
