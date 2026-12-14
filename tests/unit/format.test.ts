import { describe, expect, it } from "vitest";
import { fromWibInput, toWibInput } from "@/lib/format";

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
