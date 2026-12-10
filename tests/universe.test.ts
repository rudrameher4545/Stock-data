import { describe, expect, it } from "vitest";
import { INSTRUMENTS, SECTORS, UNIVERSE } from "../lib/universe";

describe("F&O universe", () => {
  it("covers at least 200 NSE F&O cash underlyings", () => {
    expect(UNIVERSE.length).toBeGreaterThanOrEqual(200);
    expect(UNIVERSE.length).toBe(218);
  });

  it("has unique ids, positive prices and no index symbols", () => {
    expect(new Set(INSTRUMENTS.map((i) => i.id)).size).toBe(INSTRUMENTS.length);
    expect(INSTRUMENTS.every((i) => i.basePrice > 0 && i.type === "CASH")).toBe(true);
    const indices = ["NIFTY", "BANKNIFTY", "FINNIFTY", "MIDCPNIFTY", "NIFTYNXT50"];
    expect(INSTRUMENTS.some((i) => indices.includes(i.symbol))).toBe(false);
  });

  it("spans multiple sectors for the sector cap", () => {
    expect(SECTORS.length).toBeGreaterThanOrEqual(10);
    expect(INSTRUMENTS.every((i) => i.sector.length > 0)).toBe(true);
  });
});
