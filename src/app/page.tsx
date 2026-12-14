import Link from "next/link";
import { ImpactCards } from "@/components/impact/ImpactCards";
import { ImpactChart } from "@/components/impact/ImpactChart";
import { HOME_BY_ROLE } from "@/lib/constants";
import { fetchImpact, fetchMyImpact, type MyImpact } from "@/lib/impact";
import { formatKg } from "@/lib/format";
import { createClient, getSessionProfile } from "@/lib/supabase/server";

/**
 * L1: Beranda & dampak
 * Tugas: F5.2, F5.3 (docs/progress.md)
 * Tanpa login. Hero singkat + ImpactCards + ImpactChart (14 hari) + tombol Daftar.
 * Data: fetchImpact (sama dengan GET /api/impact) lewat server client.
 * Login sebagai donor/penerima → kartu "Kontribusi saya" (F5.4, sama dengan GET /api/impact?mine=1).
 */
export default async function Page() {
  const supabase = await createClient();
  const [impact, profile] = await Promise.all([fetchImpact(supabase, { days: 14 }), getSessionProfile()]);
  let mine: MyImpact | undefined;
  if (profile && profile.role !== "admin") mine = (await fetchMyImpact(supabase, profile.id, profile.role)).impact;

  return (
    <main className="w-full space-y-5 p-4">
      <section>
        <h1 className="text-2xl font-bold leading-tight">Sisa makanan layak, sampai ke yang membutuhkan.</h1>
        <p className="mt-2 text-sm text-gray-600">
          Warung dan kantin memposting surplus siap saji. Panti dan komunitas terdekat mengklaim dan menjemput. Setiap serah
          terima ditimbang, jadi dampaknya terukur dalam kg.
        </p>
        <div className="mt-4 flex gap-2">
          {profile ? (
            <Link
              href={HOME_BY_ROLE[profile.role]}
              className="flex min-h-11 flex-1 items-center justify-center rounded-lg bg-emerald-600 font-medium text-white"
            >
              {profile.role === "donor" ? "Posting surplus" : profile.role === "receiver" ? "Cari makanan" : "Verifikasi"}
            </Link>
          ) : (
            <>
              <Link
                href="/daftar"
                className="flex min-h-11 flex-1 items-center justify-center rounded-lg bg-emerald-600 font-medium text-white"
              >
                Daftar gratis
              </Link>
              <Link
                href="/masuk"
                className="flex min-h-11 flex-1 items-center justify-center rounded-lg border border-gray-300 font-medium"
              >
                Masuk
              </Link>
            </>
          )}
        </div>
      </section>

      {mine && (
        <section aria-labelledby="mine-title" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h2 id="mine-title" className="text-sm font-medium text-emerald-900">
            Kontribusi saya
          </h2>
          <p className="mt-1 text-3xl font-bold text-emerald-800">{formatKg(mine.total_kg)}</p>
          <p className="text-sm text-emerald-900">
            {mine.handovers} serah terima · {mine.total_portions} porsi{" "}
            {profile?.role === "donor" ? "diselamatkan dari listing Anda" : "diterima"}
          </p>
        </section>
      )}

      {impact.error || !impact.totals ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Data dampak belum bisa dimuat.
        </p>
      ) : (
        <>
          <ImpactCards totals={impact.totals} />
          <ImpactChart daily={impact.daily} />
        </>
      )}
    </main>
  );
}
