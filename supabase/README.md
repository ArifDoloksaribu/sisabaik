# Supabase

- `migrations/20261214000000_init.sql` = SQL dari `docs/05-database-setup.md` (sama persis). Jalankan sekali di SQL Editor atau `npx supabase db push`.
- Perubahan skema berikutnya: file migrasi baru, jangan edit file lama yang sudah dijalankan.
- Setelah migrasi: `npm run db:types`.
- Tes RLS manual: tabel 10 tes di `docs/05-database-setup.md`.
- Akun admin: lihat bagian "Membuat akun admin" di docs/05.
