import { describe, expect, it } from "vitest";
import { SignUp } from "@/lib/schemas";

const base = {
  email: "warung@contoh.id",
  password: "rahasia1",
  role: "donor",
  display_name: "Warung Bu Sri",
  org_type: "warung",
};

describe("SignUp", () => {
  it("menerima data daftar valid", () => {
    expect(SignUp.safeParse(base).success).toBe(true);
  });
  it("menolak peran admin", () => {
    expect(SignUp.safeParse({ ...base, role: "admin" }).success).toBe(false);
  });
  it("menolak nama terlalu pendek dan password < 6", () => {
    const r = SignUp.safeParse({ ...base, display_name: " A ", password: "123" });
    expect(r.success).toBe(false);
    const fields = r.error?.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["display_name", "password"]));
  });
});
