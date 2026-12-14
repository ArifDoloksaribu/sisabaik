import { describe, expect, it } from "vitest";
import { formatTimeLeft, fromWibInput, toWibInput, waLink } from "@/lib/format";

describe("WIB datetime-local", () => {
  it("ISO UTC → input WIB", () => {
    expect(toWibInput("2026-12-16T11:00:00.000Z")).toBe("2026-12-16T18:00");
    expect(toWibInput("2026-12-16T20:30:00.000Z")).toBe("2026-12-17T03:30");
  });
  it("input WIB → ISO UTC", () => {
    expect(fromWibInput("2026-12-16T18:00")).toBe("2026-12-16T11:00:00.000Z");
    expect(fromWibInput("")).toBe("");
  });
});

describe("formatTimeLeft", () => {
  const now = new Date("2026-12-16T11:00:00Z");
  it("jam dan menit dalam Bahasa Indonesia", () => {
    expect(formatTimeLeft("2026-12-16T13:30:00Z", now)).toBe("sisa 2 jam");
    expect(formatTimeLeft("2026-12-16T11:45:00Z", now)).toBe("sisa 45 menit");
  });
  it("lewat batas", () => {
    expect(formatTimeLeft("2026-12-16T10:59:00Z", now)).toBe("lewat batas");
  });
});

describe("waLink", () => {
  it("normalisasi nomor Indonesia", () => {
    expect(waLink("081234567890")).toBe("https://wa.me/6281234567890");
    expect(waLink("+6281234567890", "Halo")).toBe("https://wa.me/6281234567890?text=Halo");
    expect(waLink(null)).toBeNull();
  });
});
