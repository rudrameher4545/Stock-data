"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Info, Radar, RefreshCw, SlidersHorizontal } from "lucide-react";
import { pct, signed } from "@/lib/format";
import { Badge, PageHeader } from "@/components/ui";
import { MarketXray } from "@/components/market-xray";
import { Sparkline } from "@/components/sparkline";
import { StockDrawer } from "@/components/stock-detail";
import { useMarketData } from "@/components/market-data-provider";
import { BUILDUP_LABEL, buildupState, filterXray, type BuildupState, type XraySide, type XrayTrailPayload } from "@/lib/xray";

const BUILD_TONE: Record<BuildupState, string> = {
  long: "bull",
  short: "bear",
  covering: "amber",
  unwinding: "amber",
  none: "faint",
};

export default function XrayPage() {
  const { market, mode, isRefreshing, refresh } = useMarketData();
  const [side, setSide] = useState<XraySide>("all");
  const [sector, setSector] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [trails, setTrails] = useState<Record<string, number[]> | null>(null);
  const sectors = useMemo(() => [...new Set(market.stocks.map((stock) => stock.instrument.sector))].sort(), [market.stocks]);

  useEffect(() => {
    if (market.mode !== "LIVE") { setTrails(null); return; }
    let active = true;
    fetch("/api/market/xray", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() as Promise<XrayTrailPayload> : null))
      .then((payload) => { if (active && payload?.trails) setTrails(payload.trails); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [market.mode, market.snapshotVersion]);

  const filtered = useMemo(() => filterXray(market.stocks, side, sector).filter((stock) => stock.freshness === "fresh"), [market.stocks, side, sector]);
  const pool = useMemo(() => filterXray(market.stocks, "all", sector).filter((stock) => stock.freshness === "fresh"), [market.stocks, sector]);
  const cards = useMemo(() => [...filtered]
    .sort((a, b) => (b.liquidity?.score ?? -1) - (a.liquidity?.score ?? -1) || Math.abs(b.changePct) - Math.abs(a.changePct) || a.instrument.symbol.localeCompare(b.instrument.symbol))
    .slice(0, 20), [filtered]);
  const leader = market.sectors[0];
  const laggard = market.sectors[market.sectors.length - 1];
  const selected = market.stocks.find((stock) => stock.instrument.id === selectedId) ?? null;
  const ordered = useMemo(() => [...market.stocks].sort((a, b) => a.instrument.symbol.localeCompare(b.instrument.symbol)), [market.stocks]);
  const navigate = (direction: string) => {
    if (!selected) return;
    const index = ordered.findIndex((stock) => stock.instrument.id === selected.instrument.id);
    const next = direction === "prev" ? (index - 1 + ordered.length) % ordered.length : (index + 1) % ordered.length;
    setSelectedId(ordered[next].instrument.id);
  };
  const bulls = pool.filter((stock) => stock.changePct >= 0).length;
  const bears = pool.length - bulls;

  return (
    <div className="page xray-page">
      <PageHeader
        eyebrow="Market X-Ray · NSE F&O"
        title="The field before the names."
        description="Every covered stock is one intraday trail: bullish above the spine, bearish below, intensity set by the liquidity score. The wall ranks the names that deserve a chart open."
        actions={<>{mode === "LIVE" ? <button className="btn btn-sm btn-outline" onClick={refresh} disabled={isRefreshing}><RefreshCw size={13} className={isRefreshing ? "spin" : ""} /> Refresh</button> : null}<Link href="/app/terminal?side=liquidity" className="btn btn-sm btn-primary"><Radar size={13} /> Liquidity board</Link></>}
      />

      <div className="market-summary">
        <div className="stat"><span className="stat-label">Leading sector</span><span className="stat-value" style={{ fontSize: 18 }}>{leader?.sector ?? "—"}</span><span className="stat-hint">{leader ? `${pct(leader.avgReturn)} equal-weight` : "no sector data"}</span></div>
        <div className="stat"><span className="stat-label">Bullish trails</span><span className="stat-value bull">{bulls}</span><span className="stat-hint">previous-close return ≥ 0</span></div>
        <div className="stat"><span className="stat-label">Bearish trails</span><span className="stat-value bear">{bears}</span><span className="stat-hint">previous-close return &lt; 0</span></div>
        <div className="stat"><span className="stat-label">OI coverage</span><span className="stat-value">{market.oiCoverage}<span className="unit"> / {market.universeSize}</span></span><span className="stat-hint">{market.oiAsOf || "unavailable"}</span></div>
        <div className="stat"><span className="stat-label">Lagging sector</span><span className="stat-value" style={{ fontSize: 18 }}>{laggard?.sector ?? "—"}</span><span className="stat-hint">{laggard ? `${pct(laggard.avgReturn)} equal-weight` : "no sector data"}</span></div>
      </div>

      <div className="xray-toolbar">
        <div className="segmented" role="group" aria-label="Filter X-Ray by side">
          <button className={side === "all" ? "active" : ""} onClick={() => setSide("all")} aria-pressed={side === "all"}>All {pool.length}</button>
          <button className={side === "bullish" ? "active" : ""} onClick={() => setSide("bullish")} aria-pressed={side === "bullish"}>Bullish {bulls}</button>
          <button className={side === "bearish" ? "active" : ""} onClick={() => setSide("bearish")} aria-pressed={side === "bearish"}>Bearish {bears}</button>
        </div>
        <div className="flex" style={{ gap: 6 }}>
          <SlidersHorizontal size={14} className="faint" />
          <select className="select" value={sector} onChange={(event) => setSector(event.target.value)} aria-label="Filter X-Ray by sector" style={{ width: 170, minHeight: 38 }}>
            <option value="all">All sectors</option>
            {sectors.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <span className="result-count">Trail opacity = liquidity · wall ranked by score · {mode === "LIVE" ? "live public feed" : "deterministic demo"}</span>
      </div>

      <div className="xray-layout">
        <section className="panel xray-panel">
          <div className="panel-head">
            <div><h2 className="panel-title"><Radar size={14} style={{ display: "inline", marginRight: 6, verticalAlign: "-2px" }} />Session field</h2><p className="panel-subtitle">One path per stock, normalised per stock for shape and biased by its move from previous close. Vertical position is a lane, not a price axis; hover or click a trail.</p></div>
            <Badge tone={market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear"} dot>{market.coverage}/{market.universeSize} fresh</Badge>
          </div>
          <MarketXray stocks={filtered} onSelect={(stock) => setSelectedId(stock.instrument.id)} selectedId={selectedId} trails={trails} startLabel="09:15" endLabel={market.asOf.replace(" IST", "")} />
          <div className="panel-foot"><span>{filtered.filter((stock) => stock.bars1m.length > 0).length} trails drawn · bullish above the spine, bearish below</span><span>{market.asOf} · snapshot #{market.snapshotVersion} · {market.source}</span></div>
        </section>

        <aside className="xray-wall">
          <div className="xray-wall-head">
            <div><h2 className="panel-title">Participation wall</h2><p className="panel-subtitle">Top 20 by liquidity score in this filter. Click a card to open the chart drawer.</p></div>
            <span className="badge badge-muted">{cards.length} / {filtered.length}</span>
          </div>
          <div className="xray-cards">
            {cards.map((stock) => {
              const bull = stock.changePct >= 0;
              const state = buildupState(stock.strength, stock.oi?.changePct ?? null);
              return (
                <button key={stock.instrument.id} className={`xray-card ${bull ? "is-bull" : "is-bear"}`} onClick={() => setSelectedId(stock.instrument.id)} aria-label={`Open ${stock.instrument.symbol} at ${pct(stock.changePct)}`}>
                  <div className="xray-card-head"><b>{stock.instrument.symbol}</b><span className={bull ? "bull" : "bear"}>{pct(stock.changePct)}</span></div>
                  <div className="xray-card-sub">{stock.instrument.sector} · <span className={BUILD_TONE[state]}>{BUILDUP_LABEL[state]}</span></div>
                  <div className="xray-card-foot">
                    <Sparkline bars={stock.bars1m} positive={bull} />
                    <span className="xray-card-score">{stock.liquidity?.score ?? "—"}<span className="faint" style={{ fontSize: 8 }}>/100</span></span>
                  </div>
                  <div className="xray-meter" aria-hidden><span style={{ width: `${Math.max(0, Math.min(100, stock.liquidity?.score ?? 0))}%` }} /></div>
                  <div className="xray-card-meta"><span>strength {signed(stock.strength, 2)}</span><span>OI {stock.oi?.changePct == null ? "—" : pct(stock.oi.changePct, 1)}</span></div>
                </button>
              );
            })}
            {cards.length === 0 ? <div className="board-empty">No instrument in this filter has a drawable session path.</div> : null}
          </div>
          <div className="panel-foot"><span>Card order: liquidity score, then absolute move</span><span>Choppy names can appear with a zero score</span></div>
        </aside>
      </div>

      <div className="disclaimer-note" style={{ marginTop: 14 }}>
        <Info size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
        The X-Ray is a visual index of the same versioned snapshot used by the boards and drawers. A trail is price history, not a forecast; lane order is presentation only. {market.mode} · {market.asOf} · source {market.source}.
      </div>

      {selected ? <StockDrawer stock={selected} onClose={() => setSelectedId(null)} onNavigate={navigate} /> : null}
    </div>
  );
}
