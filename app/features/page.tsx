import Link from "next/link";
import {
  Activity, ArrowRight, BarChart3, BellOff, BookOpen, ChartCandlestick, Compass, Database,
  Gauge, LineChart, LockKeyhole, Radar, Search, ShieldCheck, Smartphone, Target, Users, Wallet,
} from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { CheckBullet, ModeBadge, Panel } from "@/components/ui";

const CAPS = [
  { icon: <Gauge size={18} />, title: "Ranked strength", body: "Separate bullish and bearish boards ordered by absolute normalised strength, with rank movement, New entries, stable ties and a zero-vs-unavailable distinction." },
  { icon: <Activity size={18} />, title: "Liquidity board", body: "A 0–100 participation score from futures OI change, 15-minute momentum, directional strength and traded value. Choppy names score zero; the board ranks both sides together." },
  { icon: <Radar size={18} />, title: "Market X-Ray", body: "All 218 underlyings as normalised session trails above and below a bull/bear spine, with a hover readout and a participation wall ranked by liquidity." },
  { icon: <ChartCandlestick size={18} />, title: "Chart evidence", body: "Five-minute defaults with one- and fifteen-minute viewing. Zones, VWAP, invalidation, supporting levels and frozen R:R snapshots." },
  { icon: <BarChart3 size={18} />, title: "Dot market map", body: "One dot per covered stock on a previous-close return axis. Stacked overlaps, candidate outlines, anomaly markers and keyboard selection." },
  { icon: <Compass size={18} />, title: "Sector participation", body: "Equal-weight return, average signed strength, advancing/declining participation and fresh coverage for every sector." },
  { icon: <Wallet size={18} />, title: "Trading journal", body: "Cash and futures trades, long or short, open or closed. Monthly realised calendar, filters, totals and setup breakdown." },
  { icon: <BookOpen size={18} />, title: "Learning workspace", body: "Original short-form lessons with saved progress and completion. Missing media becomes a readable fallback, never a broken player." },
  { icon: <Users size={18} />, title: "Community", body: "Text posts with optional instrument reference, replies, likes, reports, editing and moderator hiding with a recorded reason." },
  { icon: <Database size={18} />, title: "Provider boundary", body: "Replaceable adapter interface with capabilities, health and an explicit disconnected state. No silent fallback between sources." },
  { icon: <ShieldCheck size={18} />, title: "Account controls", body: "Theme, profile, sessions, provider status, local data export and reset. Private journal keys per demo member." },
];

export default function FeaturesPage() {
  return (
    <MarketingShell>
      <section className="section" style={{ paddingBottom: 40 }}>
        <div className="container">
          <div className="eyebrow">Product detail</div>
          <h1 style={{ fontSize: "clamp(38px, 5vw, 58px)", letterSpacing: "-.045em", maxWidth: 800 }}>The whole workflow, not a wall of indicators.</h1>
          <p className="hero-lede" style={{ maxWidth: 660 }}>Market Flow is organised around four questions: what is the market doing, which stocks show one-sided strength, what evidence exists on the chart, and what did you decide?</p>
          <div className="hero-actions">
            <Link href="/login?demo=1" className="btn btn-primary btn-lg">Open the demo <ArrowRight size={16} /></Link>
            <Link href="/pricing" className="btn btn-outline btn-lg">Plans &amp; access</Link>
          </div>
          <div className="hero-note"><ModeBadge mode="LIVE" /><span>Every feature below is usable with the live public adapter or the deterministic DEMO snapshot.</span></div>
        </div>
      </section>
      <section style={{ paddingBottom: 80 }}>
        <div className="container"><div className="feature-grid">
          {CAPS.map((cap) => <article className="feature-card" key={cap.title}><div className="feature-icon">{cap.icon}</div><h3>{cap.title}</h3><p>{cap.body}</p></article>)}
        </div></div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><div className="eyebrow">Terminal &amp; chart</div><h2>Built for repeated reading, not first impressions.</h2><p>Rows keep their place while a focused row is paused. A drawer closes on Escape and returns focus. Board, sector filter and instrument survive refresh through URL state.</p></div>
          <div className="grid-2">
            <Panel title="Ranked boards" subtitle="Up to 20 each side, with global rank preserved under filters">
              <ul className="check-list" style={{ marginTop: 0 }}>
                <CheckBullet>Search opens any covered instrument, even outside the top twenty.</CheckBullet>
                <CheckBullet>Bearish rows sort by descending magnitude with stable deterministic ties.</CheckBullet>
                <CheckBullet>New or recovered entries show “New” instead of a misleading jump.</CheckBullet>
                <CheckBullet>Stale instruments cannot appear as fresh candidates.</CheckBullet>
                <CheckBullet>Reconnect requires a full snapshot before deltas are applied.</CheckBullet>
              </ul>
            </Panel>
            <Panel title="Chart drawer" subtitle="Same detail view from Home, boards, market map and search">
              <ul className="check-list" style={{ marginTop: 0 }}>
                <CheckBullet>Instrument type and name on every chart, defaulting to cash equity.</CheckBullet>
                <CheckBullet>Order-block zone, invalidation, ahead/behind levels and bar-based VWAP.</CheckBullet>
                <CheckBullet>Timeframe changes the view, not the configured five-minute detector.</CheckBullet>
                <CheckBullet>Earlier setups retain their original session position and lifecycle.</CheckBullet>
                <CheckBullet>Accessible chart summary plus a numeric level table.</CheckBullet>
              </ul>
            </Panel>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container split">
          <div>
            <div className="eyebrow">Responsive by design</div><h2>Desktop context, mobile focus.</h2>
            <p>At 1280 px the boards sit side by side with a 680 px chart drawer. At tablet widths they stack and the drawer becomes a modal. On mobile, one board is active and stock detail opens as a full-screen sheet with a chart height of at least 280 px.</p>
            <ul className="check-list">
              <CheckBullet>44 px touch targets and text labels alongside directional colour.</CheckBullet>
              <CheckBullet>Keyboard focus is trapped in the drawer and restored to the originating row.</CheckBullet>
              <CheckBullet>Reduced-motion support and no hover-only actions.</CheckBullet>
              <CheckBullet>Light, dark and system themes across marketing and terminal.</CheckBullet>
            </ul>
          </div>
          <div className="grid-2">
            <div className="stat"><span className="stat-label">Desktop</span><span className="stat-value" style={{ fontSize: 18 }}>1280 px+</span><span className="stat-hint">Sidebar, dual boards, 680 px drawer</span></div>
            <div className="stat"><span className="stat-label">Tablet</span><span className="stat-value" style={{ fontSize: 18 }}>768–1279</span><span className="stat-hint">Stacked boards, modal chart</span></div>
            <div className="stat"><span className="stat-label">Mobile</span><span className="stat-value" style={{ fontSize: 18 }}>360–767</span><span className="stat-hint">Bottom nav, full-screen sheet</span></div>
            <div className="stat"><span className="stat-label">Chart height</span><span className="stat-value" style={{ fontSize: 18 }}>≥ 280 px</span><span className="stat-hint">Maintained on small screens</span></div>
          </div>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><div className="eyebrow">Explicit boundaries</div><h2>What is intentionally not here.</h2><p>Version one supports decisions and records them. It does not promise an outcome or pretend to be a connected broker terminal.</p></div>
          <div className="grid-3">
            {[
              { icon: <Target size={17} />, title: "No execution", body: "No orders, no automated trading and no broker order routing." },
              { icon: <BellOff size={17} />, title: "No recommendations", body: "Scores and zones are analytical descriptions. There is no personalised advice." },
              { icon: <LockKeyhole size={17} />, title: "No licensed feed claim", body: "LIVE uses unofficial public Yahoo and NSE endpoints; DEMO is explicit. Provider licensing remains a production dependency." },
              { icon: <Search size={17} />, title: "No invented OI", body: "Futures OI comes from NSE's public OI-spurts endpoint; missing rows stay unavailable. Option OI and cash-volume inference are not used." },
              { icon: <LineChart size={17} />, title: "No invented targets", body: "Missing levels produce unavailable R:R, never a synthetic target." },
              { icon: <Smartphone size={17} />, title: "No native app", body: "The responsive browser app is the version one surface." },
            ].map((item) => <div className="feature-card" key={item.title}><div className="feature-icon" style={{ background: "var(--panel-3)", color: "var(--muted)", borderColor: "var(--border)" }}>{item.icon}</div><h3>{item.title}</h3><p>{item.body}</p></div>)}
          </div>
        </div>
      </section>
      <section className="container" style={{ paddingBottom: 20 }}>
        <div className="cta-band"><div><h2>Test the workflow with live or demo data.</h2><p>No sign-up, broker credentials or payment details. LIVE and DEMO are both available immediately.</p></div><div className="cta-band-actions"><Link href="/login?demo=1" className="btn btn-primary btn-lg">Enter the terminal <ArrowRight size={16} /></Link></div></div>
      </section>
    </MarketingShell>
  );
}
