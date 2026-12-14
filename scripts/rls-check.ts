/**
 * Uji RLS F6.2 (docs/05-database-setup.md, "Uji RLS"): tes #1–#6 dan #10.
 * Hanya memakai ANON key + login akun tes biasa, jadi persis seperti klien aplikasi.
 * TIDAK memakai service role.
 *
 * Jalankan (Node 24, type stripping bawaan):
 *   RLS_DONOR_A=... RLS_DONOR_B=... RLS_RECEIVER=... RLS_PASSWORD=... \
 *   node --env-file=.env.local scripts/rls-check.ts
 *
 * Efek samping: membuat 2 listing berjudul "[TES RLS] ..." (satu per donor) lalu membatalkannya
 * (status cancelled), jadi tidak muncul di daftar penerima.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const { RLS_DONOR_A, RLS_DONOR_B, RLS_RECEIVER, RLS_PASSWORD } = process.env;
if (!url || !anonKey || !RLS_DONOR_A || !RLS_DONOR_B || !RLS_RECEIVER || !RLS_PASSWORD) {
  console.error("Butuh NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, RLS_DONOR_A, RLS_DONOR_B, RLS_RECEIVER, RLS_PASSWORD");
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
} finally {
  // Bersihkan: batalkan listing uji supaya tidak tampil ke penerima.
  await donorA.client.from("listings").update({ status: "cancelled" }).eq("id", listingA);
  await donorB.client.from("listings").update({ status: "cancelled" }).eq("id", listingB);
}

for (const r of results) console.log(`${r.pass ? "LOLOS" : "GAGAL"}  #${r.no}  ${r.name}\n        ${r.detail}`);
const failed = results.filter((r) => !r.pass).length;
console.log(failed ? `\n${failed} tes GAGAL` : `\nSemua ${results.length} tes lolos`);
process.exit(failed ? 1 : 0);
