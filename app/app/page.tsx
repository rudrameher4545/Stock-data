"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity, ArrowDown, ArrowRight, ArrowUp, BarChart3, CheckCircle2, Clock3, Compass,
  Layers, Radio, RefreshCw, Sparkles, TrendingDown, TrendingUp, Wallet,
} from "lucide-react";
import { inr, num, pct, signed } from "@/lib/format";
import type { StockSnapshot } from "@/lib/types";
import { Badge, PageHeader } from "@/components/ui";
import { StockDrawer } from "@/components/stock-detail";
import { useMarketData } from "@/components/market-data-provider";

function CandidateCard({ stock, onOpen }: { stock: StockSnapshot; onOpen: () => void }) {
  const bull = (stock.strength ?? 0) > 0;
  const setup = bull ? stock.currentBullish : stock.currentBearish;
  return (
    <button className="candidate-card" onClick={onOpen} aria-label={`Open ${stock.instrument.symbol} details`}>
      <div className="candidate-top">
        <span className="candidate-sym">{stock.instrument.symbol}</span>
        <span className={`candidate-score ${bull ? "bull" : "bear"}`}>{signed(stock.strength, 2)}</span>
      </div>
      <div className="candidate-meta"><span>{stock.instrument.sector} · rank #{stock.rank}</span><span className={stock.changePct >= 0 ? "bull" : "bear"}>{pct(stock.changePct)}</span></div>
      <div className="candidate-zone">
        <span>Zone {setup ? `${num(setup.zoneLow)}–${num(setup.zoneHigh)}` : "—"}</span>
        <span>R:R <b>{setup?.riskReward ? `${num(setup.riskReward, 2)}:1` : "unavailable"}</b></span>
      </div>
    </button>
  );
}

export default function AppHomePage() {
  const { market, mode, isRefreshing, refresh } = useMarketData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = market.stocks.find((s) => s.instrument.id === selectedId) ?? null;
  const topSectors = market.sectors.slice(0, 4);
  const liquidityLeaders = useMemo(() => [...market.stocks]
    .filter((s) => s.liquidity !== null && s.liquidity.score > 0 && s.freshness === "fresh" && !s.anomaly)
    .sort((a, b) => (b.liquidity?.score ?? 0) - (a.liquidity?.score ?? 0) || a.instrument.symbol.localeCompare(b.instrument.symbol))
    .slice(0, 5), [market.stocks]);
  const bottomSectors = market.sectors.slice(-3).reverse();
  const ordered = useMemo(() => [...market.stocks].sort((a, b) => a.instrument.symbol.localeCompare(b.instrument.symbol)), [market.stocks]);
  const navigate = (direction: string) => {
    if (!selected) return;
    const index = ordered.findIndex((s) => s.instrument.id === selected.instrument.id);
    const nextIndex = direction === "prev" ? (index - 1 + ordered.length) % ordered.length : (index + 1) % ordered.length;
    setSelectedId(ordered[nextIndex].instrument.id);
  };
  const total = market.breadth.advancing + market.breadth.declining + market.breadth.unchanged;
  const bullWidth = (market.breadth.advancing / Math.max(1, total)) * 100;
  const bearWidth = (market.breadth.declining / Math.max(1, total)) * 100;
  const flatWidth = 100 - bullWidth - bearWidth;
  const sessionOpen = market.sessionState === "open";
  const sessionTitle = sessionOpen ? "Regular session is open" : market.sessionState === "pre-open" ? "Pre-open" : "Market is closed";
  const healthTone = market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear";

  return (
    <div className="page">
      <PageHeader
        eyebrow={`${market.sessionDate} · NSE F&O · ${mode === "LIVE" ? "live public feed" : "deterministic demo"}`}
        title="Here is the market context."
        description={`One snapshot across breadth, sectors and candidates. ${mode === "LIVE" ? (sessionOpen ? "Prices and calculations refresh every 60 seconds from the live adapter; the source and as-of time are always shown." : "The regular session is closed. This page shows the final live close snapshot; automatic polling resumes at the next weekday open.") : "Demo mode is visible at all times; these values are deterministic fixtures."}`}
        actions={<>{mode === "LIVE" ? <button className="btn btn-sm btn-outline" onClick={refresh} disabled={isRefreshing}><RefreshCw size={13} className={isRefreshing ? "spin" : ""} /> Refresh</button> : null}<Link href="/app/terminal" className="btn btn-sm btn-primary">Open terminal <ArrowRight size={13} /></Link></>}
      />

      <div className="market-status-card">
        <div className="market-status-main">
          <span className="status-orb"><Radio size={18} /></span>
          <div><h2>{sessionTitle}</h2><p>{market.source} · {market.coverage}/{market.universeSize} covered · {market.health.toLowerCase()} feed</p></div>
        </div>
        <div className="market-status-meta">
          <div className="meta-item"><span>As of</span><b>{market.asOf}</b></div>
          <div className="meta-item"><span>Coverage</span><b>{market.coverage} / {market.universeSize}</b></div>
          <div className="meta-item"><span>Snapshot</span><b>#{market.snapshotVersion}</b></div>
          <div className="meta-item"><span>Feed</span><b className={healthTone === "bull" ? "bull" : healthTone === "amber" ? "amber" : "bear"}>{market.health}</b></div>
          <div className="meta-item"><span>Calc</span><b>{market.calculationVersion}</b></div>
        </div>
      </div>

      <div className="home-grid">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <div><h2 className="panel-title">Market breadth</h2><p className="panel-subtitle">Previous-close return, not strength. One instrument can be up on the day and neutral on strength.</p></div>
              <Badge tone={market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear"} dot>fresh {market.coverage}</Badge>
            </div>
            <div className="panel-body">
              <div className="breadth-bar" aria-hidden><span className="breadth-bull" style={{ width: `${bullWidth}%` }} /><span className="breadth-bear" style={{ width: `${bearWidth}%` }} /><span className="breadth-flat" style={{ width: `${Math.max(0, flatWidth)}%` }} /></div>
              <div className="breadth-legend">
                <span><span className="legend-dot" style={{ background: "var(--bull)" }} /> Advancing <strong className="bull">{market.breadth.advancing}</strong></span>
                <span><span className="legend-dot" style={{ background: "var(--bear)" }} /> Declining <strong className="bear">{market.breadth.declining}</strong></span>
                <span><span className="legend-dot" style={{ background: "var(--faint)" }} /> Unchanged <strong>{market.breadth.unchanged}</strong></span>
                <span className="faint">Stale {market.breadth.stale} · excluded never counted as unchanged</span>
              </div>
              <div className="grid-3 breadth-mini-grid" style={{ marginTop: 16 }}>
                <div className="mini-stat"><span>Coverage</span><b>{market.coverage}/{market.universeSize}</b></div>
                <div className="mini-stat"><span>Up share</span><b className="bull">{num((market.breadth.advancing / total) * 100, 1)}%</b></div>
                <div className="mini-stat"><span>As-of</span><b>{market.asOf}</b></div>
              </div>
            </div>
          </section>

          <div className="section-title-row"><div><h2>Highlighted candidates</h2><p>Up to three per side, maximum two per sector. Opened from the same snapshot as the boards.</p></div><Link href="/app/terminal" className="btn btn-sm btn-ghost">All ranks <ArrowRight size={13} /></Link></div>
          <div className="grid-2">
            <section className="panel">
              <div className="panel-head"><div className="board-title"><TrendingUp size={15} /> Bullish</div><span className="badge badge-bull">{market.candidates.bullish.length} selected</span></div>
              <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {market.candidates.bullish.length ? market.candidates.bullish.map((stock) => <CandidateCard key={stock.instrument.id} stock={stock} onOpen={() => setSelectedId(stock.instrument.id)} />) : (
                  <div className="empty-state empty-compact"><TrendingUp size={18} /><h3>No bullish candidates</h3><p>A stock needs fresh data, nonzero positive strength and an active bullish setup. Candidate cards are never padded with ineligible names.</p></div>
                )}
              </div>
            </section>
            <section className="panel">
              <div className="panel-head"><div className="board-title bear"><TrendingDown size={15} /> Bearish</div><span className="badge badge-bear">{market.candidates.bearish.length} selected</span></div>
              <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {market.candidates.bearish.length ? market.candidates.bearish.map((stock) => <CandidateCard key={stock.instrument.id} stock={stock} onOpen={() => setSelectedId(stock.instrument.id)} />) : (
                  <div className="empty-state empty-compact"><TrendingDown size={18} /><h3>No bearish candidates</h3><p>A stock needs fresh data, nonzero negative strength and an active bearish setup. Candidate cards are never padded.</p></div>
                )}
              </div>
            </section>
          </div>

          <section className="panel">
            <div className="panel-head">
              <div><h2 className="panel-title">Liquidity leaders</h2><p className="panel-subtitle">Highest participation scores across both sides: OI change, 15-minute momentum, strength and traded value. Choppy moves score zero.</p></div>
              <Link href="/app/terminal?side=liquidity" className="btn btn-sm btn-ghost">Open board <ArrowRight size={13} /></Link>
            </div>
            <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {liquidityLeaders.length ? liquidityLeaders.map((stock) => {
                const bull = (stock.strength ?? 0) > 0;
                return (
                  <button key={stock.instrument.id} className="older-setup" onClick={() => setSelectedId(stock.instrument.id)} style={{ marginBottom: 0 }}>
                    <span className="flex" style={{ gap: 8, minWidth: 0 }}>
                      <span className={`candidate-score ${bull ? "bull" : "bear"}`} style={{ fontSize: 13 }}>{stock.liquidity?.score}</span>
                      <span><b className="mono" style={{ fontSize: 11 }}>{stock.instrument.symbol}</b><span className="tiny faint" style={{ display: "block" }}>{stock.liquidity?.band} · OI {stock.oi?.changePct == null ? "—" : pct(stock.oi.changePct, 1)} · 15m {stock.liquidity?.momentumPct == null ? "—" : pct(stock.liquidity.momentumPct, 2)}</span></span>
                    </span>
                    <span className="flex" style={{ gap: 8 }}><span className={`mono ${bull ? "bull" : "bear"}`} style={{ fontSize: 11 }}>{signed(stock.strength, 2)}</span><ArrowRight size={13} className="faint" /></span>
                  </button>
                );
              }) : <div className="board-empty">No positive liquidity score at this snapshot.</div>}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div><h2 className="panel-title">Sector flow</h2><p className="panel-subtitle">Equal-weight average previous-close return. Denominator shown as fresh contributors of sector coverage.</p></div>
              <Link href="/app/market" className="btn btn-sm btn-ghost">Market map <ArrowRight size={13} /></Link>
            </div>
            <div className="panel-body">
              <div className="sector-bars">
                {[...topSectors, ...bottomSectors].map((sector) => {
                  const positive = (sector.avgReturn ?? 0) >= 0;
                  const width = Math.min(100, Math.abs(sector.avgReturn ?? 0) * 16 + 5);
                  return (
                    <div className="sector-bar-row" key={sector.sector}>
                      <span className="flex" style={{ gap: 5 }}>{positive ? <ArrowUp size={11} className="bull" /> : <ArrowDown size={11} className="bear" />}{sector.sector}</span>
                      <span className="sector-bar-track"><span className={`sector-bar-fill ${positive ? "breadth-bull" : "breadth-bear"}`} style={{ width: `${width}%`, display: "block" }} /></span>
                      <span className={`val ${positive ? "bull" : "bear"}`}>{pct(sector.avgReturn)}</span>
                      <span className="tiny faint" style={{ gridColumn: "2 / 4", marginTop: -6 }}>{sector.advancing} up · {sector.declining} down · {sector.freshCount}/{sector.count} contributors{sector.lowCoverage ? " · low coverage" : ""}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        <aside className="stack">
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Snapshot quality</h2><Badge tone={healthTone} dot>{market.health.toLowerCase()}</Badge></div>
            <div className="panel-body" style={{ display: "grid", gap: 10 }}>
              {[
                { icon: <CheckCircle2 size={14} />, label: "Atomic snapshot published", detail: "One version across home, boards and map" },
                { icon: <Activity size={14} />, label: "Freshness", detail: mode === "LIVE" ? (sessionOpen ? "Completed bars · auto-refresh every 60s" : "Final close snapshot · polling paused until next open") : "Deterministic snapshot · 14:25 IST" },
                { icon: <Clock3 size={14} />, label: "Source as-of", detail: `${market.asOf} · ${market.source}` },
                { icon: <BarChart3 size={14} />, label: "Open interest coverage", detail: `${market.oiCoverage}/${market.universeSize} matched · ${market.oiAsOf || "unavailable"}` },
                { icon: <Layers size={14} />, label: "Calculation version", detail: `Strength, zones and levels ${market.calculationVersion}` },
              ].map((row) => (
                <div key={row.label} className="flex" style={{ alignItems: "flex-start", gap: 9 }}>
                  <span style={{ color: "var(--bull-bright)", marginTop: 1 }}>{row.icon}</span>
                  <span><b style={{ fontSize: 11, display: "block" }}>{row.label}</b><span className="tiny faint">{row.detail}</span></span>
                </div>
              ))}
            </div>
            <div className="panel-foot"><span>Source: {market.source}</span><span>{mode === "LIVE" ? "LIVE · unofficial public source" : "DEMO · local fixtures"}</span></div>
          </section>

          <section className="panel">
            <div className="panel-head"><div className="board-title"><Sparkles size={14} /> Start here</div></div>
            <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Link href="/app/terminal" className="older-setup" style={{ marginBottom: 0 }}><span className="flex"><BarChart3 size={15} className="bull" /> Browse both boards</span><ArrowRight size={13} className="faint" /></Link>
              <Link href="/app/market" className="older-setup" style={{ marginBottom: 0 }}><span className="flex"><Compass size={15} className="accent" /> Read market participation</span><ArrowRight size={13} className="faint" /></Link>
              <Link href="/app/journal" className="older-setup" style={{ marginBottom: 0 }}><span className="flex"><Wallet size={15} className="amber" /> Review your journal</span><ArrowRight size={13} className="faint" /></Link>
              <Link href="/app/learn" className="older-setup" style={{ marginBottom: 0 }}><span className="flex"><Layers size={15} className="muted" /> Learn the method</span><ArrowRight size={13} className="faint" /></Link>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">{mode === "LIVE" ? "Live data source" : "Demo workspace"}</h2></div>
            <div className="panel-body">
              {mode === "LIVE" ? (
                <>
                  <p className="small muted">Prices and OHLCV come from Yahoo Finance&apos;s public NSE chart endpoint. Futures OI comes from NSE&apos;s public OI-spurts endpoint. Both are unofficial sources for personal evaluation, not a licensed market-data feed. {market.breadth.stale} instrument{market.breadth.stale === 1 ? "" : "s"} currently lack a working public mapping or refresh and remain excluded. OI coverage: {market.oiCoverage}/{market.universeSize}.</p>
                  <div className="flex" style={{ marginTop: 12, gap: 6, flexWrap: "wrap" }}><Badge tone="bull">LIVE</Badge><Badge tone="amber">unofficial sources</Badge><Badge tone="muted">not advice</Badge></div>
                </>
              ) : (
                <>
                  <p className="small muted">Every price, zone, rank and member record shown here is demonstration data. The journal starts with sample trades you can edit or delete.</p>
                  <div className="flex" style={{ marginTop: 12, gap: 6, flexWrap: "wrap" }}><Badge tone="amber">DEMO</Badge><Badge tone="muted">no live feed</Badge><Badge tone="muted">not advice</Badge></div>
                </>
              )}
            </div>
          </section>
        </aside>
      </div>

      {selected ? <StockDrawer stock={selected} onClose={() => setSelectedId(null)} onNavigate={navigate} /> : null}
    </div>
  );
}
