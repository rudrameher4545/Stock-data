import type { Bar, Level, Setup, Side } from "./types";
import { round, setupRiskReward } from "./calculations";

export function aggregateBars(bars: Bar[], minutes: number): Bar[] {
  const out: Bar[] = [];
  const size = minutes * 60_000;
  let current: Bar | null = null;
  for (const bar of bars) {
    const bucket = Math.floor(bar.time / size) * size;
    if (!current || current.time !== bucket) {
      if (current) out.push(current);
      current = {
        time: bucket,
        open: bar.open,
        high: bar.high,
        low: bar.low,
        close: bar.close,
        volume: bar.volume,
      };
    } else {
      current.high = Math.max(current.high, bar.high);
      current.low = Math.min(current.low, bar.low);
      current.close = bar.close;
      current.volume += bar.volume;
    }
  }
  if (current) out.push(current);
  return out;
}

function trueRange(bar: Bar, prevClose: number): number {
  return Math.max(bar.high - bar.low, Math.abs(bar.high - prevClose), Math.abs(bar.low - prevClose));
}

function atrAt(bars: Bar[], breakIndex: number): number | null {
  if (breakIndex < 14) return null;
  let sum = 0;
  for (let i = breakIndex - 14; i < breakIndex; i++) {
    sum += trueRange(bars[i], bars[i - 1]?.close ?? bars[i].open);
  }
  return sum / 14;
}

interface Swing {
  index: number;
  price: number;
  confirmedAt: number;
  broken: boolean;
}

interface SetupDraft {
  setup: Setup;
  zoneLow: number;
  zoneHigh: number;
  side: Side;
}

const MAX_LEVELS_AHEAD = 2;
const MAX_LEVELS_BEHIND = 3;

export function detectSetups(instrumentId: string, bars1m: Bar[], tickSize: number): Setup[] {
  const bars = aggregateBars(bars1m, 5);
  const setups: Setup[] = [];
  const swingsHigh: Swing[] = [];
  const swingsLow: Swing[] = [];
  const activeZones: SetupDraft[] = [];
  const brokenBoundary = new Map<string, number>();
  let hasSwingHigh = false;
  let hasSwingLow = false;
  const openingRangeHigh = bars.length >= 3 ? Math.max(bars[0].high, bars[1].high, bars[2].high) : null;
  const openingRangeLow = bars.length >= 3 ? Math.min(bars[0].low, bars[1].low, bars[2].low) : null;
  const openingRangeEnd = bars.length >= 3 ? bars[2].time : null;

  const latestSwingHigh = () => [...swingsHigh].reverse().find((s) => !s.broken) ?? null;
  const latestSwingLow = () => [...swingsLow].reverse().find((s) => !s.broken) ?? null;

  const makeSetup = (j: number, side: Side, oppositeIndex: number): Setup | null => {
    const breakBar = bars[j];
    const atr = atrAt(bars, j);
    if (atr === null || !(atr > 0)) return null;
    const range = breakBar.high - breakBar.low;
    const body = Math.abs(breakBar.close - breakBar.open);
    const tr = trueRange(breakBar, bars[j - 1]?.close ?? breakBar.open);
    if (!(range > 0) || body / range < 0.6 || tr < 1.2 * atr) return null;
    const candle = bars[oppositeIndex];
    const zoneHigh = candle.high;
    const zoneLow = candle.low;
    if (side === "bullish") {
      for (let k = oppositeIndex + 1; k < j; k++) if (bars[k].close < zoneLow) return null;
      if (breakBar.close <= zoneHigh) return null;
    } else {
      for (let k = oppositeIndex + 1; k < j; k++) if (bars[k].close > zoneHigh) return null;
      if (breakBar.close >= zoneLow) return null;
    }
    const zone = side === "bullish" ? zoneHigh : zoneLow;
    const invalidation = side === "bullish" ? zoneLow - tickSize : zoneHigh + tickSize;
    const highSoFar = Math.max(...bars.slice(0, j + 1).map((b) => b.high));
    const lowSoFar = Math.min(...bars.slice(0, j + 1).map((b) => b.low));

    const candidates: Array<{ price: number; source: string; known: number }> = [];
    if (side === "bullish") {
      if (hasSwingHigh) {
        swingsHigh.filter((s) => s.confirmedAt <= j).forEach((s) =>
          candidates.push({ price: s.price, source: `Swing high ${s.index}`, known: s.confirmedAt }),
        );
      }
      if (highSoFar > zone) candidates.push({ price: highSoFar, source: "Session high", known: j });
      activeZones
        .filter((z) => z.side === "bearish" && z.zoneLow > zone)
        .forEach((z) => candidates.push({ price: z.zoneLow, source: "Opposing zone", known: z.setup.detectedAt }));
    } else {
      if (hasSwingLow) {
        swingsLow.filter((s) => s.confirmedAt <= j).forEach((s) =>
          candidates.push({ price: s.price, source: `Swing low ${s.index}`, known: s.confirmedAt }),
        );
      }
      if (lowSoFar < zone) candidates.push({ price: lowSoFar, source: "Session low", known: j });
      activeZones
        .filter((z) => z.side === "bullish" && z.zoneHigh < zone)
        .forEach((z) => candidates.push({ price: z.zoneHigh, source: "Opposing zone", known: z.setup.detectedAt }));
    }

    const sortedKnown = candidates
      .filter((c) => (side === "bullish" ? c.price > zone : c.price < zone))
      .sort((a, b) => a.known - b.known || a.price - b.price);
    const deduped: Array<{ price: number; source: string; known: number }> = [];
    for (const c of sortedKnown) {
      if (!deduped.some((d) => Math.abs(d.price - c.price) <= tickSize * 2)) deduped.push(c);
    }
    deduped.sort((a, b) => Math.abs(a.price - zone) - Math.abs(b.price - zone));
    const ahead = deduped.slice(0, MAX_LEVELS_AHEAD).map((c, index) => ({
      id: `${instrumentId}-${j}-${side}-a${index}`,
      price: round(c.price, 2),
      source: c.source,
      kind: "ahead" as const,
    }));

    const behindCandidates: Array<{ price: number; source: string }> = [];
    if (side === "bullish") {
      swingsLow
        .filter((s) => s.confirmedAt <= j && s.price < invalidation)
        .forEach((s) => behindCandidates.push({ price: s.price, source: `Swing low ${s.index}` }));
      if (bars[0].open < invalidation) behindCandidates.push({ price: bars[0].open, source: "Session open" });
    } else {
      swingsHigh
        .filter((s) => s.confirmedAt <= j && s.price > invalidation)
        .forEach((s) => behindCandidates.push({ price: s.price, source: `Swing high ${s.index}` }));
      if (bars[0].open > invalidation) behindCandidates.push({ price: bars[0].open, source: "Session open" });
    }
    const behindDedup: Array<{ price: number; source: string }> = [];
    for (const c of behindCandidates.sort((a, b) => Math.abs(a.price - invalidation) - Math.abs(b.price - invalidation))) {
      if (!behindDedup.some((d) => Math.abs(d.price - c.price) <= tickSize * 2)) behindDedup.push(c);
    }
    const behind = behindDedup.slice(0, MAX_LEVELS_BEHIND).map((c, index) => ({
      id: `${instrumentId}-${j}-${side}-b${index}`,
      price: round(c.price, 2),
      source: c.source,
      kind: "behind" as const,
    }));

    const second = ahead[1]?.price ?? null;
    const setup: Setup = {
      id: `${instrumentId}-${side}-${j}`,
      instrumentId,
      side,
      originAt: candle.time,
      detectedAt: breakBar.time,
      zoneHigh: round(zoneHigh, 2),
      zoneLow: round(zoneLow, 2),
      invalidation: round(invalidation, 2),
      status: "active",
      interaction: "untested",
      levelsAhead: ahead,
      levelsBehind: behind,
      riskReward: setupRiskReward(zone, invalidation, second),
      atr: round(atr, 2),
      breakBarTime: breakBar.time,
    };
    return setup;
  };

  for (let j = 0; j < bars.length; j++) {
    // Confirm a swing two bars after it forms.
    if (j >= 4) {
      const i = j - 2;
      if (
        bars[i].high > bars[i - 1].high &&
        bars[i].high > bars[i - 2].high &&
        bars[i].high > bars[i + 1].high &&
        bars[i].high > bars[i + 2].high
      ) {
        swingsHigh.push({ index: i, price: bars[i].high, confirmedAt: j, broken: false });
        hasSwingHigh = true;
      }
      if (
        bars[i].low < bars[i - 1].low &&
        bars[i].low < bars[i - 2].low &&
        bars[i].low < bars[i + 1].low &&
        bars[i].low < bars[i + 2].low
      ) {
        swingsLow.push({ index: i, price: bars[i].low, confirmedAt: j, broken: false });
        hasSwingLow = true;
      }
    }

    const openingComplete = openingRangeEnd !== null && bars[j].time >= openingRangeEnd;
    const highBoundary = hasSwingHigh ? latestSwingHigh() : null;
    const lowBoundary = hasSwingLow ? latestSwingLow() : null;

    // Bullish structural break.
    if (openingComplete) {
      const boundary = highBoundary ? highBoundary.price : openingRangeHigh;
      const boundaryKey = highBoundary ? `sh-${highBoundary.index}` : "orh";
      if (boundary !== null && bars[j].close > boundary && brokenBoundary.get(boundaryKey) !== j) {
        let oppositeIndex = -1;
        for (let k = j - 1; k >= Math.max(0, j - 6); k--) {
          if (bars[k].close < bars[k].open) {
            oppositeIndex = k;
            break;
          }
        }
        if (oppositeIndex >= 0) {
          const setup = makeSetup(j, "bullish", oppositeIndex);
          if (setup) {
            brokenBoundary.set(boundaryKey, j);
            if (highBoundary) highBoundary.broken = true;
            setups.push(setup);
            activeZones.push({ setup, zoneHigh: setup.zoneHigh, zoneLow: setup.zoneLow, side: "bullish" });
          }
        }
      }
    }

    // Bearish structural break.
    if (openingComplete) {
      const boundary = lowBoundary ? lowBoundary.price : openingRangeLow;
      const boundaryKey = lowBoundary ? `sl-${lowBoundary.index}` : "orl";
      if (boundary !== null && bars[j].close < boundary && brokenBoundary.get(boundaryKey) !== j) {
        let oppositeIndex = -1;
        for (let k = j - 1; k >= Math.max(0, j - 6); k--) {
          if (bars[k].close > bars[k].open) {
            oppositeIndex = k;
            break;
          }
        }
        if (oppositeIndex >= 0) {
          const setup = makeSetup(j, "bearish", oppositeIndex);
          if (setup) {
            brokenBoundary.set(boundaryKey, j);
            if (lowBoundary) lowBoundary.broken = true;
            setups.push(setup);
            activeZones.push({ setup, zoneHigh: setup.zoneHigh, zoneLow: setup.zoneLow, side: "bearish" });
          }
        }
      }
    }

    // Update lifecycle for setups already known at this bar's close.
    for (const draft of activeZones) {
      const s = draft.setup;
      if (s.status !== "active") continue;
      if (bars[j].time <= s.detectedAt) continue;
      const invalidates = s.side === "bullish" ? bars[j].close < s.zoneLow : bars[j].close > s.zoneHigh;
      if (invalidates) {
        s.status = "invalidated";
        s.invalidationAt = bars[j].time;
        continue;
      }
      const overlaps = bars[j].high >= s.zoneLow && bars[j].low <= s.zoneHigh;
      if (overlaps && s.interaction === "untested") {
        s.interaction = "retested";
        s.retestedAt = bars[j].time;
      }
      for (const level of s.levelsAhead) {
        if (!level.crossed && (s.side === "bullish" ? bars[j].close > level.price : bars[j].close < level.price)) {
          level.crossed = true;
        }
      }
    }
  }

  return setups;
}

export function currentSetup(setups: Setup[], side: Side): Setup | null {
  return (
    [...setups]
      .filter((s) => s.side === side && s.status === "active")
      .sort((a, b) => b.detectedAt - a.detectedAt)[0] ?? null
  );
}
