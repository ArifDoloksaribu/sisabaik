"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * F4.4: penerima membatalkan klaim aktif → POST /api/claims/:id/cancel.
 * Dua langkah (tombol → konfirmasi) supaya tidak terpencet tak sengaja di HP.
 */
export function CancelClaimButton({ claimId }: { claimId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/claims/${claimId}/cancel`, { method: "POST" });
    if (res.ok) {
      router.refresh();
      return;
    }
    const body = await res.json().catch(() => null);
    setBusy(false);
    setConfirming(false);
    setError(body?.error?.message ?? "Gagal membatalkan. Coba lagi.");
    if (res.status === 409) router.refresh();
  }

  const outline =
    "min-h-11 w-full rounded-lg border px-4 text-sm font-medium disabled:opacity-60";

  return (
    <div className="space-y-2">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {confirming ? (
        <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
          <p className="text-sm">Batalkan klaim? Makanan akan tersedia lagi untuk penerima lain.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirming(false)} disabled={busy} className={`${outline} border-gray-300 bg-white`}>
              Tidak
            </button>
            <button type="button" onClick={cancel} disabled={busy} className={`${outline} border-red-600 bg-red-600 text-white`}>
              {busy ? "Membatalkan…" : "Ya, batalkan"}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={`${outline} border-gray-300 text-red-700`}>
          Batalkan klaim
        </button>
      )}
    </div>
  );
}
