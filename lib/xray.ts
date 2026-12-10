import type { Bar, StockSnapshot } from "./types";

export type XraySide = "all" | "bullish" | "bearish";
export interface XrayTrailPayload {
  version: number;
  asOf: string;
  trails: Record<string, number[]>;
}

export type BuildupState = "long" | "short" | "covering" | "unwinding" | "none";

export const BUILDUP_LABEL: Record<BuildupState, string> = {
  long: "Long build-up",
  short: "Short build-up",
  covering: "Short covering",
  unwinding: "Long unwinding",
  none: "No build-up",
};

/** Classify the OI/price combination without inventing a direction for choppy names. */
export function buildupState(strength: number | null, oiChangePct: number | null): BuildupState {
  if (strength === null || strength === 0 || oiChangePct === null) return "none";
  if (oiChangePct > 0) return strength > 0 ? "long" : "short";
  return strength > 0 ? "covering" : "unwinding";
}

export function filterXray(stocks: StockSnapshot[], side: XraySide, sector: string): StockSnapshot[] {
  return stocks.filter((stock) => {
    if (sector !== "all" && stock.instrument.sector !== sector) return false;
    if (side === "bullish" && !(stock.changePct >= 0)) return false;
    if (side === "bearish" && !(stock.changePct < 0)) return false;
    return true;
  });
}

export interface XraySplit {
  bulls: StockSnapshot[];
  bears: StockSnapshot[];
}

/** Bullish names descend from the strongest gain; bearish names descend from the deepest loss. */
export function splitXray(stocks: StockSnapshot[]): XraySplit {
  const usable = stocks.filter((stock) => stock.freshness === "fresh" && stock.bars1m.length > 0 && stock.prevClose > 0);
  return {
    bulls: usable.filter((stock) => stock.changePct >= 0).sort((a, b) => b.changePct - a.changePct || a.instrument.symbol.localeCompare(b.instrument.symbol)),
    bears: usable.filter((stock) => stock.changePct < 0).sort((a, b) => a.changePct - b.changePct || a.instrument.symbol.localeCompare(b.instrument.symbol)),
  };
}

/** Evenly sample a long demo session down to a drawable number of points. */
export function sampleBars(bars: Bar[], max = 64): Bar[] {
  if (bars.length <= max) return bars;
  const step = (bars.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, index) => bars[Math.round(index * step)]);
}
