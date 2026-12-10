"use client";

const candles = [
  [8, 14, 1], [15, 20, 1], [21, 18, 0], [26, 30, 1], [29, 25, 0], [34, 38, 1], [37, 33, 0],
  [42, 46, 1], [44, 41, 0], [48, 54, 1], [52, 48, 0], [56, 61, 1], [59, 57, 0], [63, 70, 1],
  [67, 64, 0], [72, 78, 1], [75, 71, 0], [79, 86, 1], [83, 80, 0], [88, 94, 1], [92, 90, 0],
  [97, 102, 1], [100, 97, 0], [105, 111, 1], [109, 106, 0], [114, 120, 1], [118, 115, 0],
] as const;

export function HeroPreview() {
  return (
    <div className="preview-window" aria-hidden>
      <div className="preview-top">
        <div className="preview-dots"><span /><span /><span /></div>
        <span className="preview-asof">NSE F&amp;O · 14:25 IST · SNAPSHOT 1847</span>
        <span className="mode-badge mode-demo" style={{ fontSize: 8, padding: "2px 5px" }}><span className="mode-dot" />DEMO</span>
      </div>
      <div className="preview-body">
        <div className="preview-card">
          <div className="preview-card-title" style={{ color: "var(--bull-bright)" }}>Bullish strength</div>
          {[
            ["TATATECH", "1.95", "+2.95%"],
            ["LT", "1.95", "+3.14%"],
            ["HAL", "1.88", "+3.07%"],
          ].map(([s, v, c]) => (
            <div className="preview-stock" key={s}>
              <span className="sym">{s}</span>
              <span className="bull mono">{v}</span>
              <span className="bull mono" style={{ fontSize: 9 }}>{c}</span>
            </div>
          ))}
        </div>
        <div className="preview-card">
          <div className="preview-card-title" style={{ color: "var(--bear-bright)" }}>Bearish strength</div>
          {[
            ["BPCL", "-2.29", "-2.76%"],
            ["BHARTIARTL", "-2.11", "-2.76%"],
            ["DRREDDY", "-1.84", "-2.79%"],
          ].map(([s, v, c]) => (
            <div className="preview-stock" key={s}>
              <span className="sym">{s}</span>
              <span className="bear mono">{v}</span>
              <span className="bear mono" style={{ fontSize: 9 }}>{c}</span>
            </div>
          ))}
        </div>
        <div className="preview-chart">
          <svg viewBox="0 0 420 150" preserveAspectRatio="none">
            <defs>
              <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#16A085" stopOpacity=".22" />
                <stop offset="100%" stopColor="#16A085" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect x="0" y="96" width="420" height="42" fill="url(#chartFill)" />
            <rect x="286" y="72" width="126" height="24" fill="#16A085" fillOpacity=".13" stroke="#16A085" strokeOpacity=".35" strokeWidth=".8" rx="1" />
            <line x1="286" y1="72" x2="412" y2="72" stroke="#3DDBB8" strokeOpacity=".55" strokeWidth=".7" strokeDasharray="3 3" />
            {candles.map(([x, y, up], i) => {
              const open = up ? y + 9 : y;
              const close = up ? y : y + 9;
              const high = y - 5;
              const low = y + 15;
              return (
                <g key={i}>
                  <line x1={x * 3.5 + 6} y1={high} x2={x * 3.5 + 6} y2={low} stroke={up ? "#16A085" : "#E05A67"} strokeWidth="1" opacity=".8" />
                  <rect x={x * 3.5 + 2.5} y={Math.min(open, close)} width="7" height={Math.max(3, Math.abs(close - open))} fill={up ? "#16A085" : "#E05A67"} rx=".8" />
                </g>
              );
            })}
            <path d="M10 128 C60 120, 90 118, 130 110 S200 100, 240 84 S330 58, 412 46" fill="none" stroke="#D5A240" strokeWidth="1" strokeOpacity=".7" strokeDasharray="1 3" />
            <line x1="286" y1="108" x2="412" y2="108" stroke="#E05A67" strokeWidth=".7" strokeDasharray="3 3" opacity=".7" />
          </svg>
        </div>
      </div>
      <div className="preview-footer">
        <span>Breadth 108 up · 104 down · 218 covered</span>
        <span>Feed healthy · demo adapter</span>
      </div>
    </div>
  );
}
