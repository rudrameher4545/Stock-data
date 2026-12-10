"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import type { Bar, Setup } from "@/lib/types";
import { aggregateBars } from "@/lib/orderblocks";
import { istTimeLabel, round } from "@/lib/calculations";
import { inr, num } from "@/lib/format";

type Interval = 1 | 5 | 15;

interface Props {
  bars1m: Bar[];
  setup: Setup | null;
  tickSize: number;
  symbol: string;
  chartHeight?: number;
  dataMode?: string;
}

interface Hover {
  index: number;
  x: number;
  y: number;
}

const DEFAULTS: Record<Interval, number> = { 1: 120, 5: 64, 15: 26 };

export function StockChart({ bars1m, setup, tickSize, symbol, chartHeight, dataMode = "DEMO" }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [interval, setInterval] = useState<Interval>(5);
  const [zoom, setZoom] = useState(DEFAULTS[5]);
  const [pan, setPan] = useState(0);
  const [hover, setHover] = useState<Hover | null>(null);
  const drag = useRef<{ x: number; pan: number; moved: boolean } | null>(null);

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

  const allBars = useMemo(() => (interval === 1 ? bars1m : aggregateBars(bars1m, interval)), [bars1m, interval]);
  const end = Math.max(1, allBars.length - pan);
  const start = Math.max(0, end - zoom);
  const visible = allBars.slice(start, end);
  const height = chartHeight ?? Math.max(300, Math.min(430, Math.round(width * 0.54)));

  useEffect(() => {
    setZoom(Math.min(DEFAULTS[interval], allBars.length || DEFAULTS[interval]));
    setPan(0);
    setHover(null);
    // Reset only when the view interval changes; live refreshes must preserve zoom and pan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interval]);

  const margin = { left: 8, right: 62, top: 16, bottom: 46 };
  const plotW = Math.max(80, width - margin.left - margin.right);
  const plotH = height - margin.top - margin.bottom;
  const volumeH = Math.min(42, plotH * 0.18);
  const priceH = plotH - volumeH - 10;

  const vwapSeries = useMemo(() => {
    let pv = 0;
    let vol = 0;
    return allBars.map((bar) => {
      if (bar.volume > 0) { pv += ((bar.high + bar.low + bar.close) / 3) * bar.volume; vol += bar.volume; }
      return vol > 0 ? pv / vol : null;
    });
  }, [allBars]);

  if (!visible.length) {
    return <div className="chart-empty">No completed bars are available for this interval. The chart will show a warm-up state until bars arrive.</div>;
  }

  const levels = setup ? [...setup.levelsAhead, ...setup.levelsBehind] : [];
  const priceCandidates = visible.flatMap((b) => [b.high, b.low]);
  if (setup) priceCandidates.push(setup.zoneLow, setup.zoneHigh, setup.invalidation);
  for (const level of levels) priceCandidates.push(level.price);
  const vwapValues = vwapSeries.slice(start, end).filter((v): v is number => v !== null);
  priceCandidates.push(...vwapValues);
  let min = Math.min(...priceCandidates);
  let max = Math.max(...priceCandidates);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) { min = min || 0; max = max || min + 1; }
  const pad = (max - min) * 0.07;
  min -= pad; max += pad;
  const y = (price: number) => margin.top + priceH - ((price - min) / (max - min)) * priceH;
  const slot = plotW / visible.length;
  const bodyW = Math.max(1.1, Math.min(8, slot * 0.62));
  const maxVolume = Math.max(...visible.map((b) => b.volume), 1);
  const xFor = (index: number) => margin.left + slot * (index + 0.5);
  const indexForTime = (time: number) => visible.findIndex((b) => b.time === time);

  const last = visible[visible.length - 1].close;
  const vwapNow = [...vwapSeries.slice(start, end)].reverse().find((v) => v !== null) ?? null;

  const zoneStart = setup ? indexForTime(setup.originAt) : -1;
  const zoneX = setup ? margin.left + (zoneStart >= 0 ? Math.max(0, zoneStart) * slot : 0) : 0;
  const zoneEndX = margin.left + plotW;

  const timeTicks = useMemo(() => {
    if (visible.length <= 8) return visible.map((_, i) => i);
    const step = Math.ceil(visible.length / 6);
    return visible.map((_, i) => i).filter((i) => i % step === 0);
  }, [visible]);

  const yTicks = Array.from({ length: 5 }, (_, i) => min + ((max - min) * i) / 4);

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    const py = ((event.clientY - rect.top) / rect.height) * height;
    if (drag.current) {
      const deltaBars = Math.round((event.clientX - drag.current.x) / Math.max(slot, 1));
      if (Math.abs(event.clientX - drag.current.x) > 2) drag.current.moved = true;
      const maxPan = Math.max(0, allBars.length - Math.min(10, zoom));
      setPan(Math.max(0, Math.min(maxPan, drag.current.pan + deltaBars)));
      setHover(null);
      return;
    }
    if (px < margin.left || px > margin.left + plotW) { setHover(null); return; }
    const index = Math.max(0, Math.min(visible.length - 1, Math.floor((px - margin.left) / slot)));
    setHover({ index, x: xFor(index), y: py });
  };

  const onWheel = (event: React.WheelEvent<SVGSVGElement>) => {
    event.preventDefault();
    const direction = event.deltaY > 0 ? 1 : -1;
    setZoom((z) => Math.max(20, Math.min(allBars.length, z + direction * 6)));
    setPan(0);
  };

  const hoverBar = hover ? visible[hover.index] : null;
  const hoverVwap = hover ? vwapSeries[start + hover.index] : null;
  const summary = setup
    ? `${symbol} ${interval}-minute candles. ${setup.side} zone ${inr(setup.zoneLow)} to ${inr(setup.zoneHigh)}, invalidation ${inr(setup.invalidation)}, status ${setup.status}, ${setup.interaction}. ${setup.levelsAhead.length} levels ahead and ${setup.levelsBehind.length} behind. Session VWAP ${vwapNow ? inr(vwapNow) : "unavailable"}.`
    : `${symbol} ${interval}-minute candles. No active order-block setup. Session VWAP ${vwapNow ? inr(vwapNow) : "unavailable"}.`;

  return (
    <div className="chart-card">
      <div className="chart-toolbar">
        <div className="chart-toolbar-left">
          <div className="segmented" role="group" aria-label="Chart timeframe">
            {([1, 5, 15] as Interval[]).map((value) => (
              <button key={value} onClick={() => setInterval(value)} className={interval === value ? "active" : ""} aria-pressed={interval === value}>{value}m</button>
            ))}
          </div>
          <span className="chart-toolbar-label">view · detector 5m</span>
        </div>
        <div className="chart-toolbar-right">
          <span className="chart-toolbar-label">{visible.length} bars</span>
          <button className="icon-btn" onClick={() => setZoom((z) => Math.min(allBars.length, z + 8))} aria-label="Zoom in"><Plus size={14} /></button>
          <button className="icon-btn" onClick={() => setZoom((z) => Math.max(20, z - 8))} aria-label="Zoom out"><Minus size={14} /></button>
          <button className="icon-btn" onClick={() => { setZoom(Math.min(DEFAULTS[interval], allBars.length)); setPan(0); setHover(null); }} aria-label="Reset chart"><RotateCcw size={14} /></button>
        </div>
      </div>
      <div className="chart-wrap" ref={wrapRef}>
        <svg
          className="chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          role="img"
          aria-label={summary}
          onPointerMove={onPointerMove}
          onPointerLeave={() => { setHover(null); drag.current = null; }}
          onPointerDown={(e) => { drag.current = { x: e.clientX, pan, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerUp={() => { drag.current = null; }}
          onWheel={onWheel}
        >
          <rect x={0} y={0} width={width} height={height} fill="var(--panel)" />
          {yTicks.map((price, i) => (
            <g key={i}>
              <line x1={margin.left} y1={y(price)} x2={margin.left + plotW} y2={y(price)} stroke="var(--border-soft)" strokeWidth="1" />
              <text x={width - 6} y={y(price) + 3} textAnchor="end" className="map-axis-label">{price.toFixed(1)}</text>
            </g>
          ))}
          {timeTicks.map((i) => (
            <text key={i} x={xFor(i)} y={height - 8} textAnchor="middle" className="map-axis-label">{istTimeLabel(visible[i].time)}</text>
          ))}

          {setup ? (
            <>
              <rect
                x={zoneX}
                y={y(setup.zoneHigh)}
                width={Math.max(4, zoneEndX - zoneX)}
                height={Math.max(2, y(setup.zoneLow) - y(setup.zoneHigh))}
                fill={setup.side === "bullish" ? "var(--bull)" : "var(--bear)"}
                fillOpacity="0.12"
                stroke={setup.side === "bullish" ? "var(--bull)" : "var(--bear)"}
                strokeOpacity="0.5"
                strokeWidth="0.8"
              />
              <line x1={zoneX} y1={y(setup.invalidation)} x2={zoneEndX} y2={y(setup.invalidation)} stroke="var(--bear)" strokeWidth="0.9" strokeDasharray="4 3" strokeOpacity=".8" />
              <text x={zoneX + 4} y={y(setup.zoneHigh) - 4} className="map-axis-label" stroke="var(--panel)" strokeWidth="2.5" paintOrder="stroke" fill={setup.side === "bullish" ? "var(--bull-bright)" : "var(--bear-bright)"}>
                {setup.side === "bullish" ? "BULL" : "BEAR"} ZONE {setup.zoneLow.toFixed(1)}–{setup.zoneHigh.toFixed(1)}
              </text>
              <text x={zoneX + 4} y={y(setup.invalidation) + 10} className="map-axis-label" stroke="var(--panel)" strokeWidth="2.5" paintOrder="stroke" fill="var(--bear)">INVALIDATION {setup.invalidation.toFixed(1)}</text>
              {levels.map((level, index) => (
                <g key={level.id}>
                  <line x1={margin.left} y1={y(level.price)} x2={margin.left + plotW} y2={y(level.price)} stroke={level.kind === "ahead" ? "var(--accent)" : "var(--faint)"} strokeWidth="0.7" strokeDasharray={level.crossed ? "1 3" : "5 4"} strokeOpacity={level.crossed ? 0.35 : 0.55} />
                  <text x={margin.left + plotW - 3} y={y(level.price) - 3} textAnchor="end" className="map-axis-label" opacity={level.crossed ? 0.5 : 0.9}>
                    {level.crossed ? "× " : ""}{level.price.toFixed(1)}
                  </text>
                </g>
              ))}
            </>
          ) : null}

          {vwapNow !== null ? (
            <path
              d={vwapSeries.slice(start, end).map((value, i) => (value === null ? "" : `${i === 0 ? "M" : "L"}${xFor(i).toFixed(1)},${y(value).toFixed(1)}`)).filter(Boolean).join(" ")}
              fill="none"
              stroke="var(--amber)"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              opacity=".85"
            />
          ) : null}

          {visible.map((bar, i) => {
            const up = bar.close >= bar.open;
            const color = up ? "var(--bull)" : "var(--bear)";
            const bodyTop = y(Math.max(bar.open, bar.close));
            const bodyHeight = Math.max(1, Math.abs(y(bar.open) - y(bar.close)));
            return (
              <g key={bar.time}>
                <line x1={xFor(i)} y1={y(bar.high)} x2={xFor(i)} y2={y(bar.low)} stroke={color} strokeWidth="1" opacity=".85" />
                <rect x={xFor(i) - bodyW / 2} y={bodyTop} width={bodyW} height={bodyHeight} fill={color} opacity=".92" />
                <rect
                  x={xFor(i) - bodyW / 2}
                  y={margin.top + priceH + 10 + volumeH - (bar.volume / maxVolume) * volumeH}
                  width={bodyW}
                  height={Math.max(1, (bar.volume / maxVolume) * volumeH)}
                  fill={color}
                  opacity=".28"
                />
              </g>
            );
          })}

          <line x1={margin.left} y1={y(last)} x2={margin.left + plotW} y2={y(last)} stroke={last >= visible[0].open ? "var(--bull)" : "var(--bear)"} strokeWidth=".8" strokeDasharray="2 3" opacity=".7" />
          <rect x={width - margin.right + 2} y={y(last) - 8} width={margin.right - 4} height={16} rx={3} fill={last >= visible[0].open ? "var(--bull)" : "var(--bear)"} />
          <text x={width - 6} y={y(last) + 3} textAnchor="end" className="map-axis-label" fill="#fff" style={{ fontSize: 8.5 }}>{last.toFixed(2)}</text>

          {hover && hoverBar ? (
            <g pointerEvents="none">
              <line x1={hover.x} y1={margin.top} x2={hover.x} y2={margin.top + priceH} stroke="var(--muted)" strokeWidth=".7" strokeDasharray="2 2" opacity=".6" />
              <line x1={margin.left} y1={hover.y} x2={margin.left + plotW} y2={hover.y} stroke="var(--muted)" strokeWidth=".7" strokeDasharray="2 2" opacity=".4" />
              <circle cx={hover.x} cy={y(hoverBar.close)} r="2.4" fill="var(--text)" />
            </g>
          ) : null}
        </svg>
        {hover && hoverBar ? (
          <div className="chart-tooltip">
            <div>{istTimeLabel(hoverBar.time)} · {interval}m</div>
            <div>O {num(hoverBar.open)} H {num(hoverBar.high)}</div>
            <div>L {num(hoverBar.low)} C <span className={hoverBar.close >= hoverBar.open ? "up" : "down"}>{num(hoverBar.close)}</span></div>
            <div>VWAP {hoverVwap ? num(hoverVwap) : "—"}</div>
          </div>
        ) : null}
      </div>
      <div className="chart-legend">
        <span className="chart-legend-item"><span className="chart-swatch" style={{ background: "var(--bull)" }} /> Bullish candle</span>
        <span className="chart-legend-item"><span className="chart-swatch" style={{ background: "var(--bear)" }} /> Bearish candle</span>
        <span className="chart-legend-item"><span className="chart-swatch" style={{ background: "var(--amber)" }} /> Bar VWAP {vwapNow ? inr(vwapNow) : "unavailable"}</span>
        {setup ? <span className="chart-legend-item"><span className="chart-swatch" style={{ background: setup.side === "bullish" ? "var(--bull)" : "var(--bear)", opacity: .5 }} /> {setup.status} zone</span> : null}
      </div>
      <div className="chart-note">
        <span>Detector runs on completed 5-minute bars only. Changing the view interval does not change the detected setup.</span>
        <span>{symbol} · CASH · {dataMode}</span>
      </div>
    </div>
  );
}
