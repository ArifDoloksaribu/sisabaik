import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Ticket } from "lucide-react";
import { fetchClaims, type ClaimItem } from "@/lib/claims";
import { CLAIM_STATUS_LABEL, MAX_ACTIVE_CLAIMS } from "@/lib/constants";
import { formatKg, formatTimeLeft, formatWib } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

function ClaimRow({ claim, now }: { claim: ClaimItem; now: Date }) {
  const { listing } = claim;
  return (
    <Link
      href={`/penerima/klaim/${claim.id}`}
      className="flex min-h-16 items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 hover:border-emerald-400"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{listing.title}</p>
        <p className="truncate text-xs text-gray-500">
          {claim.counterpart.display_name} · {listing.portions} porsi · {formatKg(claim.actual_kg ?? listing.est_kg)}
        </p>
        <p className="text-xs text-gray-500">
          {claim.status === "active"
            ? `Jemput sebelum ${formatWib(listing.expires_at)} · ${formatTimeLeft(listing.expires_at, now)}`
            : `${CLAIM_STATUS_LABEL[claim.status]} · ${formatWib(claim.completed_at ?? claim.claimed_at)}`}
        </p>
      </div>
      <ChevronRight className="size-5 shrink-0 text-gray-400" aria-hidden />
    </Link>
  );
}

/**
 * L10: Klaim saya
 * Tugas: F3.6 (docs/progress.md)
 * Klaim aktif (buka kode) di atas, riwayat (selesai/batal) di bawah.
 */
export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { items = [], error } = await fetchClaims(supabase, user.id, { as: "receiver" });
  const active = items.filter((c) => c.status === "active");
  const history = items.filter((c) => c.status !== "active");
  const now = new Date();

  return (
    <main className="w-full space-y-5 p-4">
      <h1 className="text-xl font-semibold">Klaim saya</h1>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Gagal memuat klaim. Coba muat ulang.
        </p>
      )}

      <section>
        <h2 className="text-sm font-semibold text-gray-700">
          Aktif ({active.length}/{MAX_ACTIVE_CLAIMS})
        </h2>
        {active.length ? (
          <ul className="mt-2 space-y-2">
            {active.map((c) => (
              <li key={c.id}>
                <ClaimRow claim={c} now={now} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-2 flex flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">
            <Ticket className="size-7" aria-hidden />
            Belum ada klaim aktif.
            <Link href="/penerima/cari" className="font-medium text-emerald-700 underline">
              Cari makanan terdekat
            </Link>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-gray-700">Riwayat</h2>
        {history.length ? (
          <ul className="mt-2 space-y-2">
            {history.map((c) => (
              <li key={c.id}>
                <ClaimRow claim={c} now={now} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-gray-500">Belum ada riwayat.</p>
        )}
      </section>
    </main>
  );
}
