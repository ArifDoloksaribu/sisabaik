/**
 * TODO(I5) Seed data demo. Jalankan lokal saja: `npx tsx scripts/seed.ts`.
 * Spesifikasi: docs/05-database-setup.md bagian "Seed data (I5)".
 *
 * - Pakai SUPABASE_SERVICE_ROLE_KEY dari .env.local (JANGAN di Vercel / src/).
 * - 5 donor, 4 penerima (2 panti terverifikasi), 20 listing, 12 serah terima completed dalam 14 hari.
 * - Buat user lewat auth.admin.createUser dengan user_metadata {role, display_name, org_type}.
 * - Tandai data sebagai demo (mis. deskripsi "[demo]").
 */
export {};
