"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, RefreshCw, ServerOff, Wifi } from "lucide-react";
import { getDemoMarket } from "@/lib/demo";
import type { MarketSnapshot } from "@/lib/types";

export type MarketDataMode = "DEMO" | "LIVE";
type LoadStatus = "loading" | "ready" | "error";

interface MarketDataValue {
  mode: MarketDataMode;
  setMode: (mode: MarketDataMode) => void;
  market: MarketSnapshot;
  status: LoadStatus;
  error: string | null;
  isRefreshing: boolean;
  refresh: () => void;
  lastUpdated: number | null;
}

const MarketDataContext = createContext<MarketDataValue | null>(null);
const MODE_KEY = "mf:data-mode";
const DEMO = getDemoMarket();
const IST_OFFSET = 5.5 * 60 * 60_000;

function msUntilNextOpen(): number {
  const now = Date.now();
  const ist = new Date(now + IST_OFFSET);
  let target = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate(), 9, 15) - IST_OFFSET;
  if (target <= now) target += 86_400_000;
  while ([0, 6].includes(new Date(target + IST_OFFSET).getUTCDay())) target += 86_400_000;
  return Math.max(15_000, target - now + 10_000);
}

export function MarketDataProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<MarketDataMode>("LIVE");
  const [market, setMarket] = useState<MarketSnapshot>(DEMO);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const hasLive = useRef(false);
  const inflight = useRef(false);
  const requestId = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const loadLive = useCallback(async (force = false) => {
    if (inflight.current) return;
    const id = ++requestId.current;
    inflight.current = true;
    setIsRefreshing(true);
    if (!hasLive.current) setStatus("loading");
    try {
      const response = await fetch(`/api/market/live${force ? "?refresh=1" : ""}`, { cache: "no-store" });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? `Live data request failed (${response.status})`);
      }
      const snapshot = (await response.json()) as MarketSnapshot;
      if (!mounted.current || id !== requestId.current) return;
      hasLive.current = true;
      setMarket(snapshot);
      setError(null);
      setStatus("ready");
      setLastUpdated(Date.now());
    } catch (err) {
      if (!mounted.current || id !== requestId.current) return;
      const raw = err instanceof Error ? err.message : "Live market data is unavailable.";
      const message = /failed to fetch|networkerror|load failed|network request failed/i.test(raw)
        ? "The live data service could not be reached. Check the connection and retry."
        : raw;
      setError(message);
      if (!hasLive.current) setStatus("error");
    } finally {
      if (id === requestId.current) {
        inflight.current = false;
        if (mounted.current) setIsRefreshing(false);
      }
    }
  }, []);

  const setMode = useCallback((next: MarketDataMode) => {
    setModeState(next);
    try { localStorage.setItem(MODE_KEY, next); } catch { /* local storage may be unavailable */ }
    if (next === "DEMO") {
      // Invalidate any in-flight live response so it cannot overwrite demo mode.
      requestId.current += 1;
      inflight.current = false;
      setIsRefreshing(false);
      setMarket(DEMO);
      setError(null);
      setStatus("ready");
      return;
    }
    setError(null);
    if (hasLive.current) setStatus("ready");
    else setStatus("loading");
    void loadLive(true);
  }, [loadLive]);

  const refresh = useCallback(() => {
    if (mode === "LIVE") void loadLive(true);
  }, [mode, loadLive]);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(MODE_KEY); } catch { /* ignore */ }
    if (saved === "DEMO") {
      setModeState("DEMO");
      setMarket(DEMO);
      setStatus("ready");
    } else {
      setModeState("LIVE");
      setStatus("loading");
      void loadLive(false);
    }
  }, [loadLive]);

  useEffect(() => {
    if (mode !== "LIVE" || status !== "ready" || isRefreshing) return;
    // Poll each minute during the regular session; sleep until the next weekday open otherwise.
    const delay = market.sessionState === "open" ? 60_000 : msUntilNextOpen();
    const timer = window.setTimeout(() => void loadLive(true), delay);
    return () => window.clearTimeout(timer);
  }, [mode, status, isRefreshing, market.sessionState, lastUpdated, error, loadLive]);

  const value = useMemo<MarketDataValue>(() => ({
    mode, setMode, market, status, error, isRefreshing, refresh, lastUpdated,
  }), [mode, setMode, market, status, error, isRefreshing, refresh, lastUpdated]);

  return <MarketDataContext.Provider value={value}>{children}</MarketDataContext.Provider>;
}

export function useMarketData(): MarketDataValue {
  const context = useContext(MarketDataContext);
  if (!context) throw new Error("useMarketData must be used inside MarketDataProvider");
  return context;
}

export function MarketDataGate({ children }: { children: ReactNode }) {
  const { mode, status, error, refresh, setMode } = useMarketData();

  if (mode === "LIVE" && status === "loading") {
    return (
      <div className="page">
        <div className="data-gate">
          <span className="data-gate-orb"><Wifi size={22} /></span>
          <h1>Connecting to live market data</h1>
          <p>Fetching completed one-minute bars, the 50-calendar-day baseline and futures OI for the NSE F&amp;O universe. The first scan can take a few seconds; later refreshes reuse cached daily history.</p>
          <div className="data-gate-progress"><span /></div>
          <div className="flex" style={{ gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <span className="badge badge-amber"><span className="badge-dot" />LIVE CONNECTING</span>
            <span className="badge">Yahoo Finance · unofficial public endpoint</span>
          </div>
          <div className="data-gate-note">If you prefer the deterministic fixtures, you can switch to <button className="link-button" onClick={() => setMode("DEMO")}>DEMO mode</button>. No silent fallback occurs.</div>
        </div>
      </div>
    );
  }

  if (mode === "LIVE" && status === "error") {
    return (
      <div className="page">
        <div className="data-gate data-gate-error">
          <span className="data-gate-orb error"><ServerOff size={22} /></span>
          <h1>Live feed unavailable</h1>
          <p>{error ?? "The public live source could not be reached."} No demo data is being substituted while LIVE is selected.</p>
          <div className="flex" style={{ gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <button className="btn btn-primary" onClick={refresh}><RefreshCw size={14} /> Retry live feed</button>
            <button className="btn btn-outline" onClick={() => setMode("DEMO")}>Switch to demo data</button>
          </div>
          <div className="data-gate-note"><AlertTriangle size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 4 }} />Live mode uses the unofficial Yahoo Finance public chart endpoint for personal evaluation. Check provider terms before redistribution.</div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
