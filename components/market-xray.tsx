"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { StockSnapshot } from "@/lib/types";
import { pct, signed } from "@/lib/format";
import { BUILDUP_LABEL, buildupState, sampleBars, splitXray } from "@/lib/xray";

const HEIGHT = 620;
const PAD = { left: 54, right: 18, top: 58, bottom: 30 };

interface Lane {
  stock: StockSnapshot;
  y: number;
  bull: boolean;
}

interface Props {
  stocks: StockSnapshot[];
  onSelect: (stock: StockSnapshot) => void;
  selectedId?: string | null;
  trails?: Record<string, number[]> | null;
  startLabel?: string;
  endLabel?: string;
}

export function MarketXray({ stocks, onSelect, selectedId, trails, startLabel = "09:15", endLabel = "15:30" }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  const [hovered, setHovered] = useState<StockSnapshot | null>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next) setWidth(next);
    });
    observer.observe(node);
    setWidth(node.clientWidth);
    return () => observer.disconnect();
  }, []);

  const height = width < 640 ? 520 : HEIGHT;
  const { bulls, bears } = useMemo(() => splitXray(stocks), [stocks]);
  const total = bulls.length + bears.length;
  const gap = bulls.length && bears.length ? 9 : 0;
  const plotH = height - PAD.top - PAD.bottom - gap;
  const plotW = Math.max(120, width - PAD.left - PAD.right);
  const laneH = total ? plotH / total : 0;

  const lanes = useMemo<Lane[]>(() => {
    const out: Lane[] = [];
    let cursor = PAD.top;
    bulls.forEach((stock, index) => out.push({ stock, y: cursor + (index + 0.5) * laneH, bull: true }));
    cursor += bulls.length * laneH + gap;
    bears.forEach((stock, index) => out.push({ stock, y: cursor + (index + 0.5) * laneH, bull: false }));
    return out;
  }, [bulls, bears, laneH, gap]);

  const seriesFor = (stock: StockSnapshot): number[] => {
    const trail = trails?.[stock.instrument.id];
    if (trail && trail.length >= 2) return trail;
    const bars = sampleBars(stock.bars1m, 64);
    const base = stock.prevClose > 0 ? stock.prevClose : bars[0]?.open ?? 0;
    if (!(base > 0)) return [];
    return bars.map((bar) => ((bar.close - base) / base) * 100);
  };

  const pathFor = (stock: StockSnapshot, laneY: number): string => {
    const series = seriesFor(stock);
    if (series.length < 2) return "";
    const amplitude = Math.max(14, Math.min(26, laneH * 8));
    const maxAbs = Math.max(0.05, ...series.map((value) => Math.abs(value)));
    const bias = Math.max(-1, Math.min(1, stock.changePct / 6));
    const points = series.map((raw, index) => {
      const x = PAD.left + (index / (series.length - 1)) * plotW;
      const shape = maxAbs > 0 ? raw / maxAbs : 0;
      const y = laneY - (shape * 0.7 + bias * 0.3) * amplitude;
      return `${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    return `M ${points.join(" L ")}`;
  };

  const pathCache = useMemo(() => {
    const cache = new Map<string, string>();
    for (const lane of lanes) cache.set(lane.stock.instrument.id, pathFor(lane.stock, lane.y));
    return cache;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lanes, trails, plotW, laneH]);

  const focus = hovered ?? stocks.find((stock) => stock.instrument.id === selectedId) ?? null;
  const spineX = PAD.left + plotW * 0.72;

  if (!total) {
    return <div className="board-empty" style={{ minHeight: 360, display: "grid", placeItems: "center" }}>No instrument with a completed session path matches this filter. Excluded or stale names are not drawn.</div>;
  }

  return (
    <div className="xray-stage" ref={wrapRef}>
      <svg
        className="xray-svg"
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label={`Market X-Ray: ${bulls.length} bullish and ${bears.length} bearish session trails. Use the participation wall for keyboard access.`}
        onPointerLeave={() => setHovered(null)}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top });
        }}
      >
        <defs>
          <linearGradient id="xray-spine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--bull)" stopOpacity=".55" />
            <stop offset="48%" stopColor="var(--bull)" stopOpacity=".08" />
            <stop offset="52%" stopColor="var(--bear)" stopOpacity=".08" />
            <stop offset="100%" stopColor="var(--bear)" stopOpacity=".55" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio) => (
          <line key={`h-${ratio}`} x1={PAD.left} y1={PAD.top + plotH * ratio} x2={PAD.left + plotW} y2={PAD.top + plotH * ratio} stroke="var(--accent)" strokeOpacity=".12" strokeDasharray="1 6" />
        ))}

        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const x = PAD.left + plotW * ratio;
          return (
            <g key={ratio}>
              <line x1={x} y1={PAD.top} x2={x} y2={height - PAD.bottom} stroke="var(--border-soft)" strokeDasharray="2 5" />
              <text x={x} y={height - 10} textAnchor={ratio === 0 ? "start" : ratio === 1 ? "end" : "middle"} className="xray-tick">
                {ratio === 0 ? startLabel : ratio === 1 ? endLabel : ""}
              </text>
            </g>
          );
        })}

        <rect x={spineX - 9} y={PAD.top} width={18} height={height - PAD.top - PAD.bottom} fill="url(#xray-spine)" opacity=".5" />
        <line x1={spineX} y1={PAD.top} x2={spineX} y2={height - PAD.bottom} stroke="var(--border)" strokeWidth="1" />

        {lanes.map((lane) => {
          const score = lane.stock.liquidity?.score ?? 20;
          const active = focus?.instrument.id === lane.stock.instrument.id;
          const color = lane.bull ? "var(--bull)" : "var(--bear)";
          return (
            <g key={lane.stock.instrument.id}>
              <path
                d={pathCache.get(lane.stock.instrument.id) ?? ""}
                fill="none"
                stroke={color}
                strokeWidth={active ? 3 : 2.2}
                strokeOpacity={active ? 0.22 : 0.05 + Math.min(0.12, score / 900)}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <path
                d={pathCache.get(lane.stock.instrument.id) ?? ""}
                fill="none"
                stroke={color}
                strokeWidth={active ? 1.8 : 0.9}
                strokeOpacity={active ? 0.95 : 0.24 + Math.min(0.5, score / 160)}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {active ? <circle cx={PAD.left + plotW} cy={lane.y} r="3" fill={color} /> : null}
            </g>
          );
        })}

        <text x={PAD.left} y={PAD.top - 30} className="xray-group bull">▲ BULLISH {bulls.length}</text>
        <text x={PAD.left} y={PAD.top - 14} className="xray-group bear">▼ BEARISH {bears.length}</text>

        {focus ? (
          <>
            <rect x={PAD.left} y={focus.instrument.id === focus.instrument.id ? (lanes.find((lane) => lane.stock.instrument.id === focus.instrument.id)?.y ?? PAD.top) - Math.max(3, laneH / 2) : PAD.top} width={plotW} height={Math.max(2, laneH)} fill="var(--panel-3)" opacity=".55" />
            <path
              d={pathCache.get(focus.instrument.id) ?? ""}
              fill="none"
              stroke={focus.changePct >= 0 ? "var(--bull-bright)" : "var(--bear-bright)"}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </>
        ) : null}

        {lanes.map((lane) => (
          <rect
            key={`hit-${lane.stock.instrument.id}`}
            x={PAD.left}
            y={lane.y - Math.max(1, laneH / 2)}
            width={plotW}
            height={Math.max(2, laneH)}
            fill="transparent"
            style={{ cursor: "pointer" }}
            onPointerEnter={() => setHovered(lane.stock)}
            onClick={() => onSelect(lane.stock)}
            aria-hidden
          />
        ))}
      </svg>

      {hovered ? (
        <div className="xray-hover" role="status" style={{ left: Math.min(Math.max(8, pointer.x + 14), Math.max(8, width - 220)), top: Math.min(Math.max(8, pointer.y + 14), Math.max(8, height - 150)) }}>
          <div className="xray-hover-head"><b>{hovered.instrument.symbol}</b><span className={hovered.changePct >= 0 ? "bull" : "bear"}>{pct(hovered.changePct)}</span></div>
          <div className="xray-hover-row"><span>{hovered.instrument.sector}</span><span className="faint">strength {signed(hovered.strength, 2)}</span></div>
          <div className="xray-hover-row"><span>{BUILDUP_LABEL[buildupState(hovered.strength, hovered.oi?.changePct ?? null)]}</span><span className="faint">OI {hovered.oi?.changePct == null ? "—" : pct(hovered.oi.changePct, 1)}</span></div>
          <div className="xray-hover-row"><span>Liquidity</span><b>{hovered.liquidity?.score ?? "—"}<span className="faint">/100</span></b></div>
          <span className="xray-hover-hint">Click the trail to open the chart</span>
        </div>
      ) : null}
    </div>
  );
}
