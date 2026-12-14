"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { primaryButtonClass } from "@/components/auth/styles";

/**
 * Tombol Klaim (L8): POST /api/listings/:id/claim.
 * 201 → layar kode pickup. 409 → sudah diklaim/kedaluwarsa. 422 → sudah 3 klaim aktif (F6.4).
 */
export function ClaimButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  async function claim() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/listings/${listingId}/claim`, { method: "POST" });
    const body = await res.json().catch(() => null);
    if (res.status === 201 && body?.claim_id) {
      router.push(`/penerima/klaim/${body.claim_id}`);
      router.refresh();
      return;
    }
    setBusy(false);
    setError(body?.error ?? { code: "internal_error", message: "Gagal mengklaim. Coba lagi." });
    // Status listing mungkin berubah (diklaim orang lain / kedaluwarsa): muat ulang data halaman.
    if (res.status === 409) router.refresh();
  }

  return (
    <div className="space-y-2">
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <p>{error.message}</p>
          {error.code === "too_many_active_claims" && (
            <Link href="/penerima/klaim" className="mt-1 inline-block font-medium underline">
              Lihat klaim saya
            </Link>
          )}
          {error.code === "listing_unavailable" && (
            <Link href="/penerima/cari" className="mt-1 inline-block font-medium underline">
              Cari makanan lain
            </Link>
          )}
        </div>
      )}
      <button type="button" onClick={claim} disabled={busy} className={primaryButtonClass}>
        {busy ? "Mengklaim…" : "Klaim & jemput"}
      </button>
      <p className="text-center text-xs text-gray-500">Setelah klaim, Anda mendapat kode 4 digit untuk diserahkan ke donor.</p>
    </div>
  );
}
