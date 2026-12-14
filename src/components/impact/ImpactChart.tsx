"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import type { ImpactDay } from "@/lib/impact";
import { formatKg } from "@/lib/format";

/** Warna satu seri (emerald-600). Lolos validator dataviz: kontras ≥ 3:1 di permukaan putih. */
const BAR = "#059669";

const dayLabel = (day: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", ...opts }).format(new Date(`${day}T00:00:00Z`));

function ChartTooltip({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  const d = payload?.[0]?.payload as ImpactDay | undefined;
  if (!active || !d) return null;
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm shadow-md">
      <p className="font-medium text-gray-900">{dayLabel(d.day, { weekday: "short", day: "numeric", month: "short" })}</p>
      <p className="text-gray-700">{formatKg(d.total_kg)}</p>
      <p className="text-xs text-gray-500">
        {d.handovers} serah terima · {d.total_portions} porsi
      </p>
    </div>
  );
}

/**
 * ImpactChart (F5.3): kolom kg per hari (WIB), 14 hari terakhir. Satu seri → tanpa legenda.
 * Tooltip per batang; tabel data tersedia di bawah grafik untuk pembaca layar/tanpa warna.
 */
export function ImpactChart({ daily }: { daily: ImpactDay[] }) {
  const total = daily.reduce((s, d) => s + d.total_kg, 0);
  return (
    <figure className="rounded-xl border border-gray-200 bg-white p-3">
      <figcaption className="text-sm font-semibold text-gray-900">kg diselamatkan per hari</figcaption>
      <p className="text-xs text-gray-500">
        {daily.length} hari terakhir (WIB) · total {formatKg(Math.round(total * 100) / 100)}
      </p>
      <div className="mt-2 h-52" role="img" aria-label={`Grafik kolom kg diselamatkan per hari, ${daily.length} hari terakhir`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={daily} margin={{ top: 8, right: 4, bottom: 0, left: -16 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke="#e5e7eb" strokeDasharray="0" />
            <XAxis
              dataKey="day"
              tickFormatter={(d: string) => dayLabel(d, { day: "numeric" })}
              tick={{ fontSize: 11, fill: "#6b7280" }}
              tickLine={false}
              axisLine={{ stroke: "#d1d5db" }}
              interval="preserveStartEnd"
              minTickGap={4}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#6b7280" }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              width={44}
              tickFormatter={(v: number) => `${v}`}
            />
            <Tooltip content={ChartTooltip} cursor={{ fill: "#f3f4f6" }} />
            <Bar dataKey="total_kg" name="kg" fill={BAR} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className="min-h-11 cursor-pointer py-2 text-gray-600">Lihat tabel</summary>
        <table className="w-full text-left text-xs">
          <thead className="text-gray-500">
            <tr>
              <th className="py-1 font-medium">Tanggal</th>
              <th className="py-1 text-right font-medium">kg</th>
              <th className="py-1 text-right font-medium">Serah terima</th>
            </tr>
          </thead>
          <tbody>
            {daily.map((d) => (
              <tr key={d.day} className="border-t border-gray-100">
                <td className="py-1">{dayLabel(d.day, { day: "numeric", month: "short" })}</td>
                <td className="py-1 text-right tabular-nums">{formatKg(d.total_kg)}</td>
                <td className="py-1 text-right tabular-nums">{d.handovers}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
