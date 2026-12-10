import { describe, expect, it } from "vitest";
import { parseNseOi } from "../lib/nse-oi";

describe("NSE OI parser", () => {
  it("keeps valid underlyings and derives change percent", () => {
    const payload = parseNseOi({
      timestamp: "05-Nov-2026 15:40:13",
      data: [
        { symbol: "reliance", latestOI: 110, prevOI: 100, changeInOI: 10, volume: 5, underlyingValue: 1300 },
        { symbol: "INFY", latestOI: 50, prevOI: 0, changeInOI: 50, volume: 1, underlyingValue: 1500 },
        { symbol: "BAD", latestOI: "x", prevOI: 10 },
      ],
    });
    expect(payload?.asOf).toBe("05-Nov-2026 15:40:13");
    expect(payload?.rows.size).toBe(2);
    const reliance = payload!.rows.get("RELIANCE")!;
    expect(reliance.latest).toBe(110);
    expect(reliance.change).toBe(10);
    expect(reliance.changePct).toBe(10);
    expect(payload!.rows.get("INFY")!.changePct).toBeNull();
    expect(payload?.rows.get("BAD")).toBeUndefined();
  });

  it("rejects a payload without a data array", () => {
    expect(parseNseOi({})).toBeNull();
    expect(parseNseOi(null)).toBeNull();
  });
});
