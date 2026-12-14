-- Tutup celah batas 3 klaim aktif (F6.4) saat request paralel.
-- Sebelumnya count(*) klaim aktif tidak mengunci apa pun: penerima dengan 2 klaim aktif yang mengirim
-- 2 klaim ke listing berbeda secara bersamaan bisa lolos keduanya (4 klaim aktif).
-- Sekarang baris profil penerima dikunci (FOR UPDATE) dulu, jadi klaim dari penerima yang sama
-- diproses bergiliran dan hitungan selalu melihat klaim yang sudah di-commit.
-- Tanda tangan, hak akses (grant), dan perilaku lain tidak berubah.

create or replace function public.claim_listing(p_listing_id uuid)
returns table (claim_id uuid, pickup_code text)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_claim uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  -- kunci profil penerima sampai transaksi selesai (sekaligus cek peran)
  perform 1 from public.profiles where id = v_uid and role = 'receiver' for update;
  if not found then raise exception 'not_receiver'; end if;

  if (select count(*) from public.claims where receiver_id = v_uid and status = 'active') >= 3 then
    raise exception 'too_many_active_claims';
  end if;

  -- baris terkunci; klaim kedua yang bersamaan akan menunggu lalu gagal di sini
  update public.listings set status = 'claimed'
   where id = p_listing_id and status = 'available' and expires_at > now();
  if not found then raise exception 'listing_unavailable'; end if;

  v_code := lpad(floor(random() * 10000)::int::text, 4, '0');
  insert into public.claims (listing_id, receiver_id, pickup_code)
  values (p_listing_id, v_uid, v_code)
  returning id into v_claim;

  return query select v_claim, v_code;
end $$;
