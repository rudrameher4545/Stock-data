"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle, ArrowDown, ArrowUp, ChartCandlestick, Info, Minus, Pause, Play, RefreshCw, Search, SlidersHorizontal, X,
} from "lucide-react";
import { inr, num, pct, signed } from "@/lib/format";
import type { Side, StockSnapshot } from "@/lib/types";
import { PageHeader, Badge } from "@/components/ui";
import { Sparkline } from "@/components/sparkline";
import { StockDrawer } from "@/components/stock-detail";
import { useMarketData } from "@/components/market-data-provider";

function Movement({ stock }: { stock: StockSnapshot }) {
  if (stock.isNew) return <span className="rank-new">NEW</span>;
  if (stock.rankMovement === null) return <span className="rank-flat">—</span>;
  if (stock.rankMovement === 0) return <span className="rank-flat"><Minus size={10} /> 0</span>;
  if (stock.rankMovement > 0) return <span className="rank-move rank-up"><ArrowUp size={10} />{stock.rankMovement}</span>;
  return <span className="rank-move rank-down"><ArrowDown size={10} />{Math.abs(stock.rankMovement)}</span>;
}

function BoardTable({
  stocks,
  side,
  onSelect,
  emptyLabel,
}: {
  stocks: StockSnapshot[];
  side: Side;
  onSelect: (stock: StockSnapshot) => void;
  emptyLabel: string;
}) {
  if (!stocks.length) {
    return <div className="board-empty">{emptyLabel}</div>;
  }
  return (
    <div className="table-wrap">
      <table className="board-table">
        <thead>
          <tr>
            <th aria-label="Rank">#</th>
            <th>Instrument</th>
            <th className="num">Last</th>
            <th className="num">Chg</th>
            <th className="num">Strength</th>
            <th className="num">Liquidity</th>
            <th>Move</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {stocks.map((stock) => {
            const isBull = side === "bullish";
            return (
              <tr key={stock.instrument.id} tabIndex={0} role="button" onClick={() => onSelect(stock)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(stock); } }} className={isBull ? "" : "bear"} aria-label={`Open ${stock.instrument.symbol} chart`}>
                <td className="rank">{stock.rank ?? "—"}</td>
                <td>
                  <div className="sym-cell">
                    <span className="sym-badge">{stock.instrument.symbol.slice(0, 3)}</span>
                    <span className="sym-name"><b>{stock.instrument.symbol}</b><span>{stock.instrument.sector} · CASH</span></span>
                  </div>
                </td>
                <td className="num"><span className="ltp">{inr(stock.last)}</span><Sparkline bars={stock.bars1m} positive={isBull} /></td>
                <td className={`num mono ${stock.changePct >= 0 ? "bull" : "bear"}`}>{pct(stock.changePct)}</td>
                <td className={`num mono strong ${isBull ? "bull" : "bear"}`}>{signed(stock.strength, 2)}</td>
                <td className="num mono liq-cell">
                  <span className={stock.liquidity === null ? "faint" : stock.liquidity.band === "hot" ? "bull" : ""}>{stock.liquidity === null ? "—" : stock.liquidity.score}</span>
                  <span className="tiny faint">{stock.oi?.changePct == null ? "OI —" : `OI ${pct(stock.oi.changePct, 1)}`}</span>
                </td>
                <td><Movement stock={stock} />{stock.anomaly ? <span className="flag"><AlertTriangle size={9} /></span> : null}</td>
                <td><button className="chart-btn" onClick={(e) => { e.stopPropagation(); onSelect(stock); }} aria-label={`Open ${stock.instrument.symbol} chart`}><ChartCandlestick size={11} /> Chart</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function LiquidityTable({ stocks, onSelect }: { stocks: StockSnapshot[]; onSelect: (stock: StockSnapshot) => void }) {
  if (!stocks.length) return <div className="board-empty">No instrument has a positive liquidity score at this snapshot. A choppy move scores zero and is not ranked.</div>;
  return (
    <div className="table-wrap">
      <table className="board-table liquidity-table">
        <thead>
          <tr><th>#</th><th>Instrument</th><th>Side</th><th className="num">Last</th><th className="num">Chg</th><th className="num">OI Δ</th><th className="num">15m</th><th className="num">Strength</th><th className="num">Liquidity</th><th></th></tr>
        </thead>
        <tbody>
          {stocks.map((stock, index) => {
            const bull = (stock.strength ?? 0) > 0;
            return (
              <tr key={stock.instrument.id} tabIndex={0} role="button" onClick={() => onSelect(stock)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(stock); } }} aria-label={`Open ${stock.instrument.symbol} chart`}>
                <td className="rank">{index + 1}</td>
                <td><div className="sym-cell"><span className="sym-badge">{stock.instrument.symbol.slice(0, 3)}</span><span className="sym-name"><b>{stock.instrument.symbol}</b><span>{stock.instrument.sector}</span></span></div></td>
                <td>{bull ? <span className="bull">Bullish</span> : <span className="bear">Bearish</span>}</td>
                <td className="num">{inr(stock.last)}</td>
                <td className={`num mono ${stock.changePct >= 0 ? "bull" : "bear"}`}>{pct(stock.changePct)}</td>
                <td className={`num mono ${stock.oi?.changePct == null ? "faint" : stock.oi.changePct >= 0 ? "bull" : "bear"}`}>{stock.oi?.changePct == null ? "—" : pct(stock.oi.changePct, 1)}</td>
                <td className={`num mono ${stock.liquidity?.momentumPct == null ? "faint" : stock.liquidity.momentumPct >= 0 ? "bull" : "bear"}`}>{stock.liquidity?.momentumPct == null ? "—" : pct(stock.liquidity.momentumPct, 2)}</td>
                <td className={`num mono ${bull ? "bull" : "bear"}`}>{signed(stock.strength, 2)}</td>
                <td className="num mono"><b>{stock.liquidity?.score ?? "—"}</b> <span className="tiny faint">{stock.liquidity?.band ?? ""}</span></td>
                <td><button className="chart-btn" onClick={(e) => { e.stopPropagation(); onSelect(stock); }} aria-label={`Open ${stock.instrument.symbol} chart`}><ChartCandlestick size={11} /> Chart</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TerminalContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { market, mode, isRefreshing, refresh } = useMarketData();
  const [query, setQuery] = useState("");
  const [paused, setPaused] = useState(false);
  const [pausedRanks, setPausedRanks] = useState<Record<string, number> | null>(null);

  const boardParam = params.get("side");
  const board = boardParam === "bearish" ? "bearish" : boardParam === "liquidity" ? "liquidity" : "bullish";
  const sector = params.get("sector") ?? "all";
  const selectedId = params.get("selected");
  const selected = market.stocks.find((s) => s.instrument.id === selectedId) ?? null;
  const sectors = useMemo(() => [...new Set(market.stocks.map((s) => s.instrument.sector))].sort(), [market.stocks]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (!value || value === "all") next.delete(key); else next.set(key, value);
    router.replace(`/app/terminal${next.toString() ? `?${next.toString()}` : ""}`, { scroll: false });
  };

  const sideStocks = (side: Side) => market.stocks
    .filter((s) => s.rank !== null && (side === "bullish" ? (s.strength ?? 0) > 0 : (s.strength ?? 0) < 0))
    .filter((s) => sector === "all" || s.instrument.sector === sector)
    .sort((a, b) => {
      if (pausedRanks) {
        const pa = pausedRanks[`${side}:${a.instrument.id}`] ?? a.rank ?? 999;
        const pb = pausedRanks[`${side}:${b.instrument.id}`] ?? b.rank ?? 999;
        return pa - pb;
      }
      return (a.rank ?? 999) - (b.rank ?? 999);
    })
    .slice(0, 20);

  const liquidityStocks = useMemo(() => market.stocks
    .filter((s) => s.liquidity !== null && (s.strength ?? 0) !== 0 && s.freshness === "fresh" && !s.anomaly)
    .filter((s) => sector === "all" || s.instrument.sector === sector)
    .sort((a, b) => (b.liquidity?.score ?? 0) - (a.liquidity?.score ?? 0) || a.instrument.symbol.localeCompare(b.instrument.symbol))
    .slice(0, 20), [market.stocks, sector]);

  const togglePaused = () => {
    if (paused) {
      setPaused(false);
      setPausedRanks(null);
      return;
    }
    const snapshot: Record<string, number> = {};
    for (const stock of market.stocks) {
      if (stock.rank === null || stock.strength === null) continue;
      snapshot[`${stock.strength > 0 ? "bullish" : "bearish"}:${stock.instrument.id}`] = stock.rank;
    }
    setPausedRanks(snapshot);
    setPaused(true);
  };

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return market.stocks.filter((s) => s.instrument.symbol.toLowerCase().includes(q) || s.instrument.name.toLowerCase().includes(q) || s.instrument.sector.toLowerCase().includes(q));
  }, [market.stocks, query]);

  const ordered = useMemo(() => [...market.stocks].sort((a, b) => a.instrument.symbol.localeCompare(b.instrument.symbol)), [market.stocks]);
  const navigateStock = (direction: string) => {
    if (!selected) return;
    const index = ordered.findIndex((s) => s.instrument.id === selected.instrument.id);
    const nextIndex = direction === "prev"
      ? (index - 1 + ordered.length) % ordered.length
      : (index + 1) % ordered.length;
    updateParam("selected", ordered[nextIndex].instrument.id);
  };

  const focusRow = (stock: StockSnapshot) => {
    updateParam("selected", stock.instrument.id);
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Ranked terminal · NSE F&O"
        title="Directional strength, both sides."
        description="Ranked from one versioned snapshot. Sector filters change the visible subset without changing global rank; search can open any covered instrument."
        actions={<>{mode === "LIVE" ? <button className="btn btn-sm btn-outline" onClick={refresh} disabled={isRefreshing}><RefreshCw size={13} className={isRefreshing ? "spin" : ""} /> Refresh</button> : null}<span className={`badge ${market.sessionState === "open" ? "badge-bull" : "badge-muted"}`} style={{ height: 28 }}><span className="badge-dot" />{market.sessionState} · {market.asOf}</span></>}
      />

      <div className="market-summary six">
        <div className="stat"><span className="stat-label">Breadth up</span><span className="stat-value bull">{market.breadth.advancing}</span><span className="stat-hint">previous-close return</span></div>
        <div className="stat"><span className="stat-label">Breadth down</span><span className="stat-value bear">{market.breadth.declining}</span><span className="stat-hint">previous-close return</span></div>
        <div className="stat"><span className="stat-label">Coverage</span><span className="stat-value">{market.coverage}<span className="unit"> / {market.universeSize}</span></span><span className="stat-hint">fresh cash instruments</span></div>
        <div className="stat"><span className="stat-label">Snapshot</span><span className="stat-value" style={{ fontSize: 18 }}>#{market.snapshotVersion}</span><span className="stat-hint">{market.asOf} · {market.health.toLowerCase()}</span></div>
        <div className="stat"><span className="stat-label">OI coverage</span><span className="stat-value">{market.oiCoverage}<span className="unit"> / {market.universeSize}</span></span><span className="stat-hint">{mode === "DEMO" ? "deterministic demo OI" : "futures OI from NSE"}</span></div>
        <div className="stat"><span className="stat-label">Candidates</span><span className="stat-value" style={{ fontSize: 18 }}>{market.candidates.bullish.length} <span className="bull">bull</span> · {market.candidates.bearish.length} <span className="bear">bear</span></span><span className="stat-hint">max 3 each side, 2 per sector</span></div>
      </div>

      <div className="terminal-toolbar">
        <div className="input-group search">
          <Search size={15} />
          <input className="input" placeholder="Symbol, company or sector…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search all covered instruments" />
          {query ? <button className="icon-btn" style={{ position: "absolute", right: 2, top: 3 }} onClick={() => setQuery("")} aria-label="Clear search"><X size={14} /></button> : null}
        </div>
        <div className="flex" style={{ gap: 6 }}>
          <SlidersHorizontal size={14} className="faint" />
          <select className="select" value={sector} onChange={(e) => updateParam("sector", e.target.value)} aria-label="Filter by sector" style={{ width: 160, minHeight: 40 }}>
            <option value="all">All sectors</option>
            {sectors.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {board !== "liquidity" ? <button className={`btn btn-sm ${paused ? "btn-subtle" : "btn-ghost"}`} onClick={togglePaused} aria-pressed={paused} title="Pause visual reordering while live values continue to update">
          {paused ? <Play size={13} /> : <Pause size={13} />} {paused ? "Reordering paused" : "Pause reordering"}
        </button> : null}
        {sector !== "all" ? <button className="btn btn-sm btn-ghost" onClick={() => updateParam("sector", null)}><X size={12} /> Clear sector</button> : null}
        <span className="result-count">{query ? `${searchResults?.length ?? 0} matches in all ${market.universeSize} covered` : `${sector === "all" ? "All sectors" : sector} · up to 20 per side · ${market.oiCoverage}/${market.universeSize} OI covered`}</span>
      </div>

      {paused ? <div className="small faint" style={{ margin: "-4px 0 12px", display: "flex", gap: 6, alignItems: "center" }}><Info size={12} /> Visual reordering is paused at snapshot #{market.snapshotVersion}. Live values can update without moving rows; current rank numbers may differ from row order until you resume.</div> : null}

      <div className="board-tabs">
        <div className="segmented" role="group" aria-label="Select board">
          <button className={board === "bullish" ? "active" : ""} onClick={() => updateParam("side", "bullish")} aria-pressed={board === "bullish"}>Bullish {sideStocks("bullish").length}</button>
          <button className={board === "bearish" ? "active" : ""} onClick={() => updateParam("side", "bearish")} aria-pressed={board === "bearish"}>Bearish {sideStocks("bearish").length}</button>
          <button className={board === "liquidity" ? "active" : ""} onClick={() => updateParam("side", "liquidity")} aria-pressed={board === "liquidity"}>Liquidity {liquidityStocks.length}</button>
        </div>
      </div>

      {searchResults ? (
        <section className="panel">
          <div className="panel-head"><div><h2 className="panel-title">Search results</h2><p className="panel-subtitle">All covered instruments matching “{query}” — not limited to the top 20.</p></div><button className="btn btn-sm btn-ghost" onClick={() => setQuery("")}>Back to boards</button></div>
          <div className="table-wrap">
            <table className="board-table">
              <thead><tr><th>Instrument</th><th>Sector</th><th className="num">Last</th><th className="num">Chg</th><th className="num">Strength</th><th className="num">Liquidity</th><th className="num">OI Δ</th><th>Rank</th><th></th></tr></thead>
              <tbody>
                {searchResults.map((stock) => (
                  <tr key={stock.instrument.id} onClick={() => focusRow(stock)} tabIndex={0} role="button" onKeyDown={(e) => { if (e.key === "Enter") focusRow(stock); }} aria-label={`Open ${stock.instrument.symbol}`}>
                    <td><div className="sym-cell"><span className="sym-badge">{stock.instrument.symbol.slice(0, 3)}</span><span className="sym-name"><b>{stock.instrument.symbol}</b><span>{stock.instrument.name}</span></span></div></td>
                    <td>{stock.instrument.sector}</td>
                    <td className="num">{inr(stock.last)}</td>
                    <td className={`num ${stock.changePct >= 0 ? "bull" : "bear"}`}>{pct(stock.changePct)}</td>
                    <td className={`num strong ${(stock.strength ?? 0) > 0 ? "bull" : (stock.strength ?? 0) < 0 ? "bear" : "faint"}`}>{stock.strength === null ? "unavailable" : signed(stock.strength, 2)}</td>
                    <td className="num mono">{stock.liquidity === null ? "—" : `${stock.liquidity.score} ${stock.liquidity.band}`}</td>
                    <td className={`num mono ${stock.oi?.changePct == null ? "faint" : stock.oi.changePct >= 0 ? "bull" : "bear"}`}>{stock.oi?.changePct == null ? "—" : pct(stock.oi.changePct, 1)}</td>
                    <td>{stock.rank === null ? "—" : `#${stock.rank} ${stock.strength! > 0 ? "bull" : "bear"}`}</td>
                    <td><span className="chart-btn"><ChartCandlestick size={11} /> Open</span></td>
                  </tr>
                ))}
                {searchResults.length === 0 ? <tr><td colSpan={9}><div className="board-empty">No covered instrument matches that search. Try a symbol or sector.</div></td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : board === "liquidity" ? (
        <section className="panel">
          <div className="panel-head">
            <div><h2 className="panel-title">Liquidity board</h2><p className="panel-subtitle">Ranked by score across both sides: OI build-up, 15-minute momentum, directional strength and traded value. Choppy moves score zero and are excluded.</p></div>
            <span className="badge badge-muted">{liquidityStocks.length} shown · max 20</span>
          </div>
          <LiquidityTable stocks={liquidityStocks} onSelect={focusRow} />
          <div className="board-foot"><span>Score 0–100 · OI change is futures OI vs previous close</span><span>OI source: {market.oiSource}{market.oiAsOf ? ` · ${market.oiAsOf}` : ""}</span></div>
        </section>
      ) : (
        <div className="boards-grid">
          <section className={`board ${board === "bearish" ? "hide-tablet" : ""}`}>
            <div className="board-head">
              <div className="board-title"><ArrowUp size={15} /> Bullish strength</div>
              <span className="board-meta">{sideStocks("bullish").length} shown · max 20</span>
            </div>
            <BoardTable stocks={sideStocks("bullish")} side="bullish" onSelect={focusRow} emptyLabel={`No bullish rows${sector !== "all" ? ` in ${sector}` : ""} at this snapshot. A zero or unavailable strength is not ranked.`} />
            <div className="board-foot"><span>Sorted by |strength| desc · ties stable</span><span>Detector 5m · rank snapshots</span></div>
          </section>
          <section className={`board ${board === "bullish" ? "hide-tablet" : ""}`}>
            <div className="board-head">
              <div className="board-title bear"><ArrowDown size={15} /> Bearish strength</div>
              <span className="board-meta">{sideStocks("bearish").length} shown · max 20</span>
            </div>
            <BoardTable stocks={sideStocks("bearish")} side="bearish" onSelect={focusRow} emptyLabel={`No bearish rows${sector !== "all" ? ` in ${sector}` : ""} at this snapshot.`} />
            <div className="board-foot"><span>Magnitude ordered · negative scores only</span><span>Stale instruments excluded</span></div>
          </section>
        </div>
      )}

      <div className="disclaimer-note" style={{ marginTop: 14 }}>
        <Info size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
        {market.mode} snapshot #{market.snapshotVersion} · {market.sessionDate} · source {market.source}. Coverage {market.coverage}/{market.universeSize} fresh. Strength uses directional movement from the open, while breadth uses previous-close return — they are different measurements. Liquidity combines strength, futures OI change, 15-minute momentum and traded value; a choppy move scores zero. OI coverage {market.oiCoverage}/{market.universeSize} ({market.oiSource}). Candidate caps: three per side, two per sector.
      </div>

      {selected ? <StockDrawer stock={selected} onClose={() => updateParam("selected", null)} onNavigate={navigateStock} /> : null}
    </div>
  );
}

export default function TerminalPage() {
  return <Suspense fallback={<div className="page"><div className="skeleton" style={{ height: 420 }} /></div>}><TerminalContent /></Suspense>;
}
