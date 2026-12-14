import { describe, expect, it } from "vitest";
import { guardRedirect, isGuardedPath } from "@/lib/route-guard";

const donor = { role: "donor" as const, profileComplete: true };
const receiver = { role: "receiver" as const, profileComplete: true };
const admin = { role: "admin" as const, profileComplete: false };

describe("guardRedirect", () => {
  it("halaman publik selalu boleh", () => {
    for (const p of ["/", "/masuk", "/daftar", "/listing/abc"]) expect(guardRedirect(p, null)).toBeNull();
  });
  it("belum login ke area peran atau profil → /masuk", () => {
    for (const p of ["/donor/listing", "/penerima/cari", "/admin/verifikasi", "/profil"]) {
      expect(guardRedirect(p, null)).toBe("/masuk");
    }
  });
  it("penerima tidak bisa membuka /donor/*", () => {
    expect(guardRedirect("/donor/listing/baru", receiver)).toBe("/penerima/cari");
  });
  it("donor tidak bisa membuka /penerima/*", () => {
    expect(guardRedirect("/penerima/klaim/1", donor)).toBe("/donor/listing");
  });
  it("non-admin tidak bisa membuka /admin/*", () => {
    expect(guardRedirect("/admin/verifikasi", donor)).toBe("/donor/listing");
  });
  it("peran benar dengan profil lengkap boleh", () => {
    expect(guardRedirect("/donor/listing", donor)).toBeNull();
    expect(guardRedirect("/penerima/cari", receiver)).toBeNull();
    expect(guardRedirect("/admin/verifikasi", admin)).toBeNull();
  });
  it("profil belum lengkap → /profil, tapi /profil sendiri boleh", () => {
    const incomplete = { ...donor, profileComplete: false };
    expect(guardRedirect("/donor/listing", incomplete)).toBe("/profil");
    expect(guardRedirect("/profil", incomplete)).toBeNull();
  });
  it("prefix mirip tidak ikut terkunci", () => {
    expect(guardRedirect("/donorku", null)).toBeNull();
  });
});

describe("isGuardedPath", () => {
  it("hanya area peran dan profil", () => {
    expect(isGuardedPath("/donor/listing")).toBe(true);
    expect(isGuardedPath("/profil")).toBe(true);
    expect(isGuardedPath("/")).toBe(false);
    expect(isGuardedPath("/listing/abc")).toBe(false);
    expect(isGuardedPath("/masuk")).toBe(false);
  });
});
