"use client";

import "leaflet/dist/leaflet.css";
import { useRouter } from "next/navigation";
import { CircleMarker, MapContainer, TileLayer, Tooltip } from "react-leaflet";

export type MapListing = { id: string; title: string; lat: number; lng: number; portions: number };

/**
 * ListingMap: MapContainer + TileLayer OSM (dengan atribusi) + marker per listing.
 * Klik marker → detail listing. Pakai lewat ListingMapLazy (tanpa SSR).
 * CircleMarker dipakai supaya tidak butuh file ikon Leaflet.
 */
export function ListingMap({ listings, center }: { listings: MapListing[]; center: { lat: number; lng: number } }) {
  const router = useRouter();
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={13} className="h-[60dvh] min-h-72 w-full rounded-lg">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <CircleMarker
        center={[center.lat, center.lng]}
        radius={7}
        pathOptions={{ color: "#1d4ed8", fillColor: "#3b82f6", fillOpacity: 0.9, weight: 2 }}
      >
        <Tooltip>Lokasi Anda</Tooltip>
      </CircleMarker>
      {listings.map((l) => (
        <CircleMarker
          key={l.id}
          center={[l.lat, l.lng]}
          radius={11}
          pathOptions={{ color: "#047857", fillColor: "#10b981", fillOpacity: 0.85, weight: 2 }}
          eventHandlers={{ click: () => router.push(`/listing/${l.id}`) }}
        >
          <Tooltip direction="top" offset={[0, -8]}>
            {l.title} · {l.portions} porsi
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
