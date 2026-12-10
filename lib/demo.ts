import type { Bar, DailyBar, DataMode, Instrument, MarketSnapshot, Setup, StockSnapshot } from "./types";
import {
  baselineFromDaily,
  calculateSectorFlow,
  calculateStrength,
  candidateReason,
  dailyReturn,
  percentileMap,
  round,
  selectCandidates,
  sessionVwap,
} from "./calculations";
import { currentSetup, detectSetups } from "./orderblocks";
import { calculateLiquidity, sessionMomentum, sessionTurnover } from "./liquidity";
import { INSTRUMENTS } from "./universe";

const SESSION_DATE = "2026-11-05";
const SESSION_OPEN_UTC = Date.parse("2026-11-05T03:45:00.000Z");
const AS_OF_UTC = Date.parse("2026-11-05T08:55:00.000Z");
const MINUTES = 310;
const TICK = 0.05;

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundTick(value: number): number {
  return Math.round(value / TICK) * TICK;
}

function sessionDates(calendarDays: number): string[] {
  const dates: string[] = [];
  const cursor = new Date(Date.parse("2026-11-04T00:00:00.000Z"));
  const start = cursor.getTime() - (calendarDays - 1) * 86_400_000;
  while (cursor.getTime() >= start) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) dates.unshift(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return dates;
}

// Baseline uses completed sessions inside the preceding 50 calendar days.
const DATES = sessionDates(50);

function generateDaily(instrument: Instrument, index: number): DailyBar[] {
  const rand = mulberry32(7300 + index * 131);
  let price = instrument.basePrice * (0.88 + rand() * 0.08);
  return DATES.map((date, dayIndex) => {
    const drift = (rand() - 0.47) * 0.012;
    const open = price;
    const close = open * (1 + drift);
    const rangePct = 0.015 + rand() * 0.014;
    const high = Math.max(open, close) * (1 + rand() * rangePct * 0.55);
    const low = Math.min(open, close) * (1 - rand() * rangePct * 0.55);
    price = close;
    return {
      date,
      open: round(open, 2),
      high: round(high, 2),
      low: round(low, 2),
      close: round(close, 2),
      volume: Math.round(1_500_000 + rand() * 6_000_000 + dayIndex * 12000),
    };
  });
}

function generateIntraday(instrument: Instrument, index: number, daily: DailyBar[], prevClose: number): Bar[] {
  const rand = mulberry32(9100 + index * 197);
  // Keep most gaps small; one stock carries an intentional anomaly for the market view.
  const normalGap = (rand() - 0.5) * 0.009;
  const gap = index === 39 ? 0.067 : normalGap;
  const open = roundTick(prevClose * (1 + gap));
  const rawTrend = Math.sin(index * 2.41 + 0.8);
  const targetPct = rawTrend * 0.029 + (rand() - 0.5) * 0.004;
  const waveAmp = 0.0012 + rand() * 0.0018;
  const phase = rand() * Math.PI * 2;
  const direction = targetPct >= 0 ? 1 : -1;
  const impulseGap = 14 + Math.floor(rand() * 9);
  const bars: Bar[] = [];
  let previous = open;
  for (let i = 0; i < MINUTES; i++) {
    const p = i / (MINUTES - 1);
    const wave =
      (Math.sin(i / 8.5 + phase) * waveAmp + Math.sin(i / 3.2 + phase * 1.7) * waveAmp * 0.42) *
      (1 - p * 0.72);
    const noise = (rand() - 0.5) * 0.00045;
    let close = open * (1 + targetPct * p + wave + noise);
    const impulse = i > 8 && (i + Math.floor(phase * 10)) % impulseGap === 0;
    if (impulse) {
      close = previous * (1 + direction * (0.0034 + rand() * 0.0022));
    }
    const bodyHigh = Math.max(previous, close);
    const bodyLow = Math.min(previous, close);
    const wick = previous * (impulse ? 0.00009 : 0.00018 + rand() * 0.00055);
    const high = bodyHigh + wick;
    const low = bodyLow - wick;
    const volume = Math.round(
      (450_000 + rand() * 1_800_000) * (impulse ? 2.4 : 1) * (instrument.basePrice < 500 ? 1.5 : 0.85),
    );
    bars.push({
      time: SESSION_OPEN_UTC + i * 60_000,
      open: round(previous, 2),
      high: round(high, 2),
      low: round(low, 2),
      close: round(close, 2),
      volume,
    });
    previous = close;
  }
  return bars;
}

function previousStrength(index: number, strength: number | null): number | null {
  if (strength === null) return null;
  const jitter = Math.sin(index * 1.7 + 1.2) * 0.18;
  if (index % 17 === 3) return null;
  return round(strength - jitter, 4);
}

export function buildDemoMarket(mode: DataMode = "DEMO"): MarketSnapshot {
  const instruments = INSTRUMENTS;
  const drafts: StockSnapshot[] = instruments.map((instrument, index) => {
    const daily = generateDaily(instrument, index);
    const prevClose = daily[daily.length - 1].close;
    const bars1m = generateIntraday(instrument, index, daily, prevClose);
    const { baseline, count } = baselineFromDaily(daily);
    const last = bars1m[bars1m.length - 1].close;
    const open = bars1m[0].open;
    let high = -Infinity;
    let low = Infinity;
    for (const b of bars1m) {
      high = Math.max(high, b.high);
      low = Math.min(low, b.low);
    }
    const strength = calculateStrength(open, high, low, last, baseline, count);
    const changePct = dailyReturn(last, prevClose) ?? 0;
    const setups = detectSetups(instrument.id, bars1m, instrument.tickSize);
    const vwapResult = sessionVwap(bars1m);
    const momentumPct = sessionMomentum(bars1m, last);
    const turnover = sessionTurnover(bars1m, last);
    const baseOiPct = Math.sin(index * 0.73 + 1.4) * 9 + (strength ?? 0) * 2.5;
    const intendedOiPct = strength === 0
      ? round(Math.abs(baseOiPct) * 0.15, 1)
      : round(3 + Math.abs(baseOiPct) + ((index % 7 === 0) ? -12 : 0), 1);
    const previousOi = Math.round(80_000 + Math.abs(Math.sin(index * 1.91 + 0.3)) * 900_000);
    const latestOi = Math.max(1, Math.round(previousOi * (1 + intendedOiPct / 100)));
    const oiChangePct = round(((latestOi - previousOi) / previousOi) * 100, 1);
    const oi = {
      latest: latestOi,
      previous: previousOi,
      change: latestOi - previousOi,
      changePct: oiChangePct,
      volume: Math.round(turnover ? turnover / Math.max(1, last) : 0),
      asOf: "14:25 IST",
      source: "Deterministic demo OI",
    };
    const liquidity = calculateLiquidity({ strength, momentumPct, oiChangePct, turnover });
    const gapPct = Math.abs((open - prevClose) / prevClose) * 100;
    const baselinePct = (baseline / prevClose) * 100;
    const anomalous =
      index === 39 ||
      gapPct > 3 * baselinePct ||
      Math.abs(changePct) > 4 * baselinePct;
    const anomaly = anomalous
      ? index === 39
        ? "Large opening gap (demo anomaly)"
        : "Move outside typical range"
      : null;
    return {
      instrument,
      bars1m,
      bars5m: [],
      daily,
      prevClose,
      last,
      open,
      changePct: round(changePct, 2),
      strength,
      strengthState: strength === null ? "unavailable" : "fresh",
      percentile: null,
      rank: null,
      rankMovement: null,
      isNew: false,
      freshness: "fresh",
      anomaly,
      setups,
      currentBullish: currentSetup(setups, "bullish"),
      currentBearish: currentSetup(setups, "bearish"),
      vwap: vwapResult.vwap,
      baseline: round(baseline, 2),
      candidateReason: "",
      candidate: false,
      vwapCoverage: vwapResult.coverage,
      oi,
      oiState: "fresh",
      liquidity,
      liquidityState: liquidity ? "fresh" : "unavailable",
      barsPartial: false,
      historyCount: daily.length,
    };
  });

  const valid = drafts.filter((s) => s.strength !== null).map((s) => ({ id: s.instrument.id, strength: s.strength! }));
  const percentiles = percentileMap(valid);
  const previousValid = drafts
    .map((s, i) => ({ id: s.instrument.id, strength: previousStrength(i, s.strength) }))
    .filter((s): s is { id: string; strength: number } => s.strength !== null);
  const currentRanks = new Map<string, number>();
  const previousRanks = new Map<string, number>();
  for (const side of ["bullish", "bearish"] as const) {
    const current = drafts
      .filter((s): s is StockSnapshot & { strength: number } => s.strength !== null)
      .map((s) => ({ id: s.instrument.id, strength: s.strength }));
    const previous = previousValid.map((s) => ({
      id: s.id,
      strength: s.strength,
      previousRank: null,
    }));
    const sorted = current
      .filter((s) => (side === "bullish" ? s.strength > 0 : s.strength < 0))
      .sort((a, b) => Math.abs(b.strength) - Math.abs(a.strength) || a.id.localeCompare(b.id));
    sorted.forEach((s, i) => currentRanks.set(`${side}:${s.id}`, i + 1));
    const sortedPrev = previous
      .filter((s) => (side === "bullish" ? s.strength > 0 : s.strength < 0))
      .sort((a, b) => Math.abs(b.strength) - Math.abs(a.strength) || a.id.localeCompare(b.id));
    sortedPrev.forEach((s, i) => previousRanks.set(`${side}:${s.id}`, i + 1));
  }

  for (const stock of drafts) {
    stock.percentile = percentiles.get(stock.instrument.id) ?? null;
    const side = (stock.strength ?? 0) > 0 ? "bullish" : "bearish";
    stock.rank = stock.strength === null || stock.strength === 0 ? null : currentRanks.get(`${side}:${stock.instrument.id}`) ?? null;
    const prevRank = stock.strength === null || stock.strength === 0 ? null : previousRanks.get(`${side}:${stock.instrument.id}`) ?? null;
    stock.isNew = stock.rank !== null && prevRank === null;
    stock.rankMovement = stock.rank !== null && prevRank !== null ? prevRank - stock.rank : null;
  }

  const sectors = [...new Set(instruments.map((i) => i.sector))];
  const preliminary = selectCandidates(drafts);
  const selectedIds = new Set([...preliminary.bullish, ...preliminary.bearish].map((s) => s.instrument.id));
  for (const stock of drafts) {
    stock.candidate = selectedIds.has(stock.instrument.id);
    stock.candidateReason = candidateReason(stock, stock.candidate);
  }

  const advancing = drafts.filter((s) => s.freshness === "fresh" && s.last > s.prevClose).length;
  const declining = drafts.filter((s) => s.freshness === "fresh" && s.last < s.prevClose).length;
  const unchanged = drafts.filter((s) => s.freshness === "fresh" && s.last === s.prevClose).length;
  const stale = drafts.filter((s) => s.freshness === "stale").length;

  return {
    mode,
    scope: "demo:public",
    source: mode === "DEMO" ? "Deterministic demo dataset" : "Demo dataset replayed as historical",
    sessionId: `NSE-FNO-${SESSION_DATE}`,
    sessionDate: SESSION_DATE,
    asOf: "14:25 IST",
    dataAsOf: AS_OF_UTC,
    calculationVersion: "mvp-1.1.0",
    snapshotVersion: 1847,
    coverage: drafts.filter((s) => s.freshness === "fresh").length,
    universeSize: drafts.length,
    oiCoverage: drafts.filter((s) => s.oi !== null).length,
    oiSource: "Deterministic demo OI",
    oiAsOf: "14:25 IST",
    health: "HEALTHY",
    sessionState: "open",
    stocks: drafts,
    sectors: calculateSectorFlow(drafts, sectors),
    breadth: { advancing, declining, unchanged, stale },
    candidates: {
      bullish: preliminary.bullish,
      bearish: preliminary.bearish,
    },
  };
}

let cached: MarketSnapshot | null = null;
export function getDemoMarket(mode: DataMode = "DEMO"): MarketSnapshot {
  if (cached && cached.mode === mode) return cached;
  cached = buildDemoMarket(mode);
  return cached;
}

export const DEMO_AS_OF = AS_OF_UTC;
export const DEMO_SESSION_DATE = SESSION_DATE;
export const SESSION_OPEN = SESSION_OPEN_UTC;
