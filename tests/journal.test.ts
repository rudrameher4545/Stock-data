import { describe, expect, it } from "vitest";
import { calendarMap, grossPnl, journalSummary, netPnl, sampleTrades, validateTrade, type Trade } from "../lib/journal";

const base: Trade = {
  id: "t1", symbol: "HDFCBANK", instrumentType: "CASH", side: "LONG", quantity: 10,
  entryPrice: 100, exitPrice: 110, entryAt: "2026-11-02T09:30:00+05:30",
  exitAt: "2026-11-04T15:00:00+05:30", fees: 20, setupTag: "Other", notes: "",
};

describe("journal mathematics", () => {
  it("calculates long and short net P&L with costs", () => {
    expect(grossPnl(base)).toBe(100);
    expect(netPnl(base)).toBe(80);
    const short = { ...base, side: "SHORT" as const, exitPrice: 90 };
    expect(grossPnl(short)).toBe(100);
    expect(netPnl(short)).toBe(80);
  });
  it("keeps open trades out of realised totals and avoids a false win rate", () => {
    const open = { ...base, id: "open", exitPrice: null, exitAt: null };
    const summary = journalSummary([open]);
    expect(summary.completed).toBe(0);
    expect(summary.winRate).toBeNull();
    expect(summary.open).toBe(1);
    expect(summary.totalNet).toBe(0);
  });
  it("counts zero-net trades in the denominator and win rate", () => {
    const flat = { ...base, id: "flat", entryPrice: 100, exitPrice: 102, fees: 20 };
    const summary = journalSummary([flat, base]);
    expect(summary.completed).toBe(2);
    expect(summary.breakeven).toBe(1);
    expect(summary.winRate).toBe(50);
  });
  it("attributes a multi-day trade only to its IST close day", () => {
    const map = calendarMap([base]);
    expect(map.get("2026-11-04")?.net).toBe(80);
    expect(map.has("2026-11-02")).toBe(false);
  });
  it("validates quantities, prices and chronology", () => {
    expect(validateTrade({ ...base })).toBeNull();
    expect(validateTrade({ ...base, quantity: 0 })).toMatch(/Quantity/);
    expect(validateTrade({ ...base, entryPrice: -1 })).toMatch(/Entry/);
    expect(validateTrade({ ...base, exitAt: "2026-11-01T09:00:00+05:30" })).toMatch(/before entry/);
    expect(validateTrade({ ...base, exitAt: null })).toMatch(/exit time/);
  });
  it("ships labelled sample trades", () => {
    const samples = sampleTrades();
    expect(samples.length).toBeGreaterThan(5);
    expect(samples.every((t) => t.sample)).toBe(true);
    expect(journalSummary(samples).completed).toBeGreaterThan(0);
  });
});
