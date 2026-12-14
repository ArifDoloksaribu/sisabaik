"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";

type LatLng = { lat: number; lng: number };

/** Klik peta → onPick(lat, lng). */
function ClickHandler({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

/** Geser peta ke titik terpilih saat berubah dari luar (mis. GPS). */
function FollowPoint({ point }: { point: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.setView([point.lat, point.lng], Math.max(map.getZoom(), 15));
  }, [map, point]);
  return null;
}

/**
 * Peta Leaflet untuk memilih lokasi. Hanya untuk browser: impor lewat LocationPicker (next/dynamic, ssr: false).
 * Marker memakai CircleMarker supaya tidak butuh file ikon Leaflet.
 */
export function LocationMap({ value, onPick, center }: { value: LatLng | null; onPick: (p: LatLng) => void; center: LatLng }) {
  const start = value ?? center;
  return (
    <MapContainer center={[start.lat, start.lng]} zoom={value ? 15 : 12} className="h-64 w-full rounded-lg" scrollWheelZoom={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onPick={onPick} />
      <FollowPoint point={value} />
      {value && <CircleMarker center={[value.lat, value.lng]} radius={10} pathOptions={{ color: "#047857", fillOpacity: 0.6 }} />}
    </MapContainer>
  );
}
