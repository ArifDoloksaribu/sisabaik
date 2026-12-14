"use client";

import dynamic from "next/dynamic";

/** Peta hanya dimuat di browser (Leaflet butuh window). Pakai komponen ini, bukan ListingMap langsung. */
export const ListingMapLazy = dynamic(() => import("./ListingMap").then((m) => m.ListingMap), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-lg bg-gray-100" />,
});
