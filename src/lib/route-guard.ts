import { HOME_BY_ROLE } from "./constants";

export type GuardRole = keyof typeof HOME_BY_ROLE;

/** Prefix route yang hanya boleh dibuka satu peran. */
const ROLE_AREAS: { prefix: string; role: GuardRole }[] = [
  { prefix: "/donor", role: "donor" },
  { prefix: "/penerima", role: "receiver" },
  { prefix: "/admin", role: "admin" },
];

/** Route yang butuh login tapi semua peran boleh. */
const AUTH_ONLY = ["/profil"];

const inPrefix = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Path ini dijaga (butuh login, mungkin peran tertentu)? Dipakai proxy untuk melewati query profil di halaman publik. */
export function isGuardedPath(pathname: string) {
  return ROLE_AREAS.some((a) => inPrefix(pathname, a.prefix)) || AUTH_ONLY.some((p) => inPrefix(pathname, p));
}

/**
 * Keputusan guard untuk halaman (bukan /api: Route Handler memeriksa sendiri dan membalas JSON).
 * Mengembalikan path tujuan redirect, atau null jika boleh lanjut.
 *  - belum login di area peran / profil → /masuk
 *  - peran salah → beranda perannya
 *  - donor/penerima dengan profil belum lengkap → /profil (admin tidak butuh lokasi)
 */
export function guardRedirect(
  pathname: string,
  user: { role: GuardRole; profileComplete: boolean } | null,
): string | null {
  if (!isGuardedPath(pathname)) return null;
  const area = ROLE_AREAS.find((a) => inPrefix(pathname, a.prefix));
  if (!user) return "/masuk";
  if (!area) return null;
  if (user.role !== area.role) return HOME_BY_ROLE[user.role];
  if (user.role !== "admin" && !user.profileComplete) return "/profil";
  return null;
}
