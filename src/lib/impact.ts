import type { SupabaseClient } from "@supabase/supabase-js";
import { TIMEZONE } from "./constants";

export type ImpactTotals = { total_kg: number; total_portions: number; handovers: number; donors: number; receivers: number };
export type ImpactDay = { day: string; total_kg: number; total_portions: number; handovers: number };

const num = (v: unknown) => Number(v ?? 0);
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Tanggal WIB "YYYY-MM-DD" untuk sebuah waktu. */
export function wibDate(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Daftar `days` tanggal WIB terakhir (terlama dulu), berakhir hari ini. */
export function lastWibDays(days: number, now: Date = new Date()) {
  return Array.from({ length: days }, (_, i) => wibDate(new Date(now.getTime() - (days - 1 - i) * 86400000)));
}

/** Gabungkan baris impact_daily (per hari & kota) jadi satu baris per hari, hari kosong diisi nol. */
export function fillDaily(rows: { day: string; total_kg: unknown; total_portions: unknown; handovers: unknown }[], days: string[]) {
  const byDay = new Map<string, ImpactDay>(days.map((day) => [day, { day, total_kg: 0, total_portions: 0, handovers: 0 }]));
  for (const r of rows) {
    const d = byDay.get(r.day);
    if (!d) continue;
    d.total_kg = round2(d.total_kg + num(r.total_kg));
    d.total_portions += num(r.total_portions);
    d.handovers += num(r.handovers);
  }
  return days.map((day) => byDay.get(day)!);
}

/** Total seluruh waktu dari view impact_totals (F5.2). */
export async function fetchImpactTotals(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("impact_totals").select("*").maybeSingle();
  if (error) return { error };
  const totals: ImpactTotals = {
    total_kg: round2(num(data?.total_kg)),
    total_portions: num(data?.total_portions),
    handovers: num(data?.handovers),
    donors: num(data?.donors),
    receivers: num(data?.receivers),
  };
  return { totals };
}

/**
 * #14 dampak: totals (seluruh waktu; per kota jika `city`) + daily `days` hari terakhir (WIB, nol diisi).
 * Catatan: donor/penerima per kota dijumlah per hari, jadi bisa lebih besar dari jumlah unik (perkiraan atas).
 */
export async function fetchImpact(supabase: SupabaseClient, q: { days: number; city?: string }, now: Date = new Date()) {
  const days = lastWibDays(q.days, now);
  let dailyQuery = supabase.from("impact_daily").select("day, city, total_kg, total_portions, handovers, donors, receivers").gte("day", days[0]);
  if (q.city) dailyQuery = dailyQuery.ilike("city", q.city);
  const { data: dailyRows, error } = await dailyQuery;
  if (error) return { error };

  let totals: ImpactTotals;
  if (q.city) {
    const { data: cityRows, error: cityErr } = await supabase
      .from("impact_daily")
      .select("total_kg, total_portions, handovers, donors, receivers")
      .ilike("city", q.city);
    if (cityErr) return { error: cityErr };
    totals = (cityRows ?? []).reduce<ImpactTotals>(
      (t, r) => ({
        total_kg: round2(t.total_kg + num(r.total_kg)),
        total_portions: t.total_portions + num(r.total_portions),
        handovers: t.handovers + num(r.handovers),
        donors: t.donors + num(r.donors),
        receivers: t.receivers + num(r.receivers),
      }),
      { total_kg: 0, total_portions: 0, handovers: 0, donors: 0, receivers: 0 },
    );
  } else {
    const res = await fetchImpactTotals(supabase);
    if (res.error) return { error: res.error };
    totals = res.totals!;
  }
  return { totals, daily: fillDaily(dailyRows ?? [], days), as_of: now.toISOString() };
}

export type MyImpact = { total_kg: number; handovers: number; total_portions: number };

/** Jumlahkan serah terima selesai (F5.4). Murni → mudah dites. */
export function sumMyImpact(rows: { actual_kg: unknown; listing: { portions: unknown } | null }[]): MyImpact {
  let kg = 0;
  let portions = 0;
  for (const r of rows) {
    kg += num(r.actual_kg);
    portions += num(r.listing?.portions);
  }
  return { total_kg: round2(kg), handovers: rows.length, total_portions: portions };
}

/**
 * #15 dampak milik pengguna login: donor dari listing miliknya, penerima dari klaimnya.
 * Hanya klaim `completed`; RLS claims_read sudah membatasi ke klaim yang boleh dilihat.
 */
export async function fetchMyImpact(supabase: SupabaseClient, userId: string, role: "donor" | "receiver") {
  let query = supabase
    .from("claims")
    .select("actual_kg, listing:listings!inner(portions, donor_id)")
    .eq("status", "completed");
  query = role === "donor" ? query.eq("listing.donor_id", userId) : query.eq("receiver_id", userId);
  const { data, error } = await query.returns<{ actual_kg: number | null; listing: { portions: number } | null }[]>();
  if (error) return { error };
  return { impact: sumMyImpact(data ?? []) };
}
