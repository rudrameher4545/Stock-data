import { describe, expect, it } from "vitest";
import { buildDemoMarket } from "../lib/demo";

describe("demo market", () => {
  it("builds deterministic, ranked coverage", () => {
    const market = buildDemoMarket();
    expect(market.universeSize).toBe(218);
    expect(market.stocks.filter((s) => s.strength !== null).length).toBeGreaterThan(200);
    expect(market.candidates.bullish).toHaveLength(3);
    expect(market.candidates.bearish).toHaveLength(3);
    expect(market.oiCoverage).toBe(market.universeSize);
    expect(market.stocks.filter((s) => s.liquidity !== null).length).toBeGreaterThan(200);
    expect(market.stocks.filter((s) => s.strength === 0).every((s) => s.liquidity?.score === 0)).toBe(true);
  });
});
