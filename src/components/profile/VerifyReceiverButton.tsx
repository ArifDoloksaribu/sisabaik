"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** F1.5: admin menekan Verifikasi → PATCH /api/admin/profiles/:id/verify. */
export function VerifyReceiverButton({ profileId, name }: { profileId: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verify() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/profiles/${profileId}/verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verified: true }),
    });
    if (res.ok) {
      router.refresh();
      return;
    }
    const body = await res.json().catch(() => null);
    setBusy(false);
    setError(body?.error?.message ?? "Gagal memverifikasi. Coba lagi.");
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={verify}
        disabled={busy}
        aria-label={`Verifikasi ${name}`}
        className="min-h-11 w-full rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white disabled:opacity-60"
      >
        {busy ? "Memverifikasi…" : "Verifikasi"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
