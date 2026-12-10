import type { InstrumentType } from "./types";

export interface Trade {
  id: string;
  symbol: string;
  instrumentType: InstrumentType;
  side: "LONG" | "SHORT";
  quantity: number;
  entryPrice: number;
  exitPrice: number | null;
  entryAt: string;
  exitAt: string | null;
  fees: number;
  setupTag: string;
  notes: string;
  lotSize?: number | null;
  lots?: number | null;
  sample?: boolean;
}

export const SETUP_TAGS = [
  "Order block retest",
  "Opening range break",
  "Sector momentum",
  "VWAP reclaim",
  "Failed breakout",
  "Other",
];

export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function isClosed(trade: Trade): boolean {
  return trade.exitPrice !== null && trade.exitAt !== null;
}

export function grossPnl(trade: Trade): number | null {
  if (!isClosed(trade)) return null;
  const diff = trade.side === "LONG" ? trade.exitPrice! - trade.entryPrice : trade.entryPrice - trade.exitPrice!;
  return roundMoney(diff * trade.quantity);
}

export function netPnl(trade: Trade): number | null {
  const gross = grossPnl(trade);
  if (gross === null) return null;
  return roundMoney(gross - (Number.isFinite(trade.fees) ? trade.fees : 0));
}

/** IST is a fixed UTC+5:30 offset; close day determines calendar attribution. */
export function istDay(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  return new Date(ms + 5.5 * 3600_000).toISOString().slice(0, 10);
}

export function journalSummary(trades: Trade[]) {
  const closed = trades.filter(isClosed);
  const nets = closed.map((t) => netPnl(t) ?? 0);
  const totalNet = roundMoney(nets.reduce((a, b) => a + b, 0));
  const wins = nets.filter((n) => n > 0);
  const losses = nets.filter((n) => n < 0);
  const breakeven = nets.filter((n) => n === 0).length;
  return {
    totalNet,
    completed: closed.length,
    open: trades.length - closed.length,
    winRate: closed.length ? roundMoney((wins.length / closed.length) * 100) : null,
    avgWin: wins.length ? roundMoney(wins.reduce((a, b) => a + b, 0) / wins.length) : null,
    avgLoss: losses.length ? roundMoney(losses.reduce((a, b) => a + b, 0) / losses.length) : null,
    wins: wins.length,
    losses: losses.length,
    breakeven,
    totalFees: roundMoney(closed.reduce((sum, t) => sum + (t.fees || 0), 0)),
  };
}

export function calendarMap(trades: Trade[]): Map<string, { net: number; count: number }> {
  const map = new Map<string, { net: number; count: number }>();
  for (const trade of trades) {
    if (!isClosed(trade)) continue;
    const day = istDay(trade.exitAt!);
    if (!day) continue;
    const current = map.get(day) ?? { net: 0, count: 0 };
    current.net = roundMoney(current.net + (netPnl(trade) ?? 0));
    current.count += 1;
    map.set(day, current);
  }
  return map;
}

export function setupBreakdown(trades: Trade[]) {
  const closed = trades.filter(isClosed);
  const map = new Map<string, { trades: number; net: number; wins: number }>();
  for (const t of closed) {
    const row = map.get(t.setupTag) ?? { trades: 0, net: 0, wins: 0 };
    row.trades += 1;
    row.net = roundMoney(row.net + (netPnl(t) ?? 0));
    if ((netPnl(t) ?? 0) > 0) row.wins += 1;
    map.set(t.setupTag, row);
  }
  return [...map.entries()]
    .map(([tag, row]) => ({ tag, ...row, winRate: row.trades ? roundMoney((row.wins / row.trades) * 100) : null }))
    .sort((a, b) => b.trades - a.trades);
}

export function validateTrade(input: Omit<Trade, "id" | "sample">): string | null {
  if (!input.symbol.trim()) return "Choose an instrument.";
  if (!(input.quantity > 0)) return "Quantity must be positive.";
  if (!(input.entryPrice > 0)) return "Entry price must be positive.";
  if (input.exitPrice !== null && !(input.exitPrice > 0)) return "Exit price must be positive.";
  if (!(input.fees >= 0)) return "Costs cannot be negative.";
  if (!input.entryAt) return "Entry time is required.";
  if (input.exitPrice !== null && !input.exitAt) return "Add an exit time to close the trade.";
  if (input.exitAt && input.exitPrice === null) return "Add an exit price to close the trade.";
  if (input.exitAt && Date.parse(input.exitAt) < Date.parse(input.entryAt)) {
    return "Exit time cannot be before entry time.";
  }
  if (input.instrumentType === "FUTURES" && input.lots != null && input.lotSize != null) {
    if (input.lots <= 0 || input.lotSize <= 0) return "Lots and lot size must be positive.";
  }
  return null;
}

export function sampleTrades(): Trade[] {
  const mk = (t: Omit<Trade, "id" | "sample">): Trade => ({ ...t, id: `sample-${t.symbol}-${t.exitAt ?? t.entryAt}`, sample: true });
  return [
    mk({ symbol: "HDFCBANK", instrumentType: "CASH", side: "LONG", quantity: 40, entryPrice: 1634.2, exitPrice: 1668.4, entryAt: "2026-11-03T09:42:00+05:30", exitAt: "2026-11-03T13:18:00+05:30", fees: 182.5, setupTag: "Order block retest", notes: "Sample trade. Waited for the zone retest and held through the sector move." }),
    mk({ symbol: "INFY", instrumentType: "FUTURES", side: "SHORT", quantity: 200, entryPrice: 1602.5, exitPrice: 1576.25, entryAt: "2026-11-04T10:05:00+05:30", exitAt: "2026-11-04T14:12:00+05:30", fees: 244, setupTag: "Failed breakout", notes: "Sample trade. Bearish setup confirmed after the opening range failed.", lotSize: 50, lots: 4 }),
    mk({ symbol: "TATASTEEL", instrumentType: "CASH", side: "LONG", quantity: 500, entryPrice: 168.4, exitPrice: 165.9, entryAt: "2026-11-04T09:58:00+05:30", exitAt: "2026-11-04T12:35:00+05:30", fees: 96, setupTag: "VWAP reclaim", notes: "Sample trade. Reclaim did not hold; invalidation respected." }),
    mk({ symbol: "BHARTIARTL", instrumentType: "CASH", side: "SHORT", quantity: 55, entryPrice: 1742.8, exitPrice: 1716.1, entryAt: "2026-11-02T11:02:00+05:30", exitAt: "2026-11-02T14:55:00+05:30", fees: 148, setupTag: "Sector momentum", notes: "Sample trade. Telecom participation was one-sided through the afternoon." }),
    mk({ symbol: "LT", instrumentType: "FUTURES", side: "LONG", quantity: 150, entryPrice: 3612, exitPrice: 3668.5, entryAt: "2026-10-30T09:55:00+05:30", exitAt: "2026-10-30T15:08:00+05:30", fees: 318, setupTag: "Opening range break", notes: "Sample trade. Multi-hour trend day; exited before the close.", lotSize: 50, lots: 3 }),
    mk({ symbol: "SUNPHARMA", instrumentType: "CASH", side: "LONG", quantity: 60, entryPrice: 1694.3, exitPrice: 1688.9, entryAt: "2026-10-29T10:28:00+05:30", exitAt: "2026-10-29T13:40:00+05:30", fees: 110, setupTag: "Order block retest", notes: "Sample trade. Small loss after costs." }),
    mk({ symbol: "ITC", instrumentType: "CASH", side: "LONG", quantity: 250, entryPrice: 466.2, exitPrice: 466.2, entryAt: "2026-10-28T10:14:00+05:30", exitAt: "2026-10-28T14:32:00+05:30", fees: 92, setupTag: "Other", notes: "Sample breakeven trade. Fees make net results negative." }),
    mk({ symbol: "HAL", instrumentType: "CASH", side: "LONG", quantity: 20, entryPrice: 4298.5, exitPrice: null, entryAt: "2026-11-05T10:02:00+05:30", exitAt: null, fees: 74, setupTag: "Order block retest", notes: "Sample open trade. Current candidate in the demo snapshot." }),
    mk({ symbol: "BPCL", instrumentType: "FUTURES", side: "SHORT", quantity: 300, entryPrice: 326.4, exitPrice: null, entryAt: "2026-11-05T11:12:00+05:30", exitAt: null, fees: 128, setupTag: "Sector momentum", notes: "Sample open trade.", lotSize: 100, lots: 3 }),
  ];
}
