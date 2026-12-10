import type { Bar, DailyBar, SectorFlow, Setup, StockSnapshot } from "./types";

export const CALC_VERSION = "mvp-1.1.0";
export const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function round(value: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round((value + Number.EPSILON) * f) / f;
}

export function todayIst(now = Date.now()): string {
  return new Date(now + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function istTimeLabel(ms: number): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(ms));
}

export function istDateTimeLabel(ms: number): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(ms));
}

/** Strength uses the opening price, running extremes and the 50-day mean range. */
export function calculateStrength(
  open: number,
  high: number,
  low: number,
  close: number,
  baseline: number | null,
  historyCount: number,
): number | null {
  if (historyCount < 20 || baseline === null || !(baseline > 0)) return null;
  if (![open, high, low, close].every(Number.isFinite) || open <= 0) return null;
  const up = Math.max(high - open, 0);
  const down = Math.max(open - low, 0);
  if (close > open && up > 2 * down) return round((close - open) / baseline, 4);
  if (close < open && down > 2 * up) return -round((open - close) / baseline, 4);
  return 0;
}

export function baselineFromDaily(daily: DailyBar[]): { baseline: number; count: number } {
  const valid = daily.filter((d) => [d.high, d.low].every(Number.isFinite) && d.high >= d.low);
  if (!valid.length) return { baseline: 0, count: 0 };
  const mean = valid.reduce((sum, d) => sum + (d.high - d.low), 0) / valid.length;
  return { baseline: mean, count: valid.length };
}

export function dailyReturn(last: number, prevClose: number): number | null {
  if (!(prevClose > 0) || !Number.isFinite(last)) return null;
  return ((last - prevClose) / prevClose) * 100;
}

export function percentileMap(values: Array<{ id: string; strength: number }>): Map<string, number> {
  const result = new Map<string, number>();
  const sorted = [...values].sort((a, b) => a.strength - b.strength || a.id.localeCompare(b.id));
  if (sorted.length < 2) return result;
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1].strength === sorted[i].strength) j++;
    const avgOrdinal = (i + 1 + j + 1) / 2;
    const pct = round((100 * (avgOrdinal - 1)) / (sorted.length - 1), 1);
    for (let k = i; k <= j; k++) result.set(sorted[k].id, pct);
    i = j + 1;
  }
  return result;
}

export function rankSide(
  rows: Array<{ id: string; strength: number | null; previousRank?: number | null }>,
  side: "bullish" | "bearish",
): Map<string, number> {
  const filtered = rows.filter(
    (r) => r.strength !== null && (side === "bullish" ? r.strength > 0 : r.strength < 0),
  );
  filtered.sort((a, b) => {
    const diff = Math.abs(b.strength!) - Math.abs(a.strength!);
    if (diff !== 0) return diff;
    const pa = a.previousRank ?? Number.MAX_SAFE_INTEGER;
    const pb = b.previousRank ?? Number.MAX_SAFE_INTEGER;
    if (pa !== pb) return pa - pb;
    return a.id.localeCompare(b.id);
  });
  return new Map(filtered.map((r, index) => [r.id, index + 1]));
}

export function sessionVwap(bars: Bar[]): { vwap: number | null; coverage: number } {
  let pv = 0;
  let volume = 0;
  let barsWithVolume = 0;
  for (const b of bars) {
    if (!(b.volume > 0)) continue;
    const typical = (b.high + b.low + b.close) / 3;
    pv += typical * b.volume;
    volume += b.volume;
    barsWithVolume++;
  }
  const coverage = bars.length ? barsWithVolume / bars.length : 0;
  if (volume <= 0 || coverage < 0.6) return { vwap: null, coverage: round(coverage * 100, 1) };
  return { vwap: round(pv / volume, 2), coverage: round(coverage * 100, 1) };
}

export function selectCandidates(stocks: StockSnapshot[]): { bullish: StockSnapshot[]; bearish: StockSnapshot[] } {
  const pick = (side: "bullish" | "bearish"): StockSnapshot[] => {
    const chosen: StockSnapshot[] = [];
    const sectorCount = new Map<string, number>();
    const ordered = [...stocks]
      .filter((s) => s.rank !== null && (side === "bullish" ? s.strength! > 0 : s.strength! < 0))
      .filter((s) => s.freshness === "fresh" && !s.anomaly)
      .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
    for (const stock of ordered) {
      const setup = side === "bullish" ? stock.currentBullish : stock.currentBearish;
      if (!setup || setup.status !== "active") continue;
      const used = sectorCount.get(stock.instrument.sector) ?? 0;
      if (used >= 2) continue;
      chosen.push(stock);
      sectorCount.set(stock.instrument.sector, used + 1);
      if (chosen.length === 3) break;
    }
    return chosen;
  };
  return { bullish: pick("bullish"), bearish: pick("bearish") };
}

export function calculateSectorFlow(stocks: StockSnapshot[], sectors: string[]): SectorFlow[] {
  return sectors
    .map((sector) => {
      const members = stocks.filter((s) => s.instrument.sector === sector);
      const valid = members.filter((s) => s.freshness === "fresh" && s.changePct !== null && Number.isFinite(s.changePct));
      const withStrength = valid.filter((s) => s.strength !== null);
      const advancing = valid.filter((s) => s.last > s.prevClose).length;
      const declining = valid.filter((s) => s.last < s.prevClose).length;
      const unchanged = valid.length - advancing - declining;
      const avgReturn = valid.length
        ? round(valid.reduce((sum, s) => sum + s.changePct, 0) / valid.length, 2)
        : null;
      const avgStrength = withStrength.length
        ? round(withStrength.reduce((sum, s) => sum + (s.strength ?? 0), 0) / withStrength.length, 2)
        : null;
      return {
        sector,
        count: members.length,
        freshCount: valid.length,
        avgReturn,
        avgStrength,
        advancing,
        declining,
        unchanged,
        coverage: members.length ? round((valid.length / members.length) * 100, 1) : 0,
        lowCoverage: members.length > 0 && valid.length / members.length < 0.8,
      };
    })
    .sort((a, b) => (b.avgReturn ?? -999) - (a.avgReturn ?? -999));
}

export function candidateReason(stock: StockSnapshot, selected: boolean): string {
  if (stock.freshness === "stale") return "stale_data";
  if (stock.strength === null) return "insufficient_history";
  if (stock.anomaly) return "anomalous_move";
  const setup = stock.strength > 0 ? stock.currentBullish : stock.currentBearish;
  if (!setup || setup.status !== "active") return "no_active_zone";
  if (selected) return "selected";
  if ((stock.rank ?? 999) > 3) return "outside_top_three";
  return "sector_cap";
}

export function setupRiskReward(zone: number, invalidation: number, secondLevel: number | null): number | null {
  const risk = Math.abs(zone - invalidation);
  if (!(risk > 0) || secondLevel === null || !Number.isFinite(secondLevel)) return null;
  const reward = Math.abs(secondLevel - zone);
  if (!(reward > 0)) return null;
  return round(reward / risk, 2);
}

export function setupIsActive(setup: Setup): boolean {
  return setup.status === "active";
}
