"use client";

import Link from "next/link";
import {
  Activity, ArrowLeft, CheckCircle2, Database, Info, LockKeyhole, RefreshCw, Server,
  ShieldAlert, Wifi, WifiOff, XCircle,
} from "lucide-react";
import { useMarketData } from "@/components/market-data-provider";
import { istDateTimeLabel } from "@/lib/calculations";
import { Badge, PageHeader } from "@/components/ui";

export default function AccountDataPage() {
  const { mode, setMode, market, status, error, isRefreshing, refresh, lastUpdated } = useMarketData();
  const live = mode === "LIVE";
  const capabilities = [
    ["Instrument discovery", true, `${market.universeSize}-symbol NSE F&O cash universe`],
    ["Daily history", live, live ? "Yahoo 3-month daily OHLC" : "Synthetic 50-calendar-day baseline"],
    ["Intraday history", live, live ? "Yahoo 1-minute current session" : "310 deterministic one-minute bars"],
    ["Quotes / last price", true, live ? "Latest completed Yahoo bar" : "Deterministic snapshot"],
    ["Futures open interest", live && market.oiCoverage > 0, live ? (market.oiCoverage > 0 ? `NSE OI-spurts · ${market.oiCoverage}/${market.universeSize} matched` : "NSE OI endpoint unavailable") : "Deterministic demo OI"],
    ["Stream", false, "Polling refresh, not a WebSocket stream"],
    ["Exchange calendar", false, "Regular weekday hours only; no holiday feed"],
  ] as const;

  return (
    <div className="page">
      <Link href="/app/account" className="btn btn-sm btn-ghost" style={{ marginBottom: 14 }}><ArrowLeft size={14} /> Account</Link>
      <PageHeader
        eyebrow="Account · data connection"
        title="Provider status, not a mystery."
        description="The app defaults to a live public data adapter and keeps DEMO available as an explicit fallback. Mode, source and feed health are independent fields; a failed live request never silently becomes demo data."
        actions={
          <>
            <Badge tone={live ? "bull" : "amber"} dot>{live ? "LIVE" : "DEMO"}</Badge>
            {live ? <button className="btn btn-sm btn-outline" onClick={refresh} disabled={isRefreshing}><RefreshCw size={13} className={isRefreshing ? "spin" : ""} /> Refresh</button> : null}
          </>
        }
      />

      <div className="grid-2">
        <section className="panel">
          <div className="panel-head">
            <div><h2 className="panel-title">Active market data source</h2><p className="panel-subtitle">Selected mode and the actual response data are shown together.</p></div>
            <span className="provider-logo" style={live ? { background: "var(--bull-soft)", color: "var(--bull-bright)" } : undefined}>{live ? "LIVE" : "DEMO"}</span>
          </div>
          <div className="panel-body">
            <div className="provider-row">
              <div className="flex"><span className="provider-logo">{live ? <Wifi size={15} /> : <Database size={15} />}</span><div><b className="small">{live ? "Yahoo Finance charts + NSE OI" : "Deterministic demonstration dataset"}</b><span className="tiny faint" style={{ display: "block" }}>{market.source} · scope {market.scope}</span></div></div>
              <Badge tone={market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear"} dot>{market.health}</Badge>
            </div>

            <div className="capability-grid">
              {capabilities.map(([label, available, detail]) => (
                <div className={`capability ${available ? "yes" : ""}`} key={label} title={detail} aria-label={`${label}: ${available ? "available" : "not available"}. ${detail}`}>
                  {available ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                  <span>{label}<span className="capability-detail">{detail}</span></span>
                </div>
              ))}
            </div>

            <div className="stack-sm" style={{ marginTop: 16 }}>
              <div className="session-row"><span>Data mode</span><b className="mono">{mode}</b></div>
              <div className="session-row"><span>Source as-of</span><b className="mono">{market.asOf}</b></div>
              <div className="session-row"><span>Snapshot</span><b className="mono">#{market.snapshotVersion} · {market.calculationVersion}</b></div>
              <div className="session-row"><span>Coverage</span><b className="mono">{market.coverage} / {market.universeSize} fresh · {market.breadth.stale} excluded</b></div>
              <div className="session-row"><span>OI coverage</span><b className="mono">{market.oiCoverage} / {market.universeSize} · {market.oiAsOf || "unavailable"}</b></div>
              <div className="session-row"><span>Last client sync</span><b className="mono">{lastUpdated ? istDateTimeLabel(lastUpdated) : "—"}</b></div>
              <div className="session-row"><span>Credentials stored</span><b className="mono">None</b></div>
            </div>
            {error ? <div className="form-error" style={{ marginTop: 12 }} role="alert">{error}</div> : null}
            <div className="modal-actions">
              <button className={`btn ${!live ? "btn-primary" : "btn-outline"}`} onClick={() => setMode("DEMO")} disabled={!live && status === "ready"}>Use demo data</button>
              <button className={`btn ${live ? "btn-primary" : "btn-outline"}`} onClick={() => setMode("LIVE")} disabled={live && status === "loading"}><Wifi size={14} /> Use live data</button>
            </div>
          </div>
          <div className="panel-foot"><span>No credentials are requested or stored. The live adapter is a public endpoint.</span><span>No silent fallback</span></div>
        </section>

        <div className="stack">
          <section className="panel">
            <div className="panel-head"><div><h2 className="panel-title">Mode and health are independent</h2><p className="panel-subtitle">A failed live connection stays LIVE + error, and is never presented as healthy demo data.</p></div></div>
            <div className="panel-body">
              <div className="grid-2">
                {[
                  ["DEMO", "Deterministic local fixtures", "amber"],
                  ["LIVE", "Polled public NSE source", "bull"],
                  ["DELAYED", "Configured provider delay", "neutral"],
                  ["HISTORICAL", "Read-only past session", "accent"],
                ].map(([option, desc, tone]) => (
                  <div className={`capability ${mode === option ? "yes" : ""}`} key={option} style={{ display: "block" }}>
                    <span className={`badge badge-${tone}`}>{option}</span>
                    <p className="tiny faint" style={{ marginTop: 6 }}>{desc}</p>
                    {mode === option ? <span className="tiny bull">current</span> : <span className="tiny faint">not selected</span>}
                  </div>
                ))}
              </div>
              <div className="disclaimer-note" style={{ marginTop: 14 }}><LockKeyhole size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />Live mode uses unofficial Yahoo Finance and NSE public endpoints for local evaluation. They are not licensed exchange feeds and must not be redistributed or treated as a professional data entitlement. A production build should use permitted provider adapters and server-side credentials.</div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Feed health</h2><Badge tone={market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear"} dot>{market.health}</Badge></div>
            <div className="panel-body">
              <div className="health-grid">
                <div className="health-item"><span>Status</span><b className={market.health === "HEALTHY" ? "bull" : "amber"}>{market.health}</b><p>{live ? "Yahoo public endpoint" : "local fixture"}</p></div>
                <div className="health-item"><span>As-of</span><b>{market.asOf}</b><p>snapshot #{market.snapshotVersion}</p></div>
                <div className="health-item"><span>Coverage</span><b className={market.health === "HEALTHY" ? "bull" : "amber"}>{market.coverage} / {market.universeSize}</b><p>fresh instruments</p></div>
              </div>
              <div className="flex" style={{ marginTop: 12, alignItems: "flex-start", gap: 7 }}><Activity size={13} className="faint" style={{ marginTop: 2 }} /><p className="tiny faint">Live mode polls once per minute during the regular session, evaluates completed one-minute bars, and pauses overnight until the next weekday open. Expected freshness is up to 180 seconds during the session; missing symbols reduce coverage and produce a PARTIAL health state instead of being forward-filled.</p></div>
            </div>
          </section>

          <section className="panel"><div className="panel-body"><div className="flex" style={{ alignItems: "flex-start", gap: 8 }}><ShieldAlert size={14} className="faint" style={{ marginTop: 2 }} /><p className="tiny faint">Source limitations: Yahoo Finance and NSE public endpoints are unofficial and may change, delay or rate-limit without notice. Futures OI is not option OI. Session phase uses regular weekday hours only; exchange holidays and special sessions are not fetched by this adapter. Symbols without a working Yahoo mapping or a fresh refresh are reported as excluded.</p></div></div></section>
        </div>
      </div>
    </div>
  );
}
