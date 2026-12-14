-- =========================================================
-- 0. Enum
-- =========================================================
create type public.user_role      as enum ('donor','receiver','admin');
create type public.org_type       as enum ('warung','kantin','katering','toko_roti','restoran',
                                           'panti_asuhan','komunitas','individu','lainnya');
create type public.food_category  as enum ('nasi_lauk','roti_kue','sayur_buah','lauk_saja',
                                           'minuman','camilan','lainnya');
create type public.listing_status as enum ('available','claimed','completed','expired','cancelled');
create type public.claim_status   as enum ('active','completed','cancelled');

-- =========================================================
-- 1. Tabel
-- =========================================================
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  role         public.user_role not null default 'receiver',
  display_name text not null check (char_length(display_name) between 2 and 80),
  org_type     public.org_type not null default 'individu',
  phone        text check (phone is null or phone ~ '^(\+62|0)8[0-9]{7,12}$'),
  address      text check (address is null or char_length(address) <= 200),
  city         text check (city is null or char_length(city) <= 60),
  lat          double precision check (lat is null or lat between -90 and 90),
  lng          double precision check (lng is null or lng between -180 and 180),
  is_verified  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.listings (
  id           uuid primary key default gen_random_uuid(),
  donor_id     uuid not null references public.profiles(id) on delete cascade,
  title        text not null check (char_length(title) between 3 and 80),
  description  text check (description is null or char_length(description) <= 500),
  category     public.food_category not null,
  portions     integer not null check (portions between 1 and 500),
  est_kg       numeric(6,2) not null check (est_kg > 0 and est_kg <= 100),
  photo_path   text,
  ready_at     timestamptz not null default now(),
  expires_at   timestamptz not null,
  address      text not null check (char_length(address) <= 200),
  city         text not null check (char_length(city) <= 60),
  lat          double precision not null check (lat between -90 and 90),
  lng          double precision not null check (lng between -180 and 180),
  safety_check jsonb not null,
  status       public.listing_status not null default 'available',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint listings_window check (expires_at > ready_at and expires_at <= ready_at + interval '24 hours'),
  constraint listings_safety check (
        coalesce((safety_check->>'fresh_today')::boolean, false)
    and coalesce((safety_check->>'covered')::boolean, false)
    and coalesce((safety_check->>'no_spoilage')::boolean, false)
    and coalesce((safety_check->>'allergen_noted')::boolean, false))
);

create table public.claims (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references public.listings(id) on delete cascade,
  receiver_id  uuid not null references public.profiles(id) on delete cascade,
  pickup_code  char(4) not null check (pickup_code ~ '^[0-9]{4}$'),
  status       public.claim_status not null default 'active',
  claimed_at   timestamptz not null default now(),
  completed_at timestamptz,
  actual_kg    numeric(6,2) check (actual_kg is null or (actual_kg > 0 and actual_kg <= 100)),
  cancelled_at timestamptz,
  constraint claims_completed_has_kg check (
    status <> 'completed' or (actual_kg is not null and completed_at is not null))
);

-- =========================================================
-- 2. Index
-- =========================================================
create index listings_status_expires_idx on public.listings (status, expires_at);
create index listings_donor_idx          on public.listings (donor_id, created_at desc);
create index listings_city_idx           on public.listings (city);
create unique index claims_one_live_per_listing on public.claims (listing_id)
  where status in ('active','completed');
create index claims_receiver_idx  on public.claims (receiver_id, status);
create index claims_completed_idx on public.claims (completed_at) where status = 'completed';

-- =========================================================
-- 3. Trigger: updated_at + profil otomatis saat daftar
-- =========================================================
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger listings_touch before update on public.listings
  for each row execute function public.touch_updated_at();

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_role text := coalesce(new.raw_user_meta_data->>'role', 'receiver');
  v_org  text := coalesce(new.raw_user_meta_data->>'org_type', 'individu');
  v_name text := coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
                          split_part(new.email, '@', 1));
begin
  if v_role not in ('donor','receiver') then v_role := 'receiver'; end if;   -- admin tidak bisa daftar sendiri
  if v_org not in (select unnest(enum_range(null::public.org_type))::text) then v_org := 'lainnya'; end if;
  if char_length(v_name) < 2 then v_name := 'Pengguna'; end if;
  insert into public.profiles (id, role, display_name, org_type)
  values (new.id, v_role::public.user_role, left(v_name, 80), v_org::public.org_type);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- 4. Helper
-- =========================================================
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- =========================================================
-- 5. View
-- =========================================================
-- listings + status efektif (expired tanpa cron) + info donor publik
create view public.listings_live with (security_invoker = true) as
select l.id, l.donor_id, l.title, l.description, l.category, l.portions, l.est_kg,
       l.photo_path, l.ready_at, l.expires_at, l.address, l.city, l.lat, l.lng,
       l.safety_check, l.status, l.created_at, l.updated_at,
       case when l.status = 'available' and l.expires_at <= now()
            then 'expired'::public.listing_status else l.status end as effective_status,
       p.display_name as donor_name, p.org_type as donor_org_type
from public.listings l
join public.profiles p on p.id = l.donor_id;

-- Agregat dampak. Sengaja TIDAK security_invoker: hanya angka agregat yang terbuka.
-- (Supabase linter akan memberi peringatan "security definer view"; ini disengaja.)
create view public.impact_daily as
select (c.completed_at at time zone 'Asia/Jakarta')::date as day,
       l.city,
       sum(c.actual_kg)               as total_kg,
       sum(l.portions)                as total_portions,
       count(*)                       as handovers,
       count(distinct l.donor_id)     as donors,
       count(distinct c.receiver_id)  as receivers
from public.claims c
join public.listings l on l.id = c.listing_id
where c.status = 'completed'
group by 1, 2;

create view public.impact_totals as
select coalesce(sum(c.actual_kg), 0)      as total_kg,
       coalesce(sum(l.portions), 0)       as total_portions,
       count(*)                           as handovers,
       count(distinct l.donor_id)         as donors,
       count(distinct c.receiver_id)      as receivers
from public.claims c
join public.listings l on l.id = c.listing_id
where c.status = 'completed';

-- =========================================================
-- 6. RPC (fungsi yang dipanggil API)
-- =========================================================
-- F3.1 listing aktif terdekat
create function public.nearby_listings(p_lat double precision, p_lng double precision,
                                       p_radius_km double precision default 10,
                                       p_limit int default 50)
returns table (id uuid, title text, category public.food_category, portions int, est_kg numeric,
               photo_path text, ready_at timestamptz, expires_at timestamptz, address text,
               city text, lat double precision, lng double precision, donor_name text,
               donor_org_type public.org_type, distance_km double precision)
language sql stable set search_path = '' as $$
  select * from (
    select v.id, v.title, v.category, v.portions, v.est_kg, v.photo_path, v.ready_at, v.expires_at,
           v.address, v.city, v.lat, v.lng, v.donor_name, v.donor_org_type,
           6371 * 2 * asin(sqrt(
             power(sin(radians(v.lat - p_lat) / 2), 2) +
             cos(radians(p_lat)) * cos(radians(v.lat)) *
             power(sin(radians(v.lng - p_lng) / 2), 2))) as distance_km
    from public.listings_live v
    where v.effective_status = 'available'
  ) x
  where x.distance_km <= p_radius_km
  order by x.distance_km, x.expires_at
  limit least(p_limit, 100);
$$;

-- F3.5 klaim atomik
create function public.claim_listing(p_listing_id uuid)
returns table (claim_id uuid, pickup_code text)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_claim uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and role = 'receiver') then
    raise exception 'not_receiver';
  end if;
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

-- F3.6 penerima melihat kodenya
create function public.my_pickup_code(p_claim_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select pickup_code from public.claims
   where id = p_claim_id and receiver_id = auth.uid() and status = 'active';
$$;

-- F4.2 donor menyelesaikan pickup
create function public.complete_pickup(p_claim_id uuid, p_code text, p_actual_kg numeric)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_listing uuid; v_code text; v_status public.claim_status; v_donor uuid;
begin
  select c.listing_id, c.pickup_code, c.status, l.donor_id
    into v_listing, v_code, v_status, v_donor
    from public.claims c join public.listings l on l.id = c.listing_id
   where c.id = p_claim_id
   for update of c;
  if not found then raise exception 'claim_not_found'; end if;
  if v_donor is distinct from v_uid then raise exception 'not_owner'; end if;
  if v_status <> 'active' then raise exception 'claim_not_active'; end if;
  if v_code <> p_code then raise exception 'wrong_code'; end if;
  if p_actual_kg is null or p_actual_kg <= 0 or p_actual_kg > 100 then raise exception 'invalid_kg'; end if;

  update public.claims set status = 'completed', completed_at = now(), actual_kg = p_actual_kg
   where id = p_claim_id;
  update public.listings set status = 'completed' where id = v_listing;
end $$;

-- F4.4 penerima membatalkan klaim
create function public.cancel_claim(p_claim_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_listing uuid;
begin
  update public.claims set status = 'cancelled', cancelled_at = now()
   where id = p_claim_id and receiver_id = auth.uid() and status = 'active'
  returning listing_id into v_listing;
  if v_listing is null then raise exception 'claim_not_active'; end if;
  update public.listings set status = 'available' where id = v_listing and status = 'claimed';
end $$;

-- F1.3 profil lengkap milik sendiri
create function public.get_me() returns setof public.profiles
language sql stable security definer set search_path = '' as $$
  select * from public.profiles where id = auth.uid();
$$;

-- kontak pihak lain dalam klaim aktif (nama + HP)
create function public.claim_contact(p_claim_id uuid)
returns table (display_name text, phone text, address text)
language sql stable security definer set search_path = '' as $$
  select p.display_name, p.phone, p.address
  from public.claims c
  join public.listings l on l.id = c.listing_id
  join public.profiles p on p.id = case when auth.uid() = c.receiver_id then l.donor_id else c.receiver_id end
  where c.id = p_claim_id and c.status = 'active'
    and auth.uid() in (c.receiver_id, l.donor_id);
$$;

-- F1.5 admin memverifikasi penerima
create function public.verify_receiver(p_profile_id uuid, p_verified boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.profiles set is_verified = p_verified where id = p_profile_id and role = 'receiver';
end $$;

-- =========================================================
-- 7. Hak akses (grant) per kolom
-- =========================================================
revoke all on public.profiles, public.listings, public.claims from anon, authenticated;
revoke all on public.listings_live, public.impact_daily, public.impact_totals from anon, authenticated;

-- profiles: kolom publik saja
grant select (id, role, display_name, org_type, city, lat, lng, is_verified, created_at)
  on public.profiles to anon, authenticated;
grant update (display_name, org_type, phone, address, city, lat, lng)
  on public.profiles to authenticated;

-- listings
grant select on public.listings to anon, authenticated;
grant insert (donor_id, title, description, category, portions, est_kg, photo_path, ready_at,
              expires_at, address, city, lat, lng, safety_check)
  on public.listings to authenticated;
grant update (title, description, portions, est_kg, photo_path, expires_at, status)
  on public.listings to authenticated;

-- claims: semua kolom KECUALI pickup_code; tulis hanya lewat RPC
grant select (id, listing_id, receiver_id, status, claimed_at, completed_at, actual_kg, cancelled_at)
  on public.claims to authenticated;

-- view
grant select on public.listings_live to anon, authenticated;
grant select on public.impact_daily, public.impact_totals to anon, authenticated;

-- fungsi: tutup dulu, buka yang perlu
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.nearby_listings(double precision, double precision, double precision, int) to anon, authenticated;
grant execute on function public.claim_listing(uuid)               to authenticated;
grant execute on function public.my_pickup_code(uuid)              to authenticated;
grant execute on function public.complete_pickup(uuid, text, numeric) to authenticated;
grant execute on function public.cancel_claim(uuid)                to authenticated;
grant execute on function public.get_me()                          to authenticated;
grant execute on function public.claim_contact(uuid)               to authenticated;
grant execute on function public.verify_receiver(uuid, boolean)    to authenticated;
grant execute on function public.is_admin()                        to authenticated;

-- =========================================================
-- 8. Row Level Security
-- =========================================================
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.claims   enable row level security;

create policy profiles_read   on public.profiles for select to anon, authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy listings_read on public.listings for select to anon, authenticated using (true);
create policy listings_insert on public.listings for insert to authenticated
  with check (donor_id = auth.uid()
              and exists (select 1 from public.profiles where id = auth.uid() and role = 'donor')
              and status = 'available');
create policy listings_update_own on public.listings for update to authenticated
  using (donor_id = auth.uid() and status = 'available')
  with check (donor_id = auth.uid() and status in ('available','cancelled'));

create policy claims_read on public.claims for select to authenticated
  using (receiver_id = auth.uid()
         or exists (select 1 from public.listings l where l.id = listing_id and l.donor_id = auth.uid())
         or public.is_admin());

-- =========================================================
-- 9. Storage: bucket foto
-- =========================================================
insert into storage.buckets (id, name, public) values ('listing-photos', 'listing-photos', true)
on conflict (id) do nothing;

create policy photos_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'listing-photos');
create policy photos_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
