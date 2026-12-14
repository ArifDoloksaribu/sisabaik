import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents dimatikan dengan sengaja: dengan nilai true, setiap cookies()/params di luar <Suspense>
  // menggagalkan build. Supabase SSR membaca cookie di hampir semua halaman. Lihat docs/decisions.md.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
