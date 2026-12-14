-- Hak akses untuk service_role (dipakai HANYA oleh scripts/seed.ts di laptop, tidak pernah di src/ atau Vercel).
--
-- Alasan: proyek Supabase baru tidak lagi otomatis memberi hak tabel schema public ke service_role,
-- dan 20261214000000_init.sql hanya memberi hak ke anon/authenticated. Akibatnya seed (I5) gagal:
-- "permission denied for table profiles". service_role tetap melewati RLS seperti biasa.
-- Tidak mengubah hak anon/authenticated sama sekali.

grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles, public.listings, public.claims to service_role;
grant select on public.listings_live, public.impact_daily, public.impact_totals to service_role;
grant execute on all functions in schema public to service_role;
