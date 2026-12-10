import { getDemoMarket } from "./demo";
import type { DataMode, FeedHealth, MarketSnapshot } from "./types";

export interface ProviderCapabilities {
  instrumentDiscovery: boolean;
  tradingCalendar: boolean;
  dailyHistory: boolean;
  intradayHistory: boolean;
  quotes: boolean;
  stream: boolean;
}

export interface ProviderHealth {
  status: FeedHealth;
  checkedAt: number;
  message: string;
  latencyMs: number;
}

export interface MarketDataProvider {
  id: string;
  label: string;
  mode: DataMode;
  capabilities: ProviderCapabilities;
  connectionStatus: "not-connected" | "connected" | "error";
  getSnapshot(): MarketSnapshot;
  health(): ProviderHealth;
}

/** Replaceable adapter boundary. No network or credentials are used by this demo implementation. */
export class DemoProvider implements MarketDataProvider {
  id = "demo";
  label = "Deterministic demo dataset";
  mode: DataMode = "DEMO";
  capabilities: ProviderCapabilities = {
    instrumentDiscovery: true,
    tradingCalendar: true,
    dailyHistory: true,
    intradayHistory: true,
    quotes: false,
    stream: false,
  };
  connectionStatus = "connected" as const;
  getSnapshot() {
    return getDemoMarket("DEMO");
  }
  health(): ProviderHealth {
    return {
      status: "HEALTHY",
      checkedAt: Date.parse("2026-11-05T14:25:00+05:30"),
      latencyMs: 12,
      message: "Demo snapshot generated locally. No external feed.",
    };
  }
}

export const demoProvider = new DemoProvider();
