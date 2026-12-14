/** Profil lengkap = display_name, city, lat, lng terisi (docs/06-api-spec.md #1). */
export function isProfileComplete(p: {
  display_name?: string | null;
  city?: string | null;
  lat?: number | null;
  lng?: number | null;
}) {
  return Boolean(p.display_name?.trim() && p.city?.trim() && p.lat != null && p.lng != null);
}
