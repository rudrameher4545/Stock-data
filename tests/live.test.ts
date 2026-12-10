import { describe, expect, it } from "vitest";
import { parseYahooBars } from "../lib/live-server";

describe("live Yahoo parser", () => {
  it("keeps complete OHLC rows, drops nulls and sorts timestamps", () => {
    const bars = parseYahooBars({
      meta: { symbol: "HAL.NS" },
      timestamp: [200, 100, 300, 400],
      indicators: {
        quote: [{
          open: [20, 10, null, 40],
          high: [22, 12, 22, 41],
          low: [19, 9, 19, 39],
          close: [21, 11, 21, 40.5],
          volume: [500, 0, 999, null],
        }],
      },
    });
    expect(bars).toHaveLength(3);
    expect(bars.map((bar) => bar.time)).toEqual([100_000, 200_000, 400_000]);
    expect(bars[1].volume).toBe(500);
    expect(bars[2].volume).toBe(0);
  });

  it("rejects impossible high/low rows", () => {
    const bars = parseYahooBars({
      meta: {},
      timestamp: [100, 160],
      indicators: { quote: [{ open: [10, 11], high: [9, 12], low: [8, 10], close: [10, 11], volume: [1, 1] }] },
    });
    expect(bars).toHaveLength(1);
    expect(bars[0].time).toBe(160_000);
  });
});
