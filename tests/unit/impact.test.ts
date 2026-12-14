import { describe, expect, it } from "vitest";
import { fillDaily, lastWibDays, sumMyImpact, wibDate } from "@/lib/impact";

describe("impact helpers", () => {
  it("tanggal WIB berganti pukul 17.00 UTC", () => {
    expect(wibDate(new Date("2026-12-16T16:59:00Z"))).toBe("2026-12-16");
    expect(wibDate(new Date("2026-12-16T17:00:00Z"))).toBe("2026-12-17");
  });
  it("14 hari terakhir berakhir hari ini (WIB)", () => {
    const days = lastWibDays(14, new Date("2026-12-18T03:00:00Z"));
    expect(days).toHaveLength(14);
    expect(days[0]).toBe("2026-12-05");
    expect(days[13]).toBe("2026-12-18");
  });
  it("menggabungkan kota per hari dan mengisi nol", () => {
    const days = ["2026-12-16", "2026-12-17", "2026-12-18"];
    const out = fillDaily(
      [
        { day: "2026-12-16", total_kg: "1.25", total_portions: 5, handovers: 1 },
        { day: "2026-12-16", total_kg: 2, total_portions: 10, handovers: 2 },
        { day: "2026-12-18", total_kg: 0.5, total_portions: 2, handovers: 1 },
        { day: "2026-12-01", total_kg: 9, total_portions: 9, handovers: 9 },
      ],
      days,
    );
    expect(out).toEqual([
      { day: "2026-12-16", total_kg: 3.25, total_portions: 15, handovers: 3 },
      { day: "2026-12-17", total_kg: 0, total_portions: 0, handovers: 0 },
      { day: "2026-12-18", total_kg: 0.5, total_portions: 2, handovers: 1 },
    ]);
  });
});

describe("sumMyImpact (F5.4)", () => {
  it("menjumlahkan kg (2 desimal), porsi, dan jumlah serah terima", () => {
    expect(
      sumMyImpact([
        { actual_kg: 1.1, listing: { portions: 5 } },
        { actual_kg: "2.22", listing: { portions: 10 } },
        { actual_kg: null, listing: null },
      ]),
    ).toEqual({ total_kg: 3.32, handovers: 3, total_portions: 15 });
  });
  it("kosong → nol", () => {
    expect(sumMyImpact([])).toEqual({ total_kg: 0, handovers: 0, total_portions: 0 });
  });
});
