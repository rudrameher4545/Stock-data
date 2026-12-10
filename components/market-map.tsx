"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { StockSnapshot } from "@/lib/types";
import { inr, pct, num, signed } from "@/lib/format";

export function MarketMap({ stocks, onSelect }: { stocks: StockSnapshot[]; onSelect: (stock: StockSnapshot) => void }) {
  const [hover, setHover] = useState<StockSnapshot | null>(null);
  const [focus, setFocus] = useState<StockSnapshot | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(900);
  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next) setW(next);
    });
    observer.observe(node);
    setW(node.clientWidth);
    return () => observer.disconnect();
  }, []);
  const H = W < 600 ? 270 : 300;
  const centerY = W < 600 ? 170 : 190;
  const left = W < 600 ? 34 : 42;
  const right = W < 600 ? 18 : 26;
  const maxAbs = useMemo(() => {
    const abs = stocks.map((s) => Math.abs(s.changePct)).sort((a, b) => a - b);
    const p95 = abs[Math.min(abs.length - 1, Math.floor(abs.length * 0.95))] ?? 0;
    return Math.max(4, Math.ceil(p95));
  }, [stocks]);
  const x = (value: number) => left + ((Math.max(-maxAbs, Math.min(maxAbs, value)) + maxAbs) / (maxAbs * 2)) * (W - left - right);
  const bucket = (maxAbs * 2) / 72;
  const grouped = useMemo(() => {
    const map = new Map<number, StockSnapshot[]>();
    for (const stock of stocks) {
      const key = Math.round(stock.changePct / bucket);
      const list = map.get(key) ?? [];
      list.push(stock);
      map.set(key, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [stocks, bucket]);
  const hovered = hover ?? focus;
  const tickCount = W < 600 ? 5 : 9;
  const ticks = Array.from({ length: tickCount }, (_, i) => -maxAbs + (i * maxAbs * 2) / (tickCount - 1));

  return (
    <div className="map-panel" ref={wrapRef}>
      <div className="map-legend">
        <span className="map-legend-item"><span className="legend-dot" style={{ background: "var(--bull)" }} /> Above previous close</span>
        <span className="map-legend-item"><span className="legend-dot" style={{ background: "var(--bear)" }} /> Below previous close</span>
        <span className="map-legend-item"><span style={{ width: 9, height: 9, borderRadius: "50%", border: "1px dashed var(--accent)" }} /> Candidate</span>
        <span className="map-legend-item"><span style={{ width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderBottom: "8px solid var(--amber)" }} /> Anomaly</span>
        <span className="faint">Vertical offset only separates overlapping values.</span>
      </div>
      <svg className="map-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Market map of ${stocks.length} cash instruments by previous-close return. ${stocks.filter(s=>s.candidate).length} candidates.`}>
        <line x1={left} y1={centerY} x2={W - right} y2={centerY} className="map-zero" />
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={x(tick)} y1={centerY - 6} x2={x(tick)} y2={centerY + 8} stroke="var(--border)" strokeWidth="1" />
            <text x={x(tick)} y={centerY + 26} textAnchor="middle" className="map-axis-label">{tick > 0 ? "+" : ""}{tick.toFixed(0)}%</text>
          </g>
        ))}
        <text x={left} y={20} className="map-axis-label">← Previous-close return →</text>
        {grouped.map(([key, group]) => {
          const cx = x(key * bucket);
          return group.map((stock, row) => {
            const cy = centerY - 20 - row * 9;
            const bull = stock.changePct > 0;
            const isHover = hovered?.instrument.id === stock.instrument.id;
            return (
              <g key={stock.instrument.id}>
                {stock.candidate ? <circle cx={cx} cy={cy} r={6.5} className="map-candidate-ring" style={{ color: stock.strength && stock.strength > 0 ? "var(--bull-bright)" : "var(--bear-bright)" }} /> : null}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHover ? 4.6 : 3.4}
                  fill={bull ? "var(--bull)" : stock.changePct < 0 ? "var(--bear)" : "var(--faint)"}
                  opacity={stock.freshness === "stale" ? 0.35 : 0.9}
                  className="map-dot"
                  tabIndex={0}
                  role="button"
                  aria-label={`${stock.instrument.symbol}, ${pct(stock.changePct)} from previous close, strength ${stock.strength === null ? "unavailable" : signed(stock.strength)}. Open details.`}
                  onMouseEnter={() => setHover(stock)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setFocus(stock)}
                  onBlur={() => setFocus(null)}
                  onClick={() => onSelect(stock)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(stock); } }}
                />
                {stock.anomaly ? <path d={`M${cx} ${cy - 10} l4 7 h-8 z`} fill="var(--amber)" aria-hidden /> : null}
              </g>
            );
          });
        })}
        {hovered ? (
          <g pointerEvents="none" transform={`translate(${Math.min(W - 190, Math.max(10, x(hovered.changePct) - 85))}, ${Math.max(30, centerY - 112)})`}>
            <rect width="178" height="72" rx="6" fill="var(--panel)" stroke="var(--border)" />
            <text x="10" y="17" fill="var(--text)" fontSize="10" fontFamily="var(--mono)">{hovered.instrument.symbol} · {hovered.instrument.sector}</text>
            <text x="10" y="33" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">{inr(hovered.last)} · {pct(hovered.changePct)}</text>
            <text x="10" y="48" fill="var(--muted)" fontSize="9" fontFamily="var(--mono)">Strength {hovered.strength === null ? "unavailable" : signed(hovered.strength)} · {hovered.freshness}</text>
            <text x="10" y="63" fill="var(--faint)" fontSize="8">{hovered.anomaly ? hovered.anomaly : hovered.candidate ? "Candidate · click to open" : "Click to open details"}</text>
          </g>
        ) : null}
      </svg>
      <div className="map-counts">
        <div className="map-count"><span>Advancing</span><b className="bull">{stocks.filter((s) => s.last > s.prevClose).length}</b></div>
        <div className="map-count"><span>Declining</span><b className="bear">{stocks.filter((s) => s.last < s.prevClose).length}</b></div>
        <div className="map-count"><span>Unchanged</span><b>{stocks.filter((s) => s.last === s.prevClose).length}</b></div>
        <div className="map-count"><span>Anomalies</span><b className="amber">{stocks.filter((s) => s.anomaly).length}</b></div>
        <div className="map-count"><span>Covered</span><b>{stocks.length}</b></div>
      </div>
    </div>
  );
}
