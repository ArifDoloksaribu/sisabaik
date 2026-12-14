"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * F2.5: donor membatalkan listing yang belum diklaim → PATCH /api/listings/:id { status: "cancelled" }.
 * Dua langkah supaya tidak terpencet tak sengaja.
 */
export function CancelListingButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled" }),
    });
    setBusy(false);
    setConfirming(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      // 404 = sudah diklaim/berubah sejak halaman dimuat.
      setError(
        res.status === 404
          ? "Listing tidak bisa dibatalkan karena sudah diklaim atau berubah. Halaman dimuat ulang."
          : (body?.error?.message ?? "Gagal membatalkan. Coba lagi."),
      );
    }
    router.refresh();
  }

  const btn = "min-h-11 w-full rounded-lg border px-4 text-sm font-medium disabled:opacity-60";

  return (
    <div className="space-y-2">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {confirming ? (
        <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="text-sm">Batalkan listing ini? Penerima tidak akan melihatnya lagi.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirming(false)} disabled={busy} className={`${btn} border-gray-300 bg-white`}>
              Tidak
            </button>
            <button type="button" onClick={cancel} disabled={busy} className={`${btn} border-red-600 bg-red-600 text-white`}>
              {busy ? "Membatalkan…" : "Ya, batalkan"}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={`${btn} border-gray-300 text-red-700`}>
          Batalkan listing
        </button>
      )}
    </div>
  );
}
