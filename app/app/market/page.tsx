"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Info, Map, Radar, SlidersHorizontal } from "lucide-react";
import { inr, num, pct, signed } from "@/lib/format";
import { Badge, PageHeader } from "@/components/ui";
import { MarketMap } from "@/components/market-map";
import { StockDrawer } from "@/components/stock-detail";
import { useMarketData } from "@/components/market-data-provider";

export default function MarketPage() {
  const { market, mode } = useMarketData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = market.stocks.find((s) => s.instrument.id === selectedId) ?? null;
  const ordered = useMemo(() => [...market.stocks].sort((a, b) => a.instrument.symbol.localeCompare(b.instrument.symbol)), [market.stocks]);
  const navigate = (direction: string) => {
    if (!selected) return;
    const i = ordered.findIndex((s) => s.instrument.id === selected.instrument.id);
    const n = direction === "prev" ? (i - 1 + ordered.length) % ordered.length : (i + 1) % ordered.length;
    setSelectedId(ordered[n].instrument.id);
  };
  const sectorSorted = market.sectors;
  const freshStocks = market.stocks.filter((s) => s.freshness === "fresh" && s.bars1m.length > 0);
  const excluded = market.universeSize - freshStocks.length;
  const top = sectorSorted[0];
  const bottom = sectorSorted[sectorSorted.length - 1];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Market map · NSE F&O"
        title="Participation before prediction."
        description="One dot per covered instrument, positioned by move from previous close. Stacking separates overlaps without changing any value; strength and breadth remain separate measures."
        actions={<><Link href="/app/xray" className="btn btn-sm btn-outline"><Radar size={13} /> Open X-Ray</Link><Link href="/app/terminal" className="btn btn-sm btn-primary">Ranked terminal <ArrowRight size={13} /></Link></>}
      />

      <div className="market-summary six">
        <div className="stat"><span className="stat-label">Advancing</span><span className="stat-value bull">{market.breadth.advancing}</span><span className="stat-hint">sign of unrounded return</span></div>
        <div className="stat"><span className="stat-label">Declining</span><span className="stat-value bear">{market.breadth.declining}</span><span className="stat-hint">sign of unrounded return</span></div>
        <div className="stat"><span className="stat-label">Unchanged</span><span className="stat-value">{market.breadth.unchanged}</span><span className="stat-hint">not a missing-value bucket</span></div>
        <div className="stat"><span className="stat-label">Coverage</span><span className="stat-value">{market.coverage}<span className="unit"> / {market.universeSize}</span></span><span className="stat-hint">{excluded} excluded · {mode}</span></div>
        <div className="stat"><span className="stat-label">Leading sector</span><span className="stat-value" style={{ fontSize: 17 }}>{top?.sector ?? "—"}</span><span className="stat-hint">{top ? pct(top.avgReturn) : "—"} equal-weight</span></div>
        <div className="stat"><span className="stat-label">Lagging sector</span><span className="stat-value" style={{ fontSize: 17 }}>{bottom?.sector ?? "—"}</span><span className="stat-hint">{bottom ? pct(bottom.avgReturn) : "—"} equal-weight</span></div>
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="panel-head"><div><h2 className="panel-title"><Map size={14} style={{ display: "inline", marginRight: 6, verticalAlign: "-2px" }} />Market-wide distribution</h2><p className="panel-subtitle">X-axis: (last − adjusted previous close) / adjusted previous close. Fresh up + down + unchanged + excluded equals universe size.</p></div><Badge tone={market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear"} dot>{freshStocks.length} of {market.universeSize} fresh</Badge></div>
        <div className="panel-body"><MarketMap stocks={freshStocks} onSelect={(stock) => setSelectedId(stock.instrument.id)} /></div>
        <div className="panel-foot"><span>Dots beyond the axis are clamped only for display; numeric values are untouched. {excluded} excluded instrument{excluded === 1 ? "" : "s"} not shown.</span><span>Keyboard: Tab to a dot, Enter to open · {market.mode} · {market.asOf}</span></div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div><h2 className="panel-title"><SlidersHorizontal size={14} style={{ display: "inline", marginRight: 6, verticalAlign: "-2px" }} />Sector participation</h2><p className="panel-subtitle">Equal-weight average return, signed strength and contributor count. Sectors below 80% fresh coverage are flagged.</p></div>
          <span className="tiny faint">Default sort: average return</span>
        </div>
        <div className="table-wrap">
          <table className="data-table sector-table">
            <thead><tr><th>Sector</th><th className="num">Avg return</th><th className="num">Avg strength</th><th className="num">Up / down</th><th>Coverage</th><th></th></tr></thead>
            <tbody>
              {sectorSorted.map((sector) => (
                <tr key={sector.sector}>
                  <td><b style={{ color: "var(--text)", fontWeight: 550 }}>{sector.sector}</b>{sector.lowCoverage ? <span className="badge badge-amber" style={{ marginLeft: 7 }}>low coverage</span> : null}</td>
                  <td className={`num mono ${(sector.avgReturn ?? 0) >= 0 ? "bull" : "bear"}`}>{pct(sector.avgReturn)}</td>
                  <td className={`num mono ${(sector.avgStrength ?? 0) >= 0 ? "bull" : "bear"}`}>{signed(sector.avgStrength, 2)}</td>
                  <td className="num"><span className="bull">{sector.advancing}</span> / <span className="bear">{sector.declining}</span> <span className="faint">({sector.freshCount}/{sector.count})</span></td>
                  <td><span className="coverage-bar"><span className={`coverage-fill ${sector.lowCoverage ? "low" : ""}`} style={{ width: `${sector.coverage}%`, display: "block" }} /></span><span className="tiny faint">{num(sector.coverage, 0)}%</span></td>
                  <td><Link href={`/app/terminal?sector=${encodeURIComponent(sector.sector)}`} className="chart-btn">Filter board <ArrowRight size={11} /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel-foot"><span>Sector means use valid contributors only. Missing values are not replaced with zero.</span><span>n = fresh / covered · snapshot #{market.snapshotVersion} · {market.asOf}</span></div>
      </section>

      <div className="disclaimer-note" style={{ marginTop: 14 }}>
        <Info size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
        Anomalies are data/movement flags, not proof of news. In demo mode one intentional opening-gap anomaly is included so the excluded state is visible. Candidate outlines appear only where the full candidate conditions hold. Source: {market.source}.
      </div>

      {selected ? <StockDrawer stock={selected} onClose={() => setSelectedId(null)} onNavigate={navigate} /> : null}
    </div>
  );
}
