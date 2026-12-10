import { describe, expect, it } from "vitest";
import { BUILDUP_LABEL, buildupState, filterXray, sampleBars, splitXray } from "../lib/xray";
import { buildDemoMarket } from "../lib/demo";

describe("market x-ray helpers", () => {
  it("classifies OI build-up on both sides", () => {
    expect(buildupState(1.2, 8)).toBe("long");
    expect(buildupState(-1.2, 8)).toBe("short");
    expect(buildupState(1.2, -8)).toBe("covering");
    expect(buildupState(-1.2, -8)).toBe("unwinding");
    expect(buildupState(0, 8)).toBe("none");
    expect(buildupState(null, 8)).toBe("none");
    expect(BUILDUP_LABEL.short).toBe("Short build-up");
  });

  it("splits and orders live lanes by direction", () => {
    const market = buildDemoMarket();
    const { bulls, bears } = splitXray(market.stocks);
    expect(bulls.length + bears.length).toBeGreaterThan(200);
    expect(bulls.every((stock) => stock.changePct >= 0)).toBe(true);
    expect(bears.every((stock) => stock.changePct < 0)).toBe(true);
    for (let i = 1; i < bulls.length; i++) expect(bulls[i - 1].changePct).toBeGreaterThanOrEqual(bulls[i].changePct);
    for (let i = 1; i < bears.length; i++) expect(bears[i - 1].changePct).toBeLessThanOrEqual(bears[i].changePct);
  });

  it("filters by side and sector without altering the source", () => {
    const market = buildDemoMarket();
    const sector = market.stocks[0].instrument.sector;
    const rows = filterXray(market.stocks, "bullish", sector);
    expect(rows.every((stock) => stock.instrument.sector === sector && stock.changePct >= 0)).toBe(true);
  });

  it("samples long sessions down to the requested ceiling", () => {
    const bars = Array.from({ length: 310 }, (_, i) => ({ time: i, open: 1, high: 1, low: 1, close: 1 + i, volume: 1 }));
    expect(sampleBars(bars, 64)).toHaveLength(64);
    expect(sampleBars(bars, 64)[0]).toBe(bars[0]);
    expect(sampleBars(bars, 64).at(-1)).toBe(bars.at(-1));
  });
});
