"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { LocateFixed } from "lucide-react";

type LatLng = { lat: number; lng: number };

const LocationMap = dynamic(() => import("./LocationMap").then((m) => m.LocationMap), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-lg bg-gray-100" />,
});

/** Pusat awal peta jika lokasi belum dipilih (Bandung). */
const DEFAULT_CENTER: LatLng = { lat: -6.9147, lng: 107.6098 };

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * LocationPicker: tombol 'Pakai lokasi saya' (navigator.geolocation) + klik peta untuk lat/lng.
 */
export function LocationPicker({ value, onChange }: { value: LatLng | null; onChange: (p: LatLng) => void }) {
  const [status, setStatus] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const pick = (p: LatLng) => onChange({ lat: round6(p.lat), lng: round6(p.lng) });

  function locateMe() {
    if (!("geolocation" in navigator)) {
      setStatus("Browser tidak mendukung lokasi. Klik peta untuk memilih.");
      return;
    }
    setLocating(true);
    setStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        pick({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setStatus("Lokasi tidak bisa diambil (izin ditolak?). Klik peta untuk memilih.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={locateMe}
        disabled={locating}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-emerald-600 font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
      >
        <LocateFixed className="size-5" aria-hidden />
        {locating ? "Mencari lokasi…" : "Pakai lokasi saya"}
      </button>
      {/* isolate: z-index panel Leaflet (400+) tidak menimpa header/BottomNav */}
      <div className="isolate">
        <LocationMap value={value} onPick={pick} center={DEFAULT_CENTER} />
      </div>
      <p className="text-xs text-gray-500">
        {value ? `Titik: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : "Belum ada titik. Klik peta atau pakai lokasi saya."}
      </p>
      {status && <p className="text-sm text-amber-700">{status}</p>}
    </div>
  );
}
