import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Clock, MapPin } from "lucide-react";
import { CancelClaimButton } from "@/components/claims/CancelClaimButton";
import { PickupCodeCard } from "@/components/claims/PickupCodeCard";
import { fetchClaims } from "@/lib/claims";
import { CLAIM_STATUS_LABEL } from "@/lib/constants";
import { formatKg, formatTimeLeft, formatWib } from "@/lib/format";
import { IdParam } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * L9: Kode pickup
 * Tugas: F3.6, F4.4 (docs/progress.md)
 * PickupCodeCard: kode dari GET /api/claims/:id/code, kontak dari /contact (tombol wa.me).
 * Klaim aktif bisa dibatalkan (F4.4) → listing kembali tersedia.
 */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdParam.safeParse(id).success) notFound();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { items } = await fetchClaims(supabase, user.id, { as: "receiver", id });
  const claim = items?.[0];
  if (!claim) notFound();
  const { listing } = claim;

  return (
    <main className="w-full space-y-4 p-4">
      <div>
        <Link href="/penerima/klaim" className="inline-flex min-h-11 items-center text-sm text-gray-600 underline">
          ← Klaim saya
        </Link>
        <h1 className="text-xl font-semibold">{listing.title}</h1>
        <p className="text-sm text-gray-600">
          {claim.counterpart.display_name} · {listing.portions} porsi · {formatKg(listing.est_kg)}
        </p>
      </div>

      {claim.status === "active" ? (
        <PickupCodeCard claimId={claim.id} listingTitle={listing.title} />
      ) : (
        <p className="rounded-lg bg-gray-100 p-3 text-center text-sm">
          Klaim {CLAIM_STATUS_LABEL[claim.status].toLowerCase()}
          {claim.status === "completed" && claim.actual_kg != null && ` · ${formatKg(claim.actual_kg)} diselamatkan`}
        </p>
      )}

      <section className="space-y-1 text-sm">
        <p className="flex items-start gap-1">
          <MapPin className="mt-0.5 size-4 shrink-0 text-gray-400" aria-hidden />
          {listing.address}
        </p>
        <p className="flex items-center gap-1">
          <Clock className="size-4 shrink-0 text-gray-400" aria-hidden />
          Jemput sebelum {formatWib(listing.expires_at)}
          {claim.status === "active" && <span className="text-amber-700">({formatTimeLeft(listing.expires_at)})</span>}
        </p>
        <Link href={`/listing/${listing.id}`} className="inline-flex min-h-11 items-center font-medium text-emerald-700 underline">
          Detail makanan
        </Link>
      </section>

      {claim.status === "active" && <CancelClaimButton claimId={claim.id} />}
    </main>
  );
}
