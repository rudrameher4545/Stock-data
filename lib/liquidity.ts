import type { Bar } from "./types";
import { round } from "./calculations";

export type LiquidityBand = "hot" | "active" | "watch" | "low" | "choppy";

export interface LiquidityInput {
  strength: number | null;
  momentumPct: number | null;
  oiChangePct: number | null;
  turnover: number | null;
}

export interface LiquidityResult {
  score: number;
  band: LiquidityBand;
  momentumPct: number | null;
  turnover: number | null;
  components: { strength: number; oi: number; momentum: number; turnover: number };
}

const WEIGHTS = { strength: 26, oi: 32, momentum: 24, turnover: 18 } as const;
const TARGETS = { strength: 1.5, oiPct: 12, momentumPct: 1.5, turnover: 5e9 } as const;

function aligned(value: number, direction: number): number {
  if (value === 0) return 0;
  return Math.sign(value) === direction ? 1 : 0.3;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/** Turnover in rupees behaves logarithmically; ₹1 crore → 0, ₹500 crore → 1. */
function turnoverShare(turnover: number): number {
  if (!(turnover > 0)) return 0;
  return clamp01(Math.log10(turnover / 1e7) / Math.log10(TARGETS.turnover / 1e7));
}

/**
 * Liquidity score: OI build-up, short-term momentum, directional strength and
 * traded value. Rising OI confirms a build-up on either side (long buildup for
 * an up move, short buildup for a down move); falling OI is discounted. A
 * choppy move (strength exactly zero) scores zero by design. Missing OI or
 * momentum is renormalised rather than treated as zero evidence.
 */
export function calculateLiquidity(input: LiquidityInput): LiquidityResult | null {
  const { strength, momentumPct, oiChangePct, turnover } = input;
  if (strength === null || !Number.isFinite(strength)) return null;
  const direction = Math.sign(strength);
  if (direction === 0) {
    return { score: 0, band: "choppy", momentumPct, turnover, components: { strength: 0, oi: 0, momentum: 0, turnover: 0 } };
  }

  const components = {
    strength: round(clamp01(Math.abs(strength) / TARGETS.strength) * WEIGHTS.strength, 2),
    oi: oiChangePct === null || !Number.isFinite(oiChangePct)
      ? 0
      : round(clamp01(Math.abs(oiChangePct) / TARGETS.oiPct) * WEIGHTS.oi * (oiChangePct > 0 ? 1 : 0.4), 2),
    momentum: momentumPct === null || !Number.isFinite(momentumPct)
      ? 0
      : round(clamp01(Math.abs(momentumPct) / TARGETS.momentumPct) * WEIGHTS.momentum * aligned(momentumPct, direction), 2),
    turnover: turnover === null || !Number.isFinite(turnover)
      ? 0
      : round(turnoverShare(turnover) * WEIGHTS.turnover, 2),
  };

  let available = WEIGHTS.strength;
  if (oiChangePct !== null && Number.isFinite(oiChangePct)) available += WEIGHTS.oi;
  if (momentumPct !== null && Number.isFinite(momentumPct)) available += WEIGHTS.momentum;
  if (turnover !== null && Number.isFinite(turnover)) available += WEIGHTS.turnover;

  const points = components.strength + components.oi + components.momentum + components.turnover;
  const score = Math.round((points / available) * 100);
  const band: LiquidityBand = score >= 70 ? "hot" : score >= 50 ? "active" : score >= 25 ? "watch" : score > 0 ? "low" : "choppy";
  return { score, band, momentumPct, turnover, components };
}

/** Return over the last 15 completed one-minute bars (or the session if shorter). */
export function sessionMomentum(bars: Bar[], last: number): number | null {
  if (bars.length < 2 || !(last > 0)) return null;
  const lookback = Math.min(15, bars.length - 1);
  const reference = bars[bars.length - 1 - lookback].close;
  if (!(reference > 0)) return null;
  return round(((last - reference) / reference) * 100, 3);
}

/** Approximate traded value in rupees from completed one-minute bars. */
export function sessionTurnover(bars: Bar[], last: number): number | null {
  if (!(last > 0) || !bars.length) return null;
  let volume = 0;
  for (const bar of bars) if (bar.volume > 0) volume += bar.volume;
  if (!(volume > 0)) return null;
  return Math.round(volume * last);
}
