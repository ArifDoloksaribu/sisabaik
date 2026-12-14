import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Next.js 16 proxy (pengganti middleware.ts).
 * Saat ini: hanya menyegarkan sesi.
 * TODO(F1.4) Guard peran:
 *   - /donor/*    hanya role donor
 *   - /penerima/* hanya role receiver
 *   - /admin/*    hanya role admin
 *   - belum login → /masuk ; profil belum lengkap (city/lat/lng kosong) → /profil
 *   Ambil role dari tabel profiles (kolom publik) dengan client dari updateSession().
 */
export async function proxy(request: NextRequest) {
  const { response } = await updateSession(request);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
