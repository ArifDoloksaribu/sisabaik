import { HandHeart, Leaf, Repeat, Store, UtensilsCrossed } from "lucide-react";
import type { ImpactTotals } from "@/lib/impact";
import { formatKg } from "@/lib/format";

const nf = new Intl.NumberFormat("id-ID");

/**
 * ImpactCards (F5.2): angka utama kg diselamatkan + kartu porsi, serah terima, donor aktif, penerima aktif.
 */
export function ImpactCards({ totals }: { totals: ImpactTotals }) {
  const tiles = [
    { label: "Porsi tersalurkan", value: nf.format(totals.total_portions), icon: UtensilsCrossed },
    { label: "Serah terima", value: nf.format(totals.handovers), icon: Repeat },
    { label: "Donor aktif", value: nf.format(totals.donors), icon: Store },
    { label: "Penerima aktif", value: nf.format(totals.receivers), icon: HandHeart },
  ];
  return (
    <section aria-label="Total dampak" className="space-y-2">
      <div className="rounded-xl bg-emerald-700 p-4 text-white">
        <p className="flex items-center gap-1 text-sm text-emerald-100">
          <Leaf className="size-4" aria-hidden />
          Makanan diselamatkan
        </p>
        <p className="mt-1 text-4xl font-bold tabular-nums">{formatKg(totals.total_kg)}</p>
        <p className="mt-1 text-xs text-emerald-100">Ditimbang donor saat serah terima, bukan perkiraan.</p>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        {tiles.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-gray-200 bg-white p-3">
            <dt className="flex items-center gap-1 text-xs text-gray-500">
              <Icon className="size-3.5" aria-hidden />
              {label}
            </dt>
            <dd className="mt-0.5 text-2xl font-semibold tabular-nums text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
