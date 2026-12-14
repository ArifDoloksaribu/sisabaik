/**
 * I5 Seed data demo. Jalankan lokal saja (Node 24, tanpa tsx):
 *   node --env-file=.env.local scripts/seed.ts
 * Spesifikasi: docs/05-database-setup.md bagian "Seed data (I5)".
 *
 * - Pakai SUPABASE_SERVICE_ROLE_KEY dari .env.local (JANGAN di Vercel / src/).
 * - 5 donor, 4 penerima (2 panti terverifikasi), 20 listing, 12 serah terima completed dalam 14 hari.
 * - Bisa dijalankan ulang: semua akun @sisabaik.demo dihapus dulu (cascade ke profil, listing, klaim).
 * - Semua data ditandai demo: email @sisabaik.demo, nama berakhiran "(demo)", deskripsi "[demo] …".
 * - Password akun demo: SEED_PASSWORD di .env.local, atau bawaan di bawah (akun demo untuk juri, ditulis di README).
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Butuh NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local");
  process.exit(2);
}
const PASSWORD = process.env.SEED_PASSWORD || "DemoSisaBaik2026";
const DOMAIN = "sisabaik.demo";
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

// PRNG deterministik supaya hasil seed sama setiap kali dijalankan.
let s = 20261218;
const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
const between = (a: number, b: number) => a + rand() * (b - a);
const round2 = (n: number) => Math.round(n * 100) / 100;
const code4 = () => String(Math.floor(rand() * 10000)).padStart(4, "0");

const HOUR = 3600_000;
const now = Date.now();
/** Jam WIB `h:m` pada `daysAgo` hari lalu → ISO UTC. */
function wibAt(daysAgo: number, h: number, m = 0) {
  const wibNow = new Date(now + 7 * HOUR);
  const d = Date.UTC(wibNow.getUTCFullYear(), wibNow.getUTCMonth(), wibNow.getUTCDate() - daysAgo, h, m);
  return new Date(d - 7 * HOUR).toISOString();
}

const SAFE = { fresh_today: true, covered: true, no_spoilage: true, allergen_noted: true };
const CITY = "Bandung";

const DONORS = [
  { key: "warung", name: "Warung Bu Sri (demo)", org: "warung", address: "Jl. Dipatiukur No. 35", lat: -6.8915, lng: 107.6157, phone: "081200000101" },
  { key: "kantin", name: "Kantin Teknik (demo)", org: "kantin", address: "Jl. Ganesa No. 10", lat: -6.8932, lng: 107.6105, phone: "081200000102" },
  { key: "katering", name: "Katering Sehati (demo)", org: "katering", address: "Jl. Tubagus Ismail No. 12", lat: -6.8862, lng: 107.6208, phone: "081200000103" },
  { key: "roti", name: "Toko Roti Mentari (demo)", org: "toko_roti", address: "Jl. Cihampelas No. 88", lat: -6.8994, lng: 107.6047, phone: "081200000104" },
  { key: "resto", name: "Resto Sunda Rasa (demo)", org: "restoran", address: "Jl. Dago No. 120", lat: -6.8851, lng: 107.6135, phone: "081200000105" },
] as const;

const RECEIVERS = [
  { key: "panti1", name: "Panti Asuhan Al-Ikhlas (demo)", org: "panti_asuhan", address: "Jl. Sekeloa No. 7", lat: -6.8889, lng: 107.6182, phone: "081200000201", verified: true },
  { key: "panti2", name: "Panti Asuhan Kasih Bunda (demo)", org: "panti_asuhan", address: "Jl. Taman Sari No. 51", lat: -6.8971, lng: 107.6082, phone: "081200000202", verified: true },
  { key: "komunitas", name: "Komunitas Berbagi Nasi (demo)", org: "komunitas", address: "Jl. Coblong No. 3", lat: -6.8878, lng: 107.6155, phone: "081200000203", verified: false },
  { key: "individu", name: "Rina, relawan (demo)", org: "individu", address: "Jl. Cisitu Lama No. 20", lat: -6.8806, lng: 107.6112, phone: "081200000204", verified: false },
] as const;

const FOODS = [
  { title: "Nasi bungkus ayam goreng", category: "nasi_lauk", kg: [2.5, 4.5] },
  { title: "Nasi rames sayur + tempe", category: "nasi_lauk", kg: [2, 4] },
  { title: "Roti manis dan roti tawar", category: "roti_kue", kg: [1.5, 3] },
  { title: "Kue basah campur", category: "roti_kue", kg: [1.5, 2.5] },
  { title: "Sayur sop dan tumis kangkung", category: "sayur_buah", kg: [2, 4] },
  { title: "Ayam bakar dan tahu", category: "lauk_saja", kg: [2, 3.5] },
  { title: "Nasi kotak sisa acara", category: "nasi_lauk", kg: [3.5, 6] },
  { title: "Gorengan dan pisang goreng", category: "camilan", kg: [1.5, 2.5] },
] as const;

async function deleteOldDemoUsers() {
  let removed = 0;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    for (const u of data.users) {
      if (u.email?.endsWith(`@${DOMAIN}`)) {
        const { error: delErr } = await admin.auth.admin.deleteUser(u.id);
        if (delErr) throw delErr;
        removed++;
      }
    }
    if (data.users.length < 200) break;
  }
  return removed;
}

async function createAccount(
  email: string,
  meta: { role: "donor" | "receiver"; display_name: string; org_type: string },
  profile: { phone: string; address: string; lat: number; lng: number; is_verified?: boolean },
) {
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: meta });
  if (error || !data.user) throw new Error(`createUser ${email}: ${error?.message}`);
  const { error: upErr } = await admin
    .from("profiles")
    .update({ ...profile, city: CITY, is_verified: profile.is_verified ?? false })
    .eq("id", data.user.id);
  if (upErr) throw new Error(`profil ${email}: ${upErr.message}`);
  return data.user.id;
}

async function main() {
  console.log(`Seed demo ke ${new URL(url!).host}`);
  console.log(`Hapus akun demo lama: ${await deleteOldDemoUsers()}`);

  const donorIds: string[] = [];
  for (const d of DONORS) {
    donorIds.push(
      await createAccount(
        `donor.${d.key}@${DOMAIN}`,
        { role: "donor", display_name: d.name, org_type: d.org },
        { phone: d.phone, address: d.address, lat: d.lat, lng: d.lng },
      ),
    );
  }
  const receiverIds: string[] = [];
  for (const r of RECEIVERS) {
    receiverIds.push(
      await createAccount(
        `penerima.${r.key}@${DOMAIN}`,
        { role: "receiver", display_name: r.name, org_type: r.org },
        { phone: r.phone, address: r.address, lat: r.lat, lng: r.lng, is_verified: r.verified },
      ),
    );
  }

  type Plan = { kind: "completed" | "available" | "expired" | "cancelled"; daysAgo?: number };
  const plans: Plan[] = [
    ...[13, 12, 11, 9, 8, 7, 6, 4, 3, 2, 1, 1].map((daysAgo) => ({ kind: "completed" as const, daysAgo })),
    ...Array.from({ length: 5 }, () => ({ kind: "available" as const })),
    { kind: "expired", daysAgo: 1 },
    { kind: "expired", daysAgo: 0 },
    { kind: "cancelled", daysAgo: 5 },
  ];

  let completedKg = 0;
  let i = 0;
  for (const plan of plans) {
    const donorIdx = i % DONORS.length;
    const donor = DONORS[donorIdx];
    const food = pick(FOODS);
    const est = round2(between(food.kg[0], food.kg[1]));
    const portions = Math.max(3, Math.round(est * between(3.5, 5)));

    let ready: string;
    let expires: string;
    if (plan.kind === "available") {
      ready = new Date(now - 30 * 60_000).toISOString();
      expires = new Date(now + (2 + (i % 5)) * HOUR).toISOString();
    } else if (plan.kind === "expired" && plan.daysAgo === 0) {
      // Kedaluwarsa hari ini: siap 6 jam lalu, batas 1 jam lalu.
      ready = new Date(now - 6 * HOUR).toISOString();
      expires = new Date(now - 1 * HOUR).toISOString();
    } else {
      ready = wibAt(plan.daysAgo!, 17 + Math.floor(rand() * 3), pick([0, 15, 30, 45]));
      expires = new Date(Date.parse(ready) + 3 * HOUR).toISOString();
    }

    const { data: listing, error } = await admin
      .from("listings")
      .insert({
        donor_id: donorIds[donorIdx],
        title: food.title,
        description: "[demo] Data simulasi untuk demo SisaBaik, bukan makanan sungguhan.",
        category: food.category,
        portions,
        est_kg: est,
        ready_at: ready,
        expires_at: expires,
        address: donor.address,
        city: CITY,
        lat: donor.lat,
        lng: donor.lng,
        safety_check: SAFE,
        status: plan.kind === "completed" ? "completed" : plan.kind === "cancelled" ? "cancelled" : "available",
        created_at: plan.kind === "available" ? new Date(now - 40 * 60_000).toISOString() : new Date(Date.parse(ready) - 20 * 60_000).toISOString(),
      })
      .select("id")
      .single();
    if (error) throw new Error(`listing #${i}: ${error.message}`);

    if (plan.kind === "completed") {
      const claimedAt = Date.parse(ready) + between(10, 60) * 60_000;
      const completedAt = claimedAt + between(30, 100) * 60_000;
      const actual = round2(Math.min(100, est * between(0.8, 1.15)));
      completedKg += actual;
      const { error: cErr } = await admin.from("claims").insert({
        listing_id: listing.id,
        receiver_id: receiverIds[i % RECEIVERS.length],
        pickup_code: code4(),
        status: "completed",
        claimed_at: new Date(claimedAt).toISOString(),
        completed_at: new Date(Math.min(completedAt, now - 5 * 60_000)).toISOString(),
        actual_kg: actual,
      });
      if (cErr) throw new Error(`klaim #${i}: ${cErr.message}`);
    }
    i++;
  }

  const { data: totals } = await admin.from("impact_totals").select("*").single();
  console.log(`Selesai: ${DONORS.length} donor, ${RECEIVERS.length} penerima, ${plans.length} listing, 12 serah terima (${round2(completedKg)} kg demo).`);
  console.log("impact_totals sekarang (termasuk data non-demo):", totals);
  console.log(`Akun demo: donor.warung@${DOMAIN} / penerima.panti1@${DOMAIN} (password dari SEED_PASSWORD atau bawaan).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
