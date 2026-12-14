/**
 * Uji RLS F6.2 (docs/05-database-setup.md, "Uji RLS"): tes #1–#8 dan #10 (+ #8b: batas klaim saat paralel).
 * Hanya memakai ANON key + login akun tes biasa, jadi persis seperti klien aplikasi.
 * TIDAK memakai service role.
 *
 * Jalankan (Node 24, type stripping bawaan):
 *   RLS_DONOR_A=... RLS_DONOR_B=... RLS_RECEIVER=... RLS_RECEIVER_B=... RLS_PASSWORD=... \
 *   node --env-file=.env.local scripts/rls-check.ts
 *
 * Efek samping: membuat listing berjudul "[TES RLS] ..." dan klaim uji, lalu membatalkan semuanya
 * (status cancelled), jadi tidak muncul di daftar penerima dan tidak menambah angka dampak.
 * Kedua akun penerima sebaiknya tanpa klaim aktif sebelum tes (klaim aktif lama ikut dibatalkan di akhir).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const { RLS_DONOR_A, RLS_DONOR_B, RLS_RECEIVER, RLS_RECEIVER_B, RLS_PASSWORD } = process.env;
if (!url || !anonKey || !RLS_DONOR_A || !RLS_DONOR_B || !RLS_RECEIVER || !RLS_RECEIVER_B || !RLS_PASSWORD) {
  console.error("Butuh NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, RLS_DONOR_A, RLS_DONOR_B, RLS_RECEIVER, RLS_RECEIVER_B, RLS_PASSWORD");
  process.exit(2);
}

const newClient = () => createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

async function signIn(email: string) {
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password: RLS_PASSWORD! });
  if (error || !data.user) throw new Error(`Gagal login ${email}: ${error?.message}`);
  return { client, id: data.user.id };
}

function listingFor(donorId: string, label: string) {
  const now = Date.now();
  return {
    donor_id: donorId,
    title: `[TES RLS] ${label}`,
    description: "Data uji RLS otomatis, bukan makanan sungguhan.",
    category: "lainnya",
    portions: 1,
    est_kg: 0.5,
    ready_at: new Date(now).toISOString(),
    expires_at: new Date(now + 3600_000).toISOString(),
    address: "Alamat uji",
    city: "Bandung",
    lat: -6.9,
    lng: 107.6,
    safety_check: { fresh_today: true, covered: true, no_spoilage: true, allergen_noted: true },
  };
}

async function createListing(client: SupabaseClient, donorId: string, label: string) {
  const { data, error } = await client.from("listings").insert(listingFor(donorId, label)).select("id").single();
  if (error) throw new Error(`Setup gagal (insert listing ${label}): ${error.message}`);
  return data.id as string;
}

type Result = { no: number; name: string; pass: boolean; detail: string };
const results: Result[] = [];
const record = (no: number, name: string, pass: boolean, detail: string) => results.push({ no, name, pass, detail });
const isDenied = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42501" || /permission denied|row-level security/i.test(e.message ?? ""));

const anon = newClient();
const donorA = await signIn(RLS_DONOR_A);
const donorB = await signIn(RLS_DONOR_B);
const receiver = await signIn(RLS_RECEIVER);
const receiverB = await signIn(RLS_RECEIVER_B);

const claim = (client: SupabaseClient, listingId: string) => client.rpc("claim_listing", { p_listing_id: listingId });
const extra: string[] = []; // listing tambahan untuk #7, #8, #8b (milik donor A)
const newListing = async (label: string) => {
  const id = await createListing(donorA.client, donorA.id, label);
  extra.push(id);
  return id;
};
async function cancelActiveClaims(client: SupabaseClient, receiverId: string) {
  const { data } = await client.from("claims").select("id").eq("receiver_id", receiverId).eq("status", "active");
  for (const c of data ?? []) await client.rpc("cancel_claim", { p_claim_id: c.id });
}

const listingA = await createListing(donorA.client, donorA.id, "donor A");
const listingB = await createListing(donorB.client, donorB.id, "donor B");

try {
  // 1. anon boleh membaca listings_live
  {
    const { data, error } = await anon.from("listings_live").select("*").limit(5);
    record(1, "anon select listings_live → berhasil", !error && Array.isArray(data), error ? error.message : `${data?.length} baris`);
  }
  // 2. anon tidak boleh membaca profiles.phone
  {
    const { error } = await anon.from("profiles").select("phone").limit(1);
    record(2, "anon select phone from profiles → permission denied", isDenied(error), error?.message ?? "TIDAK ADA ERROR");
  }
  // 3. penerima tidak boleh insert listing
  {
    const { error } = await receiver.client.from("listings").insert(listingFor(receiver.id, "penerima"));
    record(3, "penerima insert listings → ditolak", isDenied(error), error?.message ?? "TIDAK ADA ERROR (listing terbuat!)");
  }
  // 4. donor A tidak bisa mengubah listing donor B
  {
    const { data, error } = await donorA.client
      .from("listings")
      .update({ title: "x" })
      .eq("donor_id", donorB.id)
      .select("id");
    const { data: check } = await anon.from("listings").select("title").eq("id", listingB).single();
    const pass = !error && (data?.length ?? 0) === 0 && check?.title === "[TES RLS] donor B";
    record(4, "donor A update listing donor B → 0 baris", pass, error?.message ?? `${data?.length ?? 0} baris berubah; judul B: ${check?.title}`);
  }
  // 5. donor tidak boleh membaca pickup_code
  {
    const { error } = await donorA.client.from("claims").select("pickup_code").limit(1);
    record(5, "donor select pickup_code from claims → permission denied", isDenied(error), error?.message ?? "TIDAK ADA ERROR");
  }
  // 6. donor tidak boleh set status completed langsung
  {
    const { data, error } = await donorA.client.from("listings").update({ status: "completed" }).eq("id", listingA).select("id");
    const { data: check } = await anon.from("listings").select("status").eq("id", listingA).single();
    const pass = (isDenied(error) || (data?.length ?? 0) === 0) && check?.status === "available";
    record(6, "donor update status='completed' → ditolak with check", pass, error?.message ?? `${data?.length ?? 0} baris; status: ${check?.status}`);
  }
  // 10. penerima tidak boleh menaikkan peran sendiri
  {
    const { error } = await receiver.client.from("profiles").update({ role: "admin" }).eq("id", receiver.id);
    const { data: check } = await anon.from("profiles").select("role").eq("id", receiver.id).single();
    record(10, "penerima update profiles set role='admin' → permission denied", isDenied(error) && check?.role === "receiver", error?.message ?? `TIDAK ADA ERROR; role: ${check?.role}`);
  }
  // 7. dua penerima mengklaim listing yang sama secara bersamaan → tepat satu sukses
  {
    const id = await newListing("rebutan #7");
    const [a, b] = await Promise.all([claim(receiver.client, id), claim(receiverB.client, id)]);
    const ok = [a, b].filter((r) => !r.error).length;
    const loser = [a, b].find((r) => r.error)?.error;
    const pass = ok === 1 && /listing_unavailable/.test(loser?.message ?? "");
    record(7, "2 penerima rpc('claim_listing') bersamaan → satu sukses, satu listing_unavailable", pass, `${ok} sukses; error: ${loser?.message ?? "-"}`);
    await cancelActiveClaims(receiver.client, receiver.id);
    await cancelActiveClaims(receiverB.client, receiverB.id);
  }
  // 8. klaim ke-4 saat sudah 3 aktif → too_many_active_claims
  {
    const ids = [await newListing("batas #8-1"), await newListing("batas #8-2"), await newListing("batas #8-3"), await newListing("batas #8-4")];
    const firstThree = [];
    for (const id of ids.slice(0, 3)) firstThree.push(await claim(receiver.client, id));
    const fourth = await claim(receiver.client, ids[3]);
    const setupOk = firstThree.every((r) => !r.error);
    const pass = setupOk && /too_many_active_claims/.test(fourth.error?.message ?? "");
    record(8, "klaim ke-4 saat 3 aktif → too_many_active_claims", pass, setupOk ? (fourth.error?.message ?? "TIDAK ADA ERROR (klaim ke-4 lolos!)") : `setup gagal: ${firstThree.find((r) => r.error)?.error?.message}`);
    await cancelActiveClaims(receiver.client, receiver.id);
  }
  // 8b. punya 2 klaim aktif, lalu 2 klaim paralel ke listing berbeda → maksimal 3 aktif (migrasi 20261219000000).
  // Race tidak muncul tiap kali, jadi diulang beberapa putaran; lolos hanya jika semua putaran aman.
  {
    const ROUNDS = 5;
    const rounds: string[] = [];
    let allOk = true;
    for (let round = 1; round <= ROUNDS; round++) {
      const ids = await Promise.all([1, 2, 3, 4].map((n) => newListing(`paralel #8b-${round}-${n}`)));
      for (const id of ids.slice(0, 2)) await claim(receiverB.client, id);
      const parallel = await Promise.all(ids.slice(2).map((id) => claim(receiverB.client, id)));
      const { count } = await receiverB.client
        .from("claims")
        .select("id", { count: "exact", head: true })
        .eq("receiver_id", receiverB.id)
        .eq("status", "active");
      const ok = parallel.filter((r) => !r.error).length;
      if (!(count === 3 && ok === 1)) allOk = false;
      rounds.push(`${count}`);
      await cancelActiveClaims(receiverB.client, receiverB.id);
    }
    record(8.5, `2 klaim paralel saat 2 aktif → tetap maksimal 3 aktif (${ROUNDS} putaran)`, allOk, `klaim aktif per putaran: ${rounds.join(", ")}`);
  }
} finally {
  // Bersihkan: batalkan klaim uji (listing kembali available), lalu batalkan semua listing uji.
  await cancelActiveClaims(receiver.client, receiver.id);
  await cancelActiveClaims(receiverB.client, receiverB.id);
  await donorA.client.from("listings").update({ status: "cancelled" }).in("id", [listingA, ...extra]);
  await donorB.client.from("listings").update({ status: "cancelled" }).eq("id", listingB);
}

results.sort((a, b) => a.no - b.no);
for (const r of results) console.log(`${r.pass ? "LOLOS" : "GAGAL"}  #${r.no === 8.5 ? "8b" : r.no}  ${r.name}\n        ${r.detail}`);
const failed = results.filter((r) => !r.pass).length;
console.log(failed ? `\n${failed} tes GAGAL` : `\nSemua ${results.length} tes lolos`);
process.exit(failed ? 1 : 0);
