"use client";

import type { Bar } from "@/lib/types";

export function Sparkline({ bars, positive }: { bars: Bar[]; positive: boolean }) {
  const sample = bars.slice(-28);
  if (!sample.length) return null;
  const values = sample.map((b) => b.close);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 52},${18 - ((v - min) / span) * 16}`).join(" ");
  const color = positive ? "var(--bull-bright)" : "var(--bear-bright)";
  return (
    <svg className="sparkline" viewBox="0 0 52 18" aria-hidden preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="52" cy={18 - ((values[values.length - 1] - min) / span) * 16} r="1.7" fill={color} />
    </svg>
  );
}
