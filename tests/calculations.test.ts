import { describe, expect, it } from "vitest";
import {
  baselineFromDaily,
  calculateStrength,
  percentileMap,
  rankSide,
  sessionVwap,
  setupRiskReward,
} from "../lib/calculations";
import { buildDemoMarket } from "../lib/demo";

describe("strength", () => {
  it("matches the documented positive fixture", () => {
    expect(calculateStrength(100, 116, 99, 115, 10, 50)).toBe(1.5);
  });
  it("matches the documented negative fixture", () => {
    expect(calculateStrength(100, 101, 84, 85, 10, 50)).toBe(-1.5);
  });
  it("returns zero for a choppy move", () => {
    expect(calculateStrength(100, 106, 96, 104, 10, 50)).toBe(0);
  });
  it("returns unavailable rather than infinity or zero", () => {
    expect(calculateStrength(100, 110, 99, 109, 10, 19)).toBeNull();
    expect(calculateStrength(100, 110, 99, 109, 0, 50)).toBeNull();
    expect(calculateStrength(100, 110, 99, 109, null, 50)).toBeNull();
  });
  it("builds a baseline from valid daily ranges", () => {
    const baseline = baselineFromDaily([
      { date: "2026-01-01", open: 1, high: 12, low: 10, close: 11, volume: 1 },
      { date: "2026-01-02", open: 1, high: 14, low: 10, close: 13, volume: 1 },
    ]);
    expect(baseline.baseline).toBe(3);
    expect(baseline.count).toBe(2);
  });
});

describe("percentile and rank", () => {
  it("gives tied values their average ordinal position", () => {
    const map = percentileMap([
      { id: "a", strength: 1 },
      { id: "b", strength: 1 },
      { id: "c", strength: 2 },
      { id: "d", strength: 3 },
    ]);
    expect(map.get("a")).toBe(16.7);
    expect(map.get("b")).toBe(16.7);
    expect(map.get("c")).toBe(66.7);
    expect(map.get("d")).toBe(100);
  });
  it("sorts bearish rows by magnitude and ties deterministically", () => {
    const ranks = rankSide([
      { id: "z", strength: -2 },
      { id: "a", strength: -2 },
      { id: "b", strength: -1 },
      { id: "c", strength: 3 },
    ], "bearish");
    expect(ranks.get("a")).toBe(1);
    expect(ranks.get("z")).toBe(2);
    expect(ranks.get("b")).toBe(3);
    expect(ranks.has("c")).toBe(false);
  });
});

describe("VWAP and R:R", () => {
  it("ignores zero-volume bars and withholds VWAP on poor coverage", () => {
    const sparse = sessionVwap([
      { time: 1, open: 10, high: 11, low: 9, close: 10, volume: 10 },
      { time: 2, open: 10, high: 11, low: 9, close: 10, volume: 0 },
      { time: 3, open: 10, high: 11, low: 9, close: 10, volume: 0 },
    ]);
    expect(sparse.vwap).toBeNull();
    const full = sessionVwap([
      { time: 1, open: 10, high: 12, low: 9, close: 10, volume: 10 },
      { time: 2, open: 10, high: 12, low: 9, close: 11, volume: 10 },
    ]);
    expect(full.vwap).toBeCloseTo(10.5, 2);
  });
  it("does not invent R:R when the second level is missing", () => {
    expect(setupRiskReward(100, 98, 104)).toBe(2);
    expect(setupRiskReward(100, 98, null)).toBeNull();
    expect(setupRiskReward(100, 100, 104)).toBeNull();
  });
});

describe("demo market invariants", () => {
  const market = buildDemoMarket();
  it("has balanced boards and candidate caps", () => {
    expect(market.candidates.bullish.length).toBe(3);
    expect(market.candidates.bearish.length).toBe(3);
    for (const list of [market.candidates.bullish, market.candidates.bearish]) {
      const sectors = list.map((s) => s.instrument.sector);
      expect(new Set(sectors).size).toBe(sectors.length);
    }
    expect(market.candidates.bullish.every((s) => (s.strength ?? 0) > 0)).toBe(true);
    expect(market.candidates.bearish.every((s) => (s.strength ?? 0) < 0)).toBe(true);
  });
  it("has fresh coverage and no stale counted as unchanged", () => {
    expect(market.coverage).toBe(market.universeSize);
    expect(market.breadth.advancing + market.breadth.declining + market.breadth.unchanged + market.breadth.stale).toBe(market.universeSize);
  });
});
