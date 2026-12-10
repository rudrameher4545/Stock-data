import { describe, expect, it } from "vitest";
import { buildDemoMarket } from "../lib/demo";
import { aggregateBars } from "../lib/orderblocks";

describe("chronological setup engine", () => {
  const market = buildDemoMarket();
  const withSetups = market.stocks.flatMap((s) => s.setups.map((setup) => ({ setup, stock: s })));

  it("never detects a setup before its origin candle closes", () => {
    expect(withSetups.length).toBeGreaterThan(5);
    for (const { setup } of withSetups) {
      expect(setup.detectedAt).toBeGreaterThan(setup.originAt);
      expect(setup.breakBarTime).toBe(setup.detectedAt);
      expect(setup.zoneHigh).toBeGreaterThan(setup.zoneLow);
      if (setup.side === "bullish") expect(setup.invalidation).toBeLessThan(setup.zoneLow);
      else expect(setup.invalidation).toBeGreaterThan(setup.zoneHigh);
    }
  });

  it("keeps five-minute bars as complete five-minute buckets", () => {
    const stock = market.stocks[0];
    const bars5 = aggregateBars(stock.bars1m, 5);
    expect(bars5[0].time % (5 * 60_000)).toBe(0);
    expect(bars5.length).toBe(Math.ceil(stock.bars1m.length / 5));
    const firstBuckets = stock.bars1m.slice(0, 5);
    expect(bars5[0].open).toBe(firstBuckets[0].open);
    expect(bars5[0].close).toBe(firstBuckets[4].close);
    expect(bars5[0].high).toBe(Math.max(...firstBuckets.map((b) => b.high)));
    expect(bars5[0].low).toBe(Math.min(...firstBuckets.map((b) => b.low)));
  });

  it("invalidates only on a completed close beyond the zone", () => {
    for (const { setup, stock } of withSetups) {
      if (setup.status !== "invalidated") continue;
      const bars5 = aggregateBars(stock.bars1m, 5);
      const after = bars5.filter((b) => b.time > setup.detectedAt);
      const firstInvalidating = after.find((b) => setup.side === "bullish" ? b.close < setup.zoneLow : b.close > setup.zoneHigh);
      expect(firstInvalidating).toBeTruthy();
      expect(setup.invalidationAt).toBe(firstInvalidating?.time);
    }
  });

  it("does not duplicate the same break bar for one instrument", () => {
    for (const stock of market.stocks) {
      const keys = stock.setups.map((s) => `${s.side}-${s.detectedAt}-${s.zoneLow}-${s.zoneHigh}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});
