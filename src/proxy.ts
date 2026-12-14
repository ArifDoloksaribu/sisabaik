import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { guardRedirect, isGuardedPath, type GuardRole } from "@/lib/route-guard";
import { isProfileComplete } from "@/lib/profile";

/**
 * Next.js 16 proxy (pengganti middleware.ts).
 * 1. Menyegarkan sesi Supabase di setiap request.
 * 2. Guard peran untuk halaman (F1.4), aturan di src/lib/route-guard.ts:
 *    /donor/* hanya donor, /penerima/* hanya receiver, /admin/* hanya admin,
 *    belum login → /masuk, profil belum lengkap (city/lat/lng kosong) → /profil.
 *    /api/* tidak di-redirect: Route Handler membalas 401/403 JSON sendiri.
 */
export async function proxy(request: NextRequest) {
  const { response, user, supabase } = await updateSession(request);
  const { pathname } = request.nextUrl;
  // /api/* membalas 401/403 sendiri; halaman publik tidak perlu query profil (hemat satu round-trip per request).
  if (pathname.startsWith("/api/") || !isGuardedPath(pathname)) return response;

  let guardUser: { role: GuardRole; profileComplete: boolean } | null = null;
  if (user) {
    // Kolom publik profiles (boleh dibaca anon/authenticated lewat grant kolom).
    const { data } = await supabase
      .from("profiles")
      .select("role, display_name, city, lat, lng")
      .eq("id", user.id)
      .maybeSingle<{ role: GuardRole; display_name: string; city: string | null; lat: number | null; lng: number | null }>();
    guardUser = data ? { role: data.role, profileComplete: isProfileComplete(data) } : null;
  }

  const target = guardRedirect(pathname, guardUser);
  if (!target || target === pathname) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Bawa cookie sesi yang baru disegarkan supaya tidak hilang saat redirect.
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
