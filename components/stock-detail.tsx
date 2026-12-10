"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Clock3,
  ExternalLink, Info, Layers, Maximize2, Minimize2, TrendingDown, TrendingUp, X,
} from "lucide-react";
import type { Bar, Setup, StockSnapshot } from "@/lib/types";
import { istDateTimeLabel, round } from "@/lib/calculations";
import { compactInr, compactNum, inr, num, pct, signed } from "@/lib/format";
import { Badge } from "./ui";
import { StockChart } from "./stock-chart";
import { useMarketData } from "./market-data-provider";

const REASON_LABEL: Record<string, string> = {
  selected: "Selected candidate",
  sector_cap: "Sector cap reached (max two per side)",
  outside_top_three: "Outside the top three of this side",
  no_active_zone: "No active same-direction setup",
  insufficient_history: "Insufficient history for strength",
  stale_data: "Stale instrument excluded",
  anomalous_move: "Anomaly flagged; levels suppressed",
};

function setupForStock(stock: StockSnapshot): Setup | null {
  if (stock.strength !== null && stock.strength < 0) return stock.currentBearish ?? stock.currentBullish;
  return stock.currentBullish ?? stock.currentBearish;
}

export function StockDetail({ stock, onNavigate }: { stock: StockSnapshot; onNavigate?: (id: string) => void }) {
  const { market } = useMarketData();
  const [selectedSetupId, setSelectedSetupId] = useState<string | null>(null);
  const [fullBars, setFullBars] = useState<Bar[] | null>(null);

  useEffect(() => {
    setSelectedSetupId(setupForStock(stock)?.id ?? null);
  }, [stock.instrument.id]);

  useEffect(() => {
    setFullBars(null);
    if (market.mode !== "LIVE" || !stock.barsPartial) return;
    let active = true;
    fetch(`/api/market/bars/${stock.instrument.id}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() as Promise<{ bars1m?: Bar[] }> : null))
      .then((payload) => { if (active && payload?.bars1m?.length) setFullBars(payload.bars1m); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [stock.instrument.id, stock.barsPartial, market.mode]);

  const chartBars = fullBars ?? stock.bars1m;

  const activeSetups = [...stock.setups].sort((a, b) => b.detectedAt - a.detectedAt);
  const selectedSetup = activeSetups.find((s) => s.id === selectedSetupId) ?? setupForStock(stock);
  const side = stock.strength !== null && stock.strength < 0 ? "bear" : "bull";
  const directionIcon = side === "bear" ? <TrendingDown size={15} /> : <TrendingUp size={15} />;
  const changePositive = stock.changePct >= 0;
  const vwapDistance = stock.vwap ? ((stock.last - stock.vwap) / stock.vwap) * 100 : null;
  const zoneRef = selectedSetup ? (selectedSetup.side === "bullish" ? selectedSetup.zoneHigh : selectedSetup.zoneLow) : null;

  return (
    <div>
      <div className="breadcrumbs">
        <Link href="/app">Home</Link><ChevronRight size={11} /><Link href="/app/terminal">Terminal</Link><ChevronRight size={11} /><span>{stock.instrument.symbol}</span>
      </div>
      <div className="stock-headline">
        <div>
          <div className="flex-wrap flex" style={{ gap: 8, marginBottom: 8 }}>
            <Badge tone="accent">CASH</Badge>
            <Badge>{stock.instrument.sector}</Badge>
            <Badge tone={stock.freshness === "fresh" ? "bull" : "amber"} dot>{stock.freshness}</Badge>
            {stock.anomaly ? <Badge tone="amber"><AlertTriangle size={10} /> anomaly</Badge> : null}
            {selectedSetup && selectedSetup.status === "active" ? <Badge tone={selectedSetup.side === "bullish" ? "bull" : "bear"}>active {selectedSetup.side} zone</Badge> : null}
          </div>
          <h2 style={{ fontSize: 24 }}>{stock.instrument.symbol} <span className="muted" style={{ fontWeight: 400, fontSize: 15, letterSpacing: 0 }}>{stock.instrument.name}</span></h2>
          <div className="stock-price" style={{ marginTop: 8 }}>
            <span className="last">{stock.bars1m.length ? inr(stock.last) : "—"}</span>
            {stock.bars1m.length ? <span className={`change ${changePositive ? "bull" : "bear"}`}>{changePositive ? <ArrowUpRight size={13} style={{ display: "inline", verticalAlign: "-2px" }} /> : <ArrowDownRight size={13} style={{ display: "inline", verticalAlign: "-2px" }} />} {pct(stock.changePct)}</span> : <span className="change faint">live source unavailable</span>}
            <span className="tiny faint">{stock.bars1m.length ? `vs prev close ${inr(stock.prevClose)}` : "excluded from ranks and candidates"}</span>
          </div>
        </div>      </div>

      <div className="stat-strip">
        <div className="mini-stat"><span>Strength</span><b className={stock.strength === null ? "faint" : stock.strength > 0 ? "bull" : stock.strength < 0 ? "bear" : ""}>{stock.strength === null ? "unavailable" : signed(stock.strength, 2)}</b></div>
        <div className="mini-stat"><span>Side rank</span><b>{stock.rank === null ? "—" : `#${stock.rank}`}{stock.isNew ? " · new" : ""}</b></div>
        <div className="mini-stat"><span>Percentile</span><b>{stock.percentile === null ? "unavailable" : `${num(stock.percentile, 1)}`}</b></div>
        <div className="mini-stat"><span>VWAP distance</span><b className={vwapDistance === null ? "faint" : vwapDistance >= 0 ? "bull" : "bear"}>{stock.vwap === null ? "unavailable" : pct(vwapDistance)}</b></div>
      </div>

      <StockChart key={`${stock.instrument.id}-${fullBars ? "full" : "partial"}`} bars1m={chartBars} setup={selectedSetup ?? null} tickSize={stock.instrument.tickSize} symbol={stock.instrument.symbol} dataMode={market.mode} />

      <div className="drawer-section">
        <h3>Liquidity &amp; open interest</h3>
        <p className="small muted" style={{ marginTop: -2 }}>Participation filter from directional strength, futures OI change, 15-minute momentum and session traded value. A choppy move scores zero; missing OI lowers confidence but is not treated as zero build-up.</p>
        <div className="setup-summary">
          <div className="setup-box"><span>Liquidity score</span><b className={stock.liquidity === null ? "faint" : stock.liquidity.band === "hot" ? "bull" : ""}>{stock.liquidity === null ? "unavailable" : `${stock.liquidity.score}/100 · ${stock.liquidity.band}`}</b><p>{stock.liquidity === null ? "Strength history is unavailable." : `Strength ${stock.liquidity.components.strength.toFixed(1)} · OI ${stock.liquidity.components.oi.toFixed(1)} · momentum ${stock.liquidity.components.momentum.toFixed(1)} · value ${stock.liquidity.components.turnover.toFixed(1)}`}</p></div>
          <div className="setup-box"><span>Futures OI change</span><b className={stock.oi?.changePct == null ? "faint" : stock.oi.changePct >= 0 ? "bull" : "bear"}>{stock.oi === null ? "unavailable" : `${compactNum(stock.oi.latest)} · ${pct(stock.oi.changePct, 1)}`}</b><p>{stock.oi === null ? "The public OI endpoint did not return this underlying." : `${compactNum(stock.oi.change)} contracts vs previous session close. OI is the futures series, not option OI. As of ${stock.oi.asOf || "the latest NSE snapshot"}.`}</p></div>
          <div className="setup-box"><span>15-minute momentum</span><b className={stock.liquidity?.momentumPct == null ? "faint" : stock.liquidity.momentumPct >= 0 ? "bull" : "bear"}>{stock.liquidity?.momentumPct == null ? "unavailable" : pct(stock.liquidity.momentumPct, 2)}</b><p>Return over the last 15 completed one-minute bars. Not an annualised or projected figure.</p></div>
          <div className="setup-box"><span>Session traded value</span><b>{stock.liquidity?.turnover == null ? "unavailable" : compactInr(stock.liquidity.turnover)}</b><p>Completed one-minute volume × last price. An approximation, not exchange turnover.</p></div>
        </div>
      </div>

      <div className="flex between" style={{ marginTop: 12, gap: 10 }}>
        <div className="flex" style={{ gap: 6, flexWrap: "wrap" }}>
          <Badge tone={stock.candidate ? "bull" : "muted"}>{stock.candidate ? "Candidate" : "Not a candidate"}</Badge>
          <span className="tiny faint">{REASON_LABEL[stock.candidateReason] ?? stock.candidateReason}</span>
        </div>
        {selectedSetup ? <span className="tiny faint">Detected {istDateTimeLabel(selectedSetup.detectedAt)} IST</span> : null}
      </div>

      {selectedSetup ? (
        <>
          <div className="setup-summary">
            <div className="setup-box"><span>Zone ({selectedSetup.side})</span><b>{inr(selectedSetup.zoneLow)} – {inr(selectedSetup.zoneHigh)}</b><p>Origin {istDateTimeLabel(selectedSetup.originAt)} · {selectedSetup.interaction}</p></div>
            <div className="setup-box"><span>Invalidation reference</span><b className="bear">{inr(selectedSetup.invalidation)}</b><p>One tick beyond the zone. Chart reference, not a stop order.</p></div>
            <div className="setup-box"><span>R:R (zone based)</span><b>{selectedSetup.riskReward === null ? "unavailable" : `${num(selectedSetup.riskReward, 2)} : 1`}</b><p>{selectedSetup.riskReward === null ? "Second level or risk distance is unavailable." : "Distance ratio, not a probability."}</p></div>
            <div className="setup-box"><span>Level snapshot</span><b>{selectedSetup.levelsAhead.length} ahead · {selectedSetup.levelsBehind.length} behind</b><p>Frozen at detection. Crossed levels stay in their original position.</p></div>
          </div>
          <div className="drawer-section">
            <h3>Level details</h3>
            <div className="panel">
              <div className="table-wrap">
                <table className="data-table level-table">
                  <thead><tr><th>Price</th><th>Type</th><th>Source</th><th>Distance</th><th>State</th></tr></thead>
                  <tbody>
                    {[...selectedSetup.levelsAhead, ...selectedSetup.levelsBehind].map((level) => (
                      <tr key={level.id}>
                        <td className="mono">{inr(level.price)}</td>
                        <td>{level.kind === "ahead" ? "Ahead" : "Behind"}</td>
                        <td className="muted">{level.source}</td>
                        <td>{zoneRef === null ? "—" : `${num(Math.abs(level.price - zoneRef), 2)} pts`}</td>
                        <td>{level.crossed ? <Badge tone="amber">Crossed</Badge> : <Badge tone="muted">Open</Badge>}</td>
                      </tr>
                    ))}
                    {selectedSetup.levelsAhead.length + selectedSetup.levelsBehind.length === 0 ? (
                      <tr><td colSpan={5} className="muted">No qualifying levels were available at detection. R:R is unavailable rather than synthetic.</td></tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="drawer-section">
            <h3>Level snapshot basis</h3>
            <p className="small muted">Ahead levels are confirmed, unbroken swing levels and the session extreme at detection; behind levels use confirmed swings and the session open. Duplicate prices within two ticks are collapsed, keeping the oldest evidence. A completed close beyond a level marks it crossed without moving the price.</p>
          </div>
        </>
      ) : (
        <div className="drawer-section">
          <div className="empty-state empty-compact" style={{ border: "1px solid var(--border)", borderRadius: 9, background: "var(--panel-2)" }}>
            <Layers size={18} />
            <h3>No order-block setup is active</h3>
            <p>This stock may still be ranked. No zone, invalidation or R:R is displayed without a qualifying chronological setup.</p>
          </div>
        </div>
      )}

      {activeSetups.length > 1 ? (
        <div className="drawer-section">
          <h3>Setups this session ({activeSetups.length})</h3>
          <div className="stack-sm">
            {activeSetups.map((setup) => (
              <button key={setup.id} className={`older-setup ${selectedSetup?.id === setup.id ? "selected" : ""}`} onClick={() => setSelectedSetupId(setup.id)}>
                <span className="flex" style={{ gap: 8 }}>
                  {setup.side === "bullish" ? <TrendingUp size={13} className="bull" /> : <TrendingDown size={13} className="bear" />}
                  <span><b className="mono" style={{ fontSize: 10 }}>{setup.zoneLow.toFixed(2)}–{setup.zoneHigh.toFixed(2)}</b><span className="tiny faint" style={{ display: "block" }}>{istDateTimeLabel(setup.detectedAt)} · {setup.status}</span></span>
                </span>
                <span className="flex" style={{ gap: 6 }}>{setup.id === setupForStock(stock)?.id ? <Badge tone="accent">Current</Badge> : null}<span className={`badge ${setup.status === "active" ? "badge-bull" : setup.status === "invalidated" ? "badge-bear" : "badge-muted"}`}>{setup.status}</span></span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="drawer-section">
        <h3>Instrument &amp; data</h3>
        <div className="setup-summary">
          <div className="setup-box"><span>Instrument</span><b>{stock.instrument.symbol} · CASH</b><p>Exchange cash-equity series. F&amp;O eligibility does not make cash and futures prices interchangeable.</p></div>
          <div className="setup-box"><span>Baseline range</span><b>{inr(stock.baseline)}</b><p>Mean daily high-low over valid history. {stock.historyCount} sessions loaded.</p></div>
          <div className="setup-box"><span>Session VWAP</span><b>{stock.vwap === null ? "unavailable" : inr(stock.vwap)}</b><p>Bar-based session VWAP from typical price × volume. Coverage {num(stock.vwapCoverage, 1)}%. Not tick-accurate.</p></div>
          <div className="setup-box"><span>Snapshot</span><b>{market.asOf} · #{market.snapshotVersion}</b><p>{market.mode} · {market.source} · calculation {market.calculationVersion}</p></div>
          <div className="setup-box"><span>OI source</span><b>{stock.oi === null ? "unavailable" : market.mode === "DEMO" ? "demo fixture" : "NSE public"}</b><p>{stock.oi?.source ?? "No OI row for this underlying."} {stock.oi?.asOf ? `As of ${stock.oi.asOf}.` : ""} Not a licensed derivatives feed.</p></div>
        </div>
      </div>
      <div className="disclaimer-note"><Info size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />Prices from an unofficial public feed; OI from an unofficial NSE endpoint. Liquidity is a mechanical filter, not a recommendation. Zones are pattern evidence, not proof of institutional orders. R:R is not a probability. No trade execution is available. <Link href="/legal/disclosures" style={{ textDecoration: "underline" }}>Methodology</Link>.</div>
      {onNavigate ? (
        <div className="flex between" style={{ marginTop: 16 }}>
          <button className="btn btn-sm btn-ghost" onClick={() => onNavigate("prev")}><ChevronLeft size={14} /> Previous stock</button>
          <button className="btn btn-sm btn-ghost" onClick={() => onNavigate("next")}>Next stock <ChevronRight size={14} /></button>
        </div>
      ) : null}
    </div>
  );
}

export function StockDrawer({ stock, onClose, onNavigate }: { stock: StockSnapshot; onClose: () => void; onNavigate: (id: string) => void }) {
  const { market } = useMarketData();
  const [full, setFull] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const getFocusable = () => Array.from(node?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []).filter((el) => !el.hasAttribute("disabled"));
    getFocusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const list = getFocusable();
        if (!list.length) return;
        if (event.shiftKey && document.activeElement === list[0]) { event.preventDefault(); list[list.length - 1].focus(); }
        else if (!event.shiftKey && document.activeElement === list[list.length - 1]) { event.preventDefault(); list[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; previous?.focus?.(); };
  }, []);

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className={`drawer ${full ? "full" : ""}`} role="dialog" aria-modal="true" aria-label={`${stock.instrument.symbol} details`}>
        <div className="drawer-head">
          <div className="drawer-title">
            <span className="avatar">{stock.instrument.symbol.slice(0, 2)}</span>
            <div><h2>{stock.instrument.symbol} <Badge tone="accent">CASH</Badge></h2><p>{stock.instrument.name} · {stock.instrument.sector} · as of {market.asOf}</p></div>
          </div>
          <div className="drawer-actions">
            <button className="icon-btn" onClick={() => setFull((f) => !f)} aria-label={full ? "Exit full screen" : "Full screen chart"}>{full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
            <button className="icon-btn" onClick={onClose} aria-label="Close stock details"><X size={18} /></button>
          </div>
        </div>
        <div className="drawer-nav">
          <span className="flex tiny faint drawer-asof"><Clock3 size={12} /> {market.mode} snapshot · {market.asOf}</span>
          <div className="stock-nav">
            <button className="btn btn-sm btn-ghost" onClick={() => onNavigate("prev")}><ChevronLeft size={13} /> Prev</button>
            <button className="btn btn-sm btn-ghost" onClick={() => onNavigate("next")}>Next <ChevronRight size={13} /></button>
            <Link href={`/app/stocks/${stock.instrument.id}`} className="btn btn-sm btn-outline" onClick={onClose}><ExternalLink size={12} /> Page</Link>
          </div>
        </div>
        <div className="drawer-body"><StockDetail stock={stock} onNavigate={(dir) => onNavigate(dir)} /></div>
      </div>
    </div>
  );
}
