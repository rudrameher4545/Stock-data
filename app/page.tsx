import Link from "next/link";
import {
  ArrowRight, BarChart3, BookOpen, CalendarRange, CheckCircle2, Compass, Crosshair,
  Eye, Gauge, Layers, LineChart, ListFilter, Lock, RefreshCw, ShieldCheck, Sparkles, Target, Waves,
} from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { HeroPreview } from "@/components/hero-preview";
import { Accordion, CheckBullet, ModeBadge } from "@/components/ui";

const features = [
  { icon: <Gauge size={18} />, title: "Directed strength, not noise", body: "Normalise movement from the opening price against each stock's typical daily range. Score the strength of directional movement, not just the day's percentage change.", meta: "Versioned formula · neutral is valid" },
  { icon: <Layers size={18} />, title: "Order-block evidence", body: "Chronological five-minute detection with confirmed swings, structural breaks, invalidation and frozen level snapshots. Every zone shows its origin and detection time.", meta: "No future bars · ATR + body filters" },
  { icon: <BarChart3 size={18} />, title: "Market participation", body: "One dot per covered cash instrument, stacked without shifting values. Read breadth, candidate outlines and anomalies before you look at a single chart.", meta: "Previous-close return · explicit axes" },
  { icon: <Compass size={18} />, title: "Sector flow", body: "Equal-weight sector returns, signed strength, advancing participation and coverage denominators. Low coverage is flagged rather than filled with zero.", meta: "Contributors shown · n of universe" },
  { icon: <BookOpen size={18} />, title: "Private trade journal", body: "Record long and short trades, cash and futures, costs and setup tags. Review a monthly realised calendar, win rate and setup breakdown.", meta: "IST close-day attribution" },
  { icon: <BookOpen size={18} />, title: "Learning in the flow", body: "Short original lessons on participation, zones, invalidation and journal practice. Progress is saved with your workspace.", meta: "Demo content labelled" },
];

const workflow = [
  { icon: <Eye size={18} />, title: "Read the market", body: "Open with breadth, participation and sector context. Check the data mode and as-of time before reading any number." },
  { icon: <ListFilter size={18} />, title: "Shortlist strength", body: "Scan ranked bullish and bearish boards. Filter by sector without changing global rank. Search can open any covered stock." },
  { icon: <Crosshair size={18} />, title: "Inspect the evidence", body: "Open a chart and read the active zone, invalidation, levels, VWAP and candidate reason. Change timeframe without changing the detector." },
  { icon: <CalendarRange size={18} />, title: "Record the decision", body: "Log entry, exit, costs and setup. Close the loop with a realised calendar and a review of what your setups actually did." },
];

export default function HomePage() {
  return (
    <MarketingShell>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="eyebrow"><Sparkles size={12} /> A calmer market terminal</div>
            <h1>Read the market.<br />Shortlist the <em>move.</em><br />Review the decision.</h1>
            <p className="hero-lede">
              Market Flow brings participation, directional strength, order-block evidence and your own trade record into one focused workspace — so the next decision starts from context, not a tip.
            </p>
            <div className="hero-actions">
              <Link href="/login?demo=1" className="btn btn-primary btn-lg">Open the workspace <ArrowRight size={16} /></Link>
              <Link href="#workflow" className="btn btn-outline btn-lg">See the workflow</Link>
            </div>
            <div className="hero-note"><ModeBadge mode="LIVE" /><span>Live public data + deterministic demo · no sign-up required</span></div>
            <div className="hero-points">
              <div className="hero-point"><CheckCircle2 size={15} /><div><b>Cash-first charts</b><span>Instrument type on every view</span></div></div>
              <div className="hero-point"><CheckCircle2 size={15} /><div><b>Visible freshness</b><span>Mode, source and as-of time</span></div></div>
              <div className="hero-point"><CheckCircle2 size={15} /><div><b>Private by scope</b><span>Journal isolated per member</span></div></div>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      <div className="brand-strip">
        <div className="brand-strip-inner">
          <span className="brand-strip-label">Built around the workflow</span>
          <div className="brand-strip-items">
            <span className="brand-strip-item"><ShieldCheck size={14} /> 218 eligible F&amp;O cash instruments</span>
            <span className="brand-strip-item"><Waves size={14} /> Previous-close breadth</span>
            <span className="brand-strip-item"><RefreshCw size={14} /> Snapshot versioning</span>
            <span className="brand-strip-item"><LineChart size={14} /> 1 / 5 / 15 minute views</span>
            <span className="brand-strip-item"><Lock size={14} /> Local demo persistence</span>
          </div>
        </div>
      </div>

      <section className="section" id="features">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">The terminal</div>
            <h2>Scan with context. Open the evidence. Keep the record.</h2>
            <p>Every panel answers a specific question. No scores pretending to be probabilities, no live-data claims the build cannot support, and no missing value quietly turned into a zero.</p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <div className="feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
                <div className="feature-meta"><CheckCircle2 size={11} /> {feature.meta}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt" id="workflow">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">One minute to a chart</div>
            <h2>A workflow that stays legible under pressure.</h2>
            <p>From market context to a shareable stock view, each screen keeps the same snapshot, the same ranks and a visible data mode.</p>
          </div>
          <div className="workflow">
            {workflow.map((step, index) => (
              <div className="workflow-step" key={step.title}>
                <div className="workflow-num">0{index + 1}</div>
                <div style={{ color: "var(--bull-bright)", marginBottom: 12 }}>{step.icon}</div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div>
            <div className="eyebrow">Methodology, made visible</div>
            <h2>Strength that tells you what it measured.</h2>
            <p>
              Today&apos;s directional movement is normalised by each stock&apos;s typical daily range. A one-sided bullish condition earns a positive score; a one-sided bearish condition earns a negative one. Everything else is neutral — not silently ranked.
            </p>
            <ul className="check-list">
              <CheckBullet>Opening price and running session extremes, not previous close.</CheckBullet>
              <CheckBullet>A 50-calendar-day mean daily range, with fewer than 20 valid sessions shown as unavailable.</CheckBullet>
              <CheckBullet>Strict directional filter: range must be more than twice the opposing range.</CheckBullet>
              <CheckBullet>Up/down breadth uses previous-close return, a separate measurement.</CheckBullet>
            </ul>
            <div className="quote-block">
              <p>“A score is a description of price behaviour. It is not a forecast, a recommendation or a probability.”</p>
              <span>Calculation note · mvp-1.1.0</span>
            </div>
          </div>
          <div className="method-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span className="panel-title">Strength formula</span>
              <ModeBadge mode="LIVE" />
            </div>
            <div className="method-row"><span>Opening price</span><code>O</code></div>
            <div className="method-row"><span>Running high / low</span><code>H · L</code></div>
            <div className="method-row"><span>Latest completed close</span><code>C</code></div>
            <div className="method-row"><span>Upward excursion</span><code>max(H − O, 0)</code></div>
            <div className="method-row"><span>Downward excursion</span><code>max(O − L, 0)</code></div>
            <div className="method-row"><span>50-calendar-day mean range</span><code>A</code></div>
            <div className="method-row"><span>Bullish condition</span><code>C &gt; O and U &gt; 2D</code></div>
            <div className="method-row"><span>Score</span><code>+(C − O) / A</code></div>
            <p className="method-note">Illustrative formula. Constants and rule version are shown in Methodology. A zero score is neutral; unavailable is a distinct state.</p>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container split">
          <div className="method-card">
            <div style={{ marginBottom: 16 }}>
              <span className="panel-title">States you can trust</span>
              <p className="panel-subtitle">The interface never hides what it does not know.</p>
            </div>
            {[
              ["DEMO", "Deterministic fixture snapshot", "amber"],
              ["HEALTHY", "Provider cadence within threshold", "bull"],
              ["STALE", "Delayed beyond expected cadence", "amber"],
              ["DISCONNECTED", "No silent fallback to demo", "bear"],
              ["INSUFFICIENT", "Not enough history for a score", "muted"],
              ["NO ACTIVE ZONE", "Candidate reason is explicit", "muted"],
            ].map(([label, body, tone]) => (
              <div className="method-row" key={label}>
                <span style={{ minWidth: 112 }}><span className={`badge badge-${tone}`}>{label}</span></span>
                <span style={{ color: "var(--muted)", textAlign: "right" }}>{body}</span>
              </div>
            ))}
            <p className="method-note">Demonstration mode cannot impersonate a live connected feed. Provider integration is an adapter boundary in this build.</p>
          </div>
          <div>
            <div className="eyebrow">Designed for review</div>
            <h2>Your trades are records, not a scoreboard.</h2>
            <p>
              The journal keeps cash and futures separate at the instrument level, attributes a multi-day result to its closing day in Asia/Kolkata and keeps open trades out of realised totals. Costs are subtracted. Breakeven stays in the denominator.
            </p>
            <ul className="check-list">
              <CheckBullet>Monthly realised P&amp;L calendar with private trade records.</CheckBullet>
              <CheckBullet>Win rate, average win/loss and setup breakdown computed from the same filters.</CheckBullet>
              <CheckBullet>Quantity and price validation, exit-after-entry checks and confirm-before-delete.</CheckBullet>
              <CheckBullet>Export your local workspace data from Account at any time.</CheckBullet>
            </ul>
            <div style={{ marginTop: 26 }}>
              <Link href="/login?demo=1" className="btn btn-outline">Explore the journal <ArrowRight size={15} /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head center">
            <div className="eyebrow">Questions, answered plainly</div>
            <h2>What this build is — and is not.</h2>
          </div>
          <div style={{ maxWidth: 900, margin: "0 auto" }}>
            <Accordion items={[
              { q: "Is this connected to live Indian market data?", a: "Yes, optionally. The app defaults to a live public adapter that reads Yahoo Finance NSE chart data and can switch to a deterministic DEMO snapshot at any time. The live source is unofficial and intended for personal evaluation, not a licensed exchange feed. Prices, coverage, source and as-of time are shown in the workspace; a feed failure is never silently replaced with demo data." },
              { q: "What does the strength score actually measure?", a: "Directional movement from the first regular-session open, normalised by the mean daily high-low range across completed sessions in the preceding 50 calendar days. It applies a one-sided range filter and returns zero for choppy movement and unavailable when history is insufficient. It is not a forecast." },
              { q: "Are the order blocks real institutional orders?", a: "No. They are pattern rules applied to completed five-minute bars: confirmed swing, structural break, opposite candle, ATR and body filters. The app calls them zones and treats them as chart evidence, not proof of resting orders." },
              { q: "Can I use the journal with a real account?", a: "This is a private evaluation build. Journal data is stored in your browser for the demo username. Do not enter sensitive personal or trading information. The architecture isolates journal records per member key, but this is not a production security boundary." },
              { q: "Does the demo need a login?", a: "No real authentication is used. The sign-in screen accepts any username and password because this is a local demonstration. Open the workspace from any CTA, or enter a name you want to appear in the workspace." },
              { q: "Does Market Flow execute trades?", a: "No. Trade execution, automated trading, personalised recommendations and an options strategy builder are outside this version. The product supports decisions and records them; it does not promise an outcome." },
            ]} />
          </div>
        </div>
      </section>

      <section className="container" style={{ paddingBottom: 20 }}>
        <div className="cta-band">
          <div>
            <div className="eyebrow" style={{ marginBottom: 10 }}>The demo is the product</div>
            <h2>Open one workspace. Read one snapshot. Follow one decision.</h2>
            <p>All features are unlocked in this evaluation build. No payment details, no provider connection and no real password required.</p>
          </div>
          <div className="cta-band-actions">
            <Link href="/login?demo=1" className="btn btn-primary btn-lg">Enter workspace <ArrowRight size={16} /></Link>
            <Link href="/features" className="btn btn-outline btn-lg">Explore features</Link>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
