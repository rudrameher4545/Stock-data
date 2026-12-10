export type Side = "bullish" | "bearish";
export type DataMode = "DEMO" | "HISTORICAL" | "DELAYED" | "LIVE";
export type FeedHealth = "HEALTHY" | "PARTIAL" | "STALE" | "DISCONNECTED";
export type InstrumentType = "CASH" | "FUTURES";
export type SetupStatus = "active" | "invalidated" | "expired";
export type SetupInteraction = "untested" | "retested";

export interface Bar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface DailyBar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Instrument {
  id: string;
  symbol: string;
  name: string;
  sector: string;
  type: "CASH";
  tickSize: number;
  basePrice: number;
}

export interface Level {
  id: string;
  price: number;
  source: string;
  kind: "ahead" | "behind";
  crossed?: boolean;
}

export interface Setup {
  id: string;
  instrumentId: string;
  side: Side;
  originAt: number;
  detectedAt: number;
  zoneHigh: number;
  zoneLow: number;
  invalidation: number;
  status: SetupStatus;
  interaction: SetupInteraction;
  levelsAhead: Level[];
  levelsBehind: Level[];
  riskReward: number | null;
  atr: number;
  breakBarTime: number;
  invalidationAt?: number;
  retestedAt?: number;
}

export interface OiSnapshot {
  latest: number;
  previous: number;
  change: number;
  changePct: number | null;
  volume: number;
  asOf: string;
  source: string;
}

export interface LiquiditySnapshot {
  score: number;
  band: "hot" | "active" | "watch" | "low" | "choppy";
  momentumPct: number | null;
  turnover: number | null;
  components: { strength: number; oi: number; momentum: number; turnover: number };
}

export interface StockSnapshot {
  instrument: Instrument;
  bars1m: Bar[];
  bars5m: Bar[];
  daily: DailyBar[];
  prevClose: number;
  last: number;
  open: number;
  changePct: number;
  strength: number | null;
  strengthState: "fresh" | "unavailable";
  percentile: number | null;
  rank: number | null;
  rankMovement: number | null;
  isNew: boolean;
  freshness: "fresh" | "stale";
  anomaly: string | null;
  setups: Setup[];
  currentBullish: Setup | null;
  currentBearish: Setup | null;
  vwap: number | null;
  baseline: number;
  candidateReason: string;
  candidate: boolean;
  vwapCoverage: number;
  oi: OiSnapshot | null;
  oiState: "fresh" | "unavailable";
  liquidity: LiquiditySnapshot | null;
  liquidityState: "fresh" | "unavailable";
  barsPartial: boolean;
  historyCount: number;
}

export interface SectorFlow {
  sector: string;
  count: number;
  freshCount: number;
  avgReturn: number | null;
  avgStrength: number | null;
  advancing: number;
  declining: number;
  unchanged: number;
  coverage: number;
  lowCoverage: boolean;
}

export interface MarketSnapshot {
  mode: DataMode;
  scope: string;
  source: string;
  sessionId: string;
  sessionDate: string;
  asOf: string;
  dataAsOf: number;
  calculationVersion: string;
  snapshotVersion: number;
  coverage: number;
  universeSize: number;
  oiCoverage: number;
  oiSource: string;
  oiAsOf: string;
  health: FeedHealth;
  sessionState: "pre-open" | "open" | "closed" | "holiday";
  stocks: StockSnapshot[];
  sectors: SectorFlow[];
  breadth: { advancing: number; declining: number; unchanged: number; stale: number };
  candidates: { bullish: StockSnapshot[]; bearish: StockSnapshot[] };
}
