import { describe, expect, it } from "vitest";
import { AdminReceiversQuery, CompletePickup, ListingCreate, ListingUpdate, VerifyReceiver } from "@/lib/schemas";
import { distanceKm } from "@/lib/geo";

const base = {
  title: "Nasi bungkus ayam",
  category: "nasi_lauk",
  portions: 15,
  est_kg: 3,
  ready_at: "2026-12-16T11:00:00Z",
  expires_at: "2026-12-16T14:00:00Z",
  address: "Jl. Dipatiukur 35",
  city: "Bandung",
  lat: -6.8915,
  lng: 107.6107,
  safety_check: { fresh_today: true, covered: true, no_spoilage: true, allergen_noted: true },
};

describe("ListingCreate", () => {
  it("menerima listing valid", () => {
    expect(ListingCreate.safeParse(base).success).toBe(true);
  });
  it("menolak checklist yang belum lengkap", () => {
    const r = ListingCreate.safeParse({ ...base, safety_check: { ...base.safety_check, covered: false } });
    expect(r.success).toBe(false);
  });
  it("menolak batas lebih dari 24 jam", () => {
    const r = ListingCreate.safeParse({ ...base, expires_at: "2026-12-17T12:00:00Z" });
    expect(r.success).toBe(false);
  });
});

describe("CompletePickup", () => {
  it("kode harus 4 digit", () => {
    expect(CompletePickup.safeParse({ code: "12a4", actual_kg: 1 }).success).toBe(false);
    expect(CompletePickup.safeParse({ code: "0427", actual_kg: 3.2 }).success).toBe(true);
  });
});

describe("distanceKm", () => {
  it("sekitar 1,57 km untuk dua titik uji di Bandung", () => {
    expect(distanceKm({ lat: -6.9, lng: 107.6 }, { lat: -6.91, lng: 107.61 })).toBeCloseTo(1.57, 1);
  });
});

describe("ListingCreate jendela waktu", () => {
  it("pesan batas tetap muncul walau judul juga salah", () => {
    const r = ListingCreate.safeParse({
      ...base,
      title: "",
      ready_at: "2026-12-16T12:00:00Z",
      expires_at: "2026-12-16T10:00:00Z",
    });
    const paths = r.error?.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["title", "expires_at"]));
  });
});

describe("CompletePickup kg", () => {
  it("maksimal 2 desimal", () => {
    expect(CompletePickup.safeParse({ code: "0427", actual_kg: 3.25 }).success).toBe(true);
    expect(CompletePickup.safeParse({ code: "0427", actual_kg: 3.255 }).success).toBe(false);
    expect(CompletePickup.safeParse({ code: "0427", actual_kg: 0 }).success).toBe(false);
  });
});

describe("skema P1 (F1.5, F2.5)", () => {
  it("AdminReceiversQuery: bawaan verified=false, string → boolean", () => {
    expect(AdminReceiversQuery.parse({})).toEqual({ verified: false });
    expect(AdminReceiversQuery.parse({ verified: "true" })).toEqual({ verified: true });
    expect(AdminReceiversQuery.safeParse({ verified: "ya" }).success).toBe(false);
  });
  it("VerifyReceiver: wajib boolean", () => {
    expect(VerifyReceiver.safeParse({ verified: true }).success).toBe(true);
    expect(VerifyReceiver.safeParse({ verified: "true" }).success).toBe(false);
  });
  it("ListingUpdate: batal atau sebagian field; status lain ditolak", () => {
    expect(ListingUpdate.parse({ status: "cancelled" })).toEqual({ status: "cancelled" });
    expect(ListingUpdate.parse({ portions: 10 })).toEqual({ portions: 10 });
    expect(ListingUpdate.safeParse({ status: "completed" }).success).toBe(true); // jatuh ke cabang partial → status dibuang
    expect(ListingUpdate.parse({ status: "completed" })).toEqual({});
    expect(ListingUpdate.safeParse({ portions: 0 }).success).toBe(false);
  });
});
