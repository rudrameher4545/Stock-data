import type { Bar, DailyBar, DataMode, FeedHealth, MarketSnapshot, StockSnapshot } from "./types";
import {
  baselineFromDaily,
  calculateSectorFlow,
  calculateStrength,
  candidateReason,
  dailyReturn,
  istTimeLabel,
  percentileMap,
  round,
  selectCandidates,
  sessionVwap,
  todayIst,
  IST_OFFSET_MS,
} from "./calculations";
import { currentSetup, detectSetups } from "./orderblocks";
import { calculateLiquidity, sessionMomentum, sessionTurnover } from "./liquidity";
import { sampleBars } from "./xray";
import { getNseOi } from "./nse-oi";
import { INSTRUMENTS, LIVE_SYMBOL_OVERRIDES, SECTORS } from "./universe";

const YAHOO_HOSTS = ["query1.finance.yahoo.com", "query2.finance.yahoo.com"];
const DAILY_TTL = 4 * 60 * 60_000;
const SNAPSHOT_TTL = 30_000;
const FETCH_CONCURRENCY = 6;
const SPARK_BARS = 30;
const OI_SOURCE = "NSE OI-spurts · public endpoint (unofficial)";
const FRESH_MS = 180_000;
const DAILY_CACHE = new Map<string, { bars: DailyBar[]; at: number }>();
let snapshotCache: { snapshot: MarketSnapshot; at: number } | null = null;
let inflightBuild: Promise<MarketSnapshot> | null = null;
let snapshotVersion = 2000;
let previousRanks = new Map<string, number>();
let lastStocks = new Map<string, StockSnapshot>();
let lastBars = new Map<string, Bar[]>();

interface YahooResult {
  meta: {
    symbol?: string;
    regularMarketPrice?: number;
    regularMarketTime?: number;
    chartPreviousClose?: number;
    previousClose?: number;
    longName?: string;
    shortName?: string;
  };
  timestamp?: number[];
  indicators?: { quote?: Array<{ open?: Array<number | null>; high?: Array<number | null>; low?: Array<number | null>; close?: Array<number | null>; volume?: Array<number | null> }> };
}

export function parseYahooBars(result: YahooResult): Bar[] {
  const stamps = result.timestamp ?? [];
  const quote = result.indicators?.quote?.[0];
  if (!quote) return [];
  const bars: Bar[] = [];
  for (let i = 0; i < stamps.length; i++) {
    const open = quote.open?.[i];
    const high = quote.high?.[i];
    const low = quote.low?.[i];
    const close = quote.close?.[i];
    if (![open, high, low, close].every((v) => typeof v === "number" && Number.isFinite(v))) continue;
    if (!(high! >= low!) || high! < Math.max(open!, close!) || low! > Math.min(open!, close!) || !(open! > 0) || !(close! > 0)) continue;
    bars.push({ time: stamps[i] * 1000, open: open!, high: high!, low: low!, close: close!, volume: Math.max(0, quote.volume?.[i] ?? 0) });
  }
  const seen = new Set<number>();
  return bars.filter((bar) => (seen.has(bar.time) ? false : (seen.add(bar.time), true))).sort((a, b) => a.time - b.time);
}

async function fetchChart(symbol: string, interval: "1m" | "1d", range: "1d" | "3mo"): Promise<YahooResult> {
  const yahooSymbol = `${LIVE_SYMBOL_OVERRIDES[symbol] ?? symbol}.NS`;
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const host = YAHOO_HOSTS[attempt % YAHOO_HOSTS.length];
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=${interval}&range=${range}&includePrePost=false`;
      const response = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 MarketFlow/1.0", Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = (await response.json()) as { chart?: { result?: YahooResult[]; error?: { description?: string } } };
      const result = json.chart?.result?.[0];
      if (!result) throw new Error(json.chart?.error?.description ?? "No chart result");
      return result;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (lastError.message === "No data found, symbol may be delisted") break;
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
    }
  }
  throw lastError ?? new Error("Yahoo request failed");
}

async function dailyBars(symbol: string): Promise<DailyBar[]> {
  const cached = DAILY_CACHE.get(symbol);
  if (cached && Date.now() - cached.at < DAILY_TTL) return cached.bars;
  const result = await fetchChart(symbol, "1d", "3mo");
  const bars = parseYahooBars(result).map((bar) => ({
    date: todayIst(bar.time),
    open: bar.open,
    high: bar.high,
    low: bar.low,
    close: bar.close,
    volume: bar.volume,
  }));
  DAILY_CACHE.set(symbol, { bars, at: Date.now() });
  return bars;
}

function sessionState(now = Date.now()): MarketSnapshot["sessionState"] {
  const ist = new Date(now + IST_OFFSET_MS);
  const day = ist.getUTCDay();
  if (day === 0 || day === 6) return "closed";
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  if (minutes < 9 * 60 + 15) return "pre-open";
  if (minutes < 15 * 60 + 30) return "open";
  return "closed";
}

function placeholder(instrument: StockSnapshot["instrument"], error: string): StockSnapshot {
  return {
    instrument, bars1m: [], bars5m: [], daily: [], prevClose: 0, last: 0, open: 0, changePct: 0,
    strength: null, strengthState: "unavailable", percentile: null, rank: null, rankMovement: null,
    isNew: false, freshness: "stale", anomaly: error, setups: [], currentBullish: null, currentBearish: null,
    vwap: null, baseline: 0, candidateReason: "stale_data", candidate: false, vwapCoverage: 0,
    oi: null, oiState: "unavailable", liquidity: null, liquidityState: "unavailable",
    barsPartial: false, historyCount: 0,
  };
}

export function getCachedBars(instrumentId: string): Bar[] | null {
  return lastBars.get(instrumentId) ?? null;
}

export interface XrayTrailPayload {
  version: number;
  asOf: string;
  trails: Record<string, number[]>;
}

/** Full-session percentage paths for the X-Ray view, built from the cached bars. */
export function getXrayTrails(): XrayTrailPayload | null {
  const trails: Record<string, number[]> = {};
  for (const instrument of INSTRUMENTS) {
    const bars = lastBars.get(instrument.id);
    if (!bars || bars.length < 10) continue;
    const base = lastStocks.get(instrument.id)?.prevClose || bars[0].open;
    if (!(base > 0)) continue;
    trails[instrument.id] = sampleBars(bars, 72).map((bar) => round(((bar.close - base) / base) * 100, 3));
  }
  if (!Object.keys(trails).length) return null;
  return {
    version: snapshotVersion,
    asOf: snapshotCache?.snapshot.asOf ?? "",
    trails,
  };
}

function assignRanks(stocks: StockSnapshot[]): Map<string, number> {
  const valid = stocks.filter((s): s is StockSnapshot & { strength: number } => s.strength !== null);
  const percentiles = percentileMap(valid.map((s) => ({ id: s.instrument.id, strength: s.strength })));
  const nextRanks = new Map<string, number>();
  const hadPrevious = previousRanks.size > 0;
  for (const side of ["bullish", "bearish"] as const) {
    const ordered = valid
      .filter((s) => (side === "bullish" ? s.strength > 0 : s.strength < 0))
      .sort((a, b) => Math.abs(b.strength) - Math.abs(a.strength) || a.instrument.id.localeCompare(b.instrument.id));
    ordered.forEach((stock, index) => {
      const key = `${side}:${stock.instrument.id}`;
      const previous = previousRanks.get(key);
      stock.rank = index + 1;
      stock.rankMovement = hadPrevious && previous !== undefined ? previous - (index + 1) : null;
      stock.isNew = hadPrevious && previous === undefined;
      nextRanks.set(key, index + 1);
    });
  }
  for (const stock of stocks) stock.percentile = percentiles.get(stock.instrument.id) ?? null;
  previousRanks = nextRanks;
  return nextRanks;
}

async function mapLimit<T>(items: T[], limit: number, task: (item: T) => Promise<void>) {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await task(queue.shift()!);
  });
  await Promise.all(workers);
}

export async function buildLiveMarket(): Promise<MarketSnapshot> {
  const now = Date.now();
  const state = sessionState(now);
  const stocks: StockSnapshot[] = [];
  const failures: string[] = [];
  const oi = await getNseOi();
  const oiRows = oi?.rows ?? new Map();
  const oiAsOf = oi?.asOf ?? "";

  await mapLimit(INSTRUMENTS, FETCH_CONCURRENCY, async (instrument) => {
    const sourceSymbol = LIVE_SYMBOL_OVERRIDES[instrument.symbol] ?? instrument.symbol;
    try {
      const intraday = await fetchChart(instrument.symbol, "1m", "1d");
      let daily = await dailyBars(instrument.symbol);
      const allBars = parseYahooBars(intraday);
      // Ignore a forming final bar; only completed one-minute bars can enter calculations.
      const bars = allBars.filter((bar) => bar.time + 60_000 <= now + 2_000);
      if (!bars.length) throw new Error("No completed intraday bars");
      const last = bars[bars.length - 1];
      const sessionDate = todayIst(last.time);
      daily = daily.filter((bar) => bar.date < sessionDate);
      const cutoff = new Date(`${sessionDate}T00:00:00.000Z`).getTime() - 49 * 86_400_000;
      daily = daily.filter((bar) => new Date(`${bar.date}T00:00:00.000Z`).getTime() >= cutoff);
      const { baseline, count } = baselineFromDaily(daily);
      const prevClose = intraday.meta.chartPreviousClose ?? intraday.meta.previousClose ?? daily[daily.length - 1]?.close ?? last.close;
      const open = bars[0].open;
      const high = Math.max(...bars.map((bar) => bar.high));
      const low = Math.min(...bars.map((bar) => bar.low));
      const strength = calculateStrength(open, high, low, last.close, baseline, count);
      const changePct = dailyReturn(last.close, prevClose) ?? 0;
      const setups = detectSetups(instrument.id, bars, instrument.tickSize);
      const vwap = sessionVwap(bars);
      const momentumPct = sessionMomentum(bars, last.close);
      const turnover = sessionTurnover(bars, last.close);
      const oiRow = oiRows.get(instrument.symbol) ?? null;
      const oiChangePct = oiRow?.changePct ?? null;
      const liquidity = calculateLiquidity({ strength, momentumPct, oiChangePct, turnover });
      const oiSnapshot = oiRow ? {
        latest: oiRow.latest, previous: oiRow.previous, change: oiRow.change,
        changePct: oiRow.changePct, volume: oiRow.volume, asOf: oiAsOf, source: OI_SOURCE,
      } : null;
      lastBars.set(instrument.id, bars);
      const gapPct = prevClose > 0 ? (Math.abs(open - prevClose) / prevClose) * 100 : 0;
      const baselinePct = prevClose > 0 ? (baseline / prevClose) * 100 : 0;
      const anomaly = baselinePct > 0 && (gapPct > 3 * baselinePct || Math.abs(changePct) > 4 * baselinePct)
        ? "Movement outside typical range"
        : null;
      const age = now - (last.time + 60_000);
      const freshness = state === "open" && age > FRESH_MS ? "stale" : "fresh";
      const stock: StockSnapshot = {
        instrument,
        bars1m: bars.slice(-SPARK_BARS), bars5m: [], daily: [], prevClose: round(prevClose, 2), last: round(last.close, 2), open: round(open, 2),
        changePct: round(changePct, 2), strength, strengthState: strength === null ? "unavailable" : "fresh",
        percentile: null, rank: null, rankMovement: null, isNew: false, freshness, anomaly, setups,
        currentBullish: currentSetup(setups, "bullish"), currentBearish: currentSetup(setups, "bearish"),
        vwap: vwap.vwap, baseline: round(baseline, 2), candidateReason: "", candidate: false, vwapCoverage: vwap.coverage,
        oi: oiSnapshot, oiState: oiSnapshot ? "fresh" : "unavailable",
        liquidity, liquidityState: liquidity ? "fresh" : "unavailable",
        barsPartial: true, historyCount: count,
      };
      stocks.push(stock);
    } catch (error) {
      failures.push(`${sourceSymbol}: ${error instanceof Error ? error.message : "unavailable"}`);
      const prior = lastStocks.get(instrument.id);
      if (prior) {
        stocks.push({ ...prior, freshness: "stale", barsPartial: true });
      } else {
        stocks.push(placeholder(instrument, "Live source unavailable for this symbol"));
      }
    }
  });

  // Keep the original universe order for deterministic presentation.
  const order = new Map(INSTRUMENTS.map((instrument, index) => [instrument.id, index]));
  stocks.sort((a, b) => (order.get(a.instrument.id) ?? 0) - (order.get(b.instrument.id) ?? 0));
  assignRanks(stocks);
  const candidates = selectCandidates(stocks);
  const selected = new Set([...candidates.bullish, ...candidates.bearish].map((s) => s.instrument.id));
  for (const stock of stocks) {
    stock.candidate = selected.has(stock.instrument.id);
    stock.candidateReason = candidateReason(stock, stock.candidate);
  }
  lastStocks = new Map(stocks.filter((s) => s.bars1m.length > 0).map((s) => [s.instrument.id, s]));

  const fresh = stocks.filter((s) => s.freshness === "fresh" && s.bars1m.length > 0);
  const stale = stocks.length - fresh.length;
  const latest = stocks.reduce((max, s) => Math.max(max, s.bars1m.at(-1)?.time ?? 0), 0);
  const dataAsOf = Math.max(latest + 60_000, ...stocks.map((s) => s.bars1m.at(-1)?.time ?? 0));
  const sessionDate = latest ? todayIst(latest) : todayIst(now);
  const ageSeconds = Math.max(0, Math.round((now - dataAsOf) / 1000));
  let health: FeedHealth = "HEALTHY";
  if (!fresh.length) health = "DISCONNECTED";
  else if (state === "open" && ageSeconds > 180) health = "STALE";
  else if (stale > 0) health = "PARTIAL";

  const advancing = fresh.filter((s) => s.last > s.prevClose).length;
  const declining = fresh.filter((s) => s.last < s.prevClose).length;
  const unchanged = fresh.length - advancing - declining;
  snapshotVersion += 1;

  return {
    mode: "LIVE" as DataMode,
    scope: oi ? "live:yahoo+nse-oi:nse-fno" : "live:yahoo:nse-fno",
    source: oi ? "Yahoo Finance NSE charts + NSE OI spurts (unofficial public endpoints)" : "Yahoo Finance · public NSE chart endpoint (unofficial)",
    sessionId: `NSE-FNO-${sessionDate}`,
    sessionDate,
    asOf: `${istTimeLabel(dataAsOf)} IST`,
    dataAsOf,
    calculationVersion: "mvp-1.1.0-live",
    snapshotVersion,
    coverage: fresh.length,
    universeSize: stocks.length,
    oiCoverage: stocks.filter((s) => s.oi !== null).length,
    oiSource: oi ? OI_SOURCE : "NSE OI unavailable",
    oiAsOf,
    health,
    sessionState: state,
    stocks,
    sectors: calculateSectorFlow(stocks, SECTORS),
    breadth: { advancing, declining, unchanged, stale },
    candidates,
  };
}

export async function getLiveMarket(force = false): Promise<MarketSnapshot> {
  if (!force && snapshotCache && Date.now() - snapshotCache.at < SNAPSHOT_TTL) return snapshotCache.snapshot;
  if (!inflightBuild) {
    inflightBuild = buildLiveMarket()
      .then((snapshot) => {
        snapshotCache = { snapshot, at: Date.now() };
        return snapshot;
      })
      .finally(() => { inflightBuild = null; });
  }
  return inflightBuild;
}
