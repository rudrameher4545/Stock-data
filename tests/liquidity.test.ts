import { describe, expect, it } from "vitest";
import { calculateLiquidity, sessionMomentum, sessionTurnover } from "../lib/liquidity";

describe("liquidity score", () => {
  it("scores a choppy move zero instead of a low positive value", () => {
    const result = calculateLiquidity({ strength: 0, momentumPct: 0.8, oiChangePct: 9, turnover: 2e9 });
    expect(result?.score).toBe(0);
    expect(result?.band).toBe("choppy");
  });

  it("scores aligned OI build-up and momentum highly", () => {
    const result = calculateLiquidity({ strength: 2.1, momentumPct: 1.4, oiChangePct: 18, turnover: 6e9 });
    expect(result?.score).toBeGreaterThanOrEqual(70);
    expect(result?.band).toBe("hot");
    expect(result?.components.oi).toBeGreaterThan(0);
  });

  it("treats rising OI as confirmation for a bearish move too", () => {
    const shortBuildup = calculateLiquidity({ strength: -1.4, momentumPct: -1.2, oiChangePct: 14, turnover: 3e9 })!;
    const unwinding = calculateLiquidity({ strength: -1.4, momentumPct: -1.2, oiChangePct: -14, turnover: 3e9 })!;
    expect(shortBuildup.score).toBeGreaterThan(unwinding.score);
  });

  it("penalises momentum that opposes the move", () => {
    const aligned = calculateLiquidity({ strength: 1.2, momentumPct: 1.2, oiChangePct: 12, turnover: 3e9 })!;
    const opposed = calculateLiquidity({ strength: 1.2, momentumPct: -1.2, oiChangePct: -12, turnover: 3e9 })!;
    expect(opposed.score).toBeLessThan(aligned.score);
  });

  it("renormalises rather than summing missing OI as zero", () => {
    const withOi = calculateLiquidity({ strength: 1.5, momentumPct: 1.5, oiChangePct: 12, turnover: 5e9 })!;
    const noOi = calculateLiquidity({ strength: 1.5, momentumPct: 1.5, oiChangePct: null, turnover: 5e9 })!;
    expect(noOi.score).toBeGreaterThan(60);
    expect(withOi.score).toBeGreaterThan(noOi.score - 15);
  });

  it("returns unavailable without a strength history", () => {
    expect(calculateLiquidity({ strength: null, momentumPct: 1, oiChangePct: 4, turnover: 1e9 })).toBeNull();
  });

  it("computes 15-minute momentum and session traded value", () => {
    const bars = Array.from({ length: 16 }, (_, i) => ({ time: i * 60_000, open: 100, high: 101, low: 99, close: 100 + i, volume: 10 }));
    expect(sessionMomentum(bars, 115)).toBe(15);
    expect(sessionMomentum(bars.slice(0, 1), 100)).toBeNull();
    expect(sessionTurnover(bars, 115)).toBe(16 * 10 * 115);
  });
});
