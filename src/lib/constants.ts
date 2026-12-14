/** Label Bahasa Indonesia untuk enum di docs/02-erd.html. */
export const CATEGORY_LABEL = {
  nasi_lauk: "Nasi & lauk",
  roti_kue: "Roti & kue",
  sayur_buah: "Sayur & buah",
  lauk_saja: "Lauk saja",
  minuman: "Minuman",
  camilan: "Camilan",
  lainnya: "Lainnya",
} as const;

export const ORG_TYPE_LABEL = {
  warung: "Warung",
  kantin: "Kantin",
  katering: "Katering",
  toko_roti: "Toko roti",
  restoran: "Restoran",
  panti_asuhan: "Panti asuhan",
  komunitas: "Komunitas",
  individu: "Individu",
  lainnya: "Lainnya",
} as const;

export const LISTING_STATUS_LABEL = {
  available: "Tersedia",
  claimed: "Diklaim",
  completed: "Selesai",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
} as const;

export const SAFETY_ITEMS = [
  { key: "fresh_today", label: "Dimasak/dibuat hari ini" },
  { key: "covered", label: "Tertutup dan bersih" },
  { key: "no_spoilage", label: "Tidak basi, berbau, atau berlendir" },
  { key: "allergen_noted", label: "Alergen (kacang, udang, dll.) sudah ditulis di deskripsi" },
] as const;

export const MAX_ACTIVE_CLAIMS = 3;
export const PHOTO_BUCKET = "listing-photos";
export const TIMEZONE = "Asia/Jakarta";

export const ROLE_LABEL = {
  donor: "Donor",
  receiver: "Penerima",
  admin: "Admin",
} as const;

/** Tipe organisasi yang ditawarkan saat daftar, per peran. */
export const ORG_TYPES_BY_ROLE = {
  donor: ["warung", "kantin", "katering", "toko_roti", "restoran", "individu", "lainnya"],
  receiver: ["panti_asuhan", "komunitas", "individu", "lainnya"],
} as const;

/** Halaman awal setelah masuk, per peran. */
export const HOME_BY_ROLE = {
  donor: "/donor/listing",
  receiver: "/penerima/cari",
  admin: "/admin/verifikasi",
} as const;

export const CLAIM_STATUS_LABEL = {
  active: "Aktif",
  completed: "Selesai",
  cancelled: "Dibatalkan",
} as const;

/** kg aktual di atas kelipatan ini dari est_kg butuh konfirmasi (F4.3). */
export const UNUSUAL_KG_FACTOR = 3;
