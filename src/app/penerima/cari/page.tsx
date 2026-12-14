import { redirect } from "next/navigation";
import { SearchX } from "lucide-react";
import { ListingCard } from "@/components/listings/ListingCard";
import { ListingMapLazy } from "@/components/listings/ListingMapLazy";
import { SearchTabs } from "@/components/listings/SearchTabs";
import { UseMyLocation } from "@/components/listings/UseMyLocation";
import { fetchNearby } from "@/lib/listings";
import { NearbyQuery } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

type Me = { city: string | null; lat: number | null; lng: number | null };

/**
 * L7: Cari makanan
 * Tugas: F3.2, F3.3 (docs/progress.md)
 * Tab Daftar (ListingCard) / Peta (ListingMapLazy). Data dari fetchNearby (sama dengan GET /api/listings),
 * titik pusat dari profil atau ?lat&lng (GPS).
 */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: me } = await supabase.rpc("get_me").maybeSingle<Me>();
  if (!me) redirect("/masuk");

  const gps = NearbyQuery.safeParse({ lat: sp.lat, lng: sp.lng, radius_km: sp.radius_km });
  const fromGps = gps.success;
  const center = fromGps ? { lat: gps.data.lat, lng: gps.data.lng } : me.lat != null && me.lng != null ? { lat: me.lat, lng: me.lng } : null;
  if (!center) redirect("/profil");
  const radius_km = fromGps ? gps.data.radius_km : 10;

  const { items, error } = await fetchNearby(supabase, { ...center, radius_km, limit: 50 });
  const now = new Date();

  return (
    <main className="w-full p-4">
      <h1 className="text-xl font-semibold">Cari makanan</h1>
      <p className="mt-1 text-sm text-gray-600">
        Dalam {radius_km} km dari {fromGps ? "lokasi Anda sekarang" : `lokasi profil${me.city ? ` (${me.city})` : ""}`}, urut
        terdekat.
      </p>
      <UseMyLocation active={fromGps} />

      {error ? (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Gagal memuat listing. Coba muat ulang.
        </p>
      ) : (
        <div className="mt-2">
          <SearchTabs
            list={
              items.length ? (
                <ul className="space-y-2">
                  {items.map((l) => (
                    <li key={l.id}>
                      <ListingCard listing={l} now={now} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center text-sm text-gray-500">
                  <SearchX className="size-8" aria-hidden />
                  Belum ada makanan tersedia di sekitar sini. Coba lagi nanti sore.
                </div>
              )
            }
            map={
              <ListingMapLazy
                center={center}
                listings={items.map(({ id, title, lat, lng, portions }) => ({ id, title, lat, lng, portions }))}
              />
            }
          />
        </div>
      )}
    </main>
  );
}
