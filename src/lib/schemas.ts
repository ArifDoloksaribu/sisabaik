import { z } from "zod";

/** Skema bersama form + API. Sumber: docs/06-api-spec.md bagian "Skema zod bersama". */

export const Category = z.enum(["nasi_lauk", "roti_kue", "sayur_buah", "lauk_saja", "minuman", "camilan", "lainnya"]);
export const OrgType = z.enum([
  "warung", "kantin", "katering", "toko_roti", "restoran", "panti_asuhan", "komunitas", "individu", "lainnya",
]);
export const Role = z.enum(["donor", "receiver"]);

export const SafetyCheck = z.object({
  fresh_today: z.literal(true),
  covered: z.literal(true),
  no_spoilage: z.literal(true),
  allergen_noted: z.literal(true),
});

export const ListingCreate = z
  .object({
    title: z.string().trim().min(3).max(80),
    description: z.string().trim().max(500).optional(),
    category: Category,
    portions: z.number().int().min(1).max(500),
    est_kg: z.number().positive().max(100),
    photo_path: z.string().max(200).optional(),
    ready_at: z.iso.datetime(),
    expires_at: z.iso.datetime(),
    address: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(60),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    safety_check: SafetyCheck,
  })
  .refine(
    (v) => {
      const r = Date.parse(v.ready_at);
      const e = Date.parse(v.expires_at);
      return e > r && e - r <= 24 * 3600 * 1000;
    },
    { path: ["expires_at"], message: "Batas harus setelah jam siap dan maksimal 24 jam" },
  );

export const ListingUpdate = z.union([
  z.object({ status: z.literal("cancelled") }),
  z
    .object({
      title: z.string().trim().min(3).max(80),
      description: z.string().trim().max(500),
      portions: z.number().int().min(1).max(500),
      est_kg: z.number().positive().max(100),
      expires_at: z.iso.datetime(),
      photo_path: z.string().max(200),
    })
    .partial(),
]);

export const NearbyQuery = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius_km: z.coerce.number().positive().max(50).default(10),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const ProfileUpdate = z
  .object({
    display_name: z.string().trim().min(2).max(80),
    org_type: OrgType,
    phone: z.string().regex(/^(\+62|0)8\d{7,12}$/, "Format 08xx atau +628xx"),
    address: z.string().trim().max(200),
    city: z.string().trim().max(60),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  })
  .partial();

export const CompletePickup = z.object({
  code: z.string().regex(/^\d{4}$/, "Kode harus 4 digit"),
  actual_kg: z.number().positive().max(100),
  confirm_unusual_kg: z.boolean().optional(),
});

export const ImpactQuery = z.object({
  days: z.coerce.number().int().min(1).max(90).default(14),
  city: z.string().trim().max(60).optional(),
  mine: z.enum(["1"]).optional(),
});

export type ListingCreateInput = z.infer<typeof ListingCreate>;
export type ProfileUpdateInput = z.infer<typeof ProfileUpdate>;
export type CompletePickupInput = z.infer<typeof CompletePickup>;

/** Form masuk (L2 /masuk). Dipakai juga sebagai dasar form daftar (F1.2). */
export const SignIn = z.object({
  email: z.email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});
export type SignInInput = z.infer<typeof SignIn>;
