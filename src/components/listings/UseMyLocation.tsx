"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LocateFixed } from "lucide-react";

/** Cari dari lokasi GPS saat ini (?lat&lng), bukan lokasi profil. */
export function UseMyLocation({ active }: { active: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function locate() {
    if (!("geolocation" in navigator)) {
      setMsg("Browser tidak mendukung lokasi.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        router.replace(`/penerima/cari?lat=${lat}&lng=${lng}`);
      },
      () => {
        setBusy(false);
        setMsg("Lokasi tidak bisa diambil. Memakai lokasi profil.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <button
        type="button"
        onClick={locate}
        disabled={busy}
        className="flex min-h-11 items-center gap-1 rounded-lg px-2 font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
      >
        <LocateFixed className="size-4" aria-hidden />
        {busy ? "Mencari…" : "Pakai lokasi saya"}
      </button>
      {active && (
        <button
          type="button"
          onClick={() => router.replace("/penerima/cari")}
          className="min-h-11 rounded-lg px-2 text-gray-600 hover:bg-gray-100"
        >
          Pakai lokasi profil
        </button>
      )}
      {msg && <span className="text-amber-700">{msg}</span>}
    </div>
  );
}
