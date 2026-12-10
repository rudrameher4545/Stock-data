import Link from "next/link";
import { ArrowRight, Check, Info } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { ModeBadge } from "@/components/ui";

const PLANS = [
  { name: "Demo", price: "Complimentary", desc: "The full demonstration workspace with deterministic market data.", features: ["Both ranked boards", "Chart drawer and market map", "Sector flow", "Sample journal", "All lessons", "Community demo"], cta: "Open workspace", featured: false },
  { name: "Member", price: "Complimentary", desc: "The complete member workflow in this private evaluation build. Checkout is disabled.", features: ["Everything in Demo", "Private journal records", "Monthly realised calendar", "Saved lesson progress", "Provider status screen", "Theme and account controls"], cta: "Enter workspace", featured: true },
  { name: "Future connected", price: "Custom", desc: "For an authorized deployment with a suitable market-data distribution arrangement.", features: ["Replaceable provider adapter", "Scope-isolated feed jobs", "Calendar overrides", "Admin audit logs", "Entitlement configuration", "Deployment runbook"], cta: "View methodology", featured: false },
];

export default function PricingPage() {
  return (
    <MarketingShell>
      <section className="section" style={{ paddingBottom: 34 }}>
        <div className="container">
          <div className="eyebrow">Plans &amp; access</div>
          <h1 style={{ fontSize: "clamp(38px, 5vw, 56px)", letterSpacing: "-.045em", maxWidth: 760 }}>No checkout. No invented price.</h1>
          <p className="hero-lede" style={{ maxWidth: 650 }}>This is a private evaluation build. Every feature is unlocked and no plan charges a fee. Plan records exist so entitlement behaviour can be configured later, but checkout and payment webhooks are disabled.</p>
          <div className="hero-note"><ModeBadge mode="LIVE" /><span>Prices below are configuration labels, not an offer.</span></div>
        </div>
      </section>
      <section style={{ paddingBottom: 70 }}>
        <div className="container">
          <div className="pricing-grid">
            {PLANS.map((plan) => (
              <article className={`price-card ${plan.featured ? "featured" : ""}`} key={plan.name}>
                <div className="flex between"><h3>{plan.name}</h3>{plan.featured ? <span className="badge badge-bull">All unlocked</span> : null}</div>
                <div className="price">{plan.price}</div>
                <p className="price-desc">{plan.desc}</p>
                <ul className="price-features">{plan.features.map((feature) => <li key={feature}><Check size={13} /> {feature}</li>)}</ul>
                <Link href={plan.name === "Future connected" ? "/legal/disclosures" : "/login?demo=1"} className={`btn ${plan.featured ? "btn-primary" : "btn-outline"} btn-block`}>{plan.cta} <ArrowRight size={14} /></Link>
              </article>
            ))}
          </div>
          <div className="plan-note"><Info size={12} style={{ display: "inline", verticalAlign: "-1px", marginRight: 5 }} />Configurable plan states include free, demo, trial, active, expired and suspended. A paid release would require hosted checkout, signed webhook verification and idempotent activation. None are enabled here. Journal access and export remain available if a market-feature entitlement later expires.</div>
        </div>
      </section>
      <section className="section section-alt">
        <div className="container">
          <div className="section-head"><div className="eyebrow">Billing boundaries</div><h2>Access is not a redirect.</h2><p>If billing is enabled in a future release, entitlement changes must come from verified server-side events — never from a browser redirect.</p></div>
          <div className="grid-3">
            <div className="panel panel-body"><h3 style={{ fontSize: 14, marginBottom: 7 }}>Idempotent webhooks</h3><p className="small muted">Replaying a payment event cannot extend a plan twice. Failed payments grant no paid access.</p></div>
            <div className="panel panel-body"><h3 style={{ fontSize: 14, marginBottom: 7 }}>Server-side expiry</h3><p className="small muted">Expiry is evaluated on the server. The interface cannot unlock a feature by itself.</p></div>
            <div className="panel panel-body"><h3 style={{ fontSize: 14, marginBottom: 7 }}>Your data stays yours</h3><p className="small muted">After market-feature expiry, members retain access to and export of their journal.</p></div>
          </div>
        </div>
      </section>
      <section className="container" style={{ paddingBottom: 20 }}>
        <div className="cta-band"><div><h2>Try the complete member workflow.</h2><p>No payment details. No provider credentials. Any username and password work in this demo.</p></div><div className="cta-band-actions"><Link href="/login?demo=1" className="btn btn-primary btn-lg">Open workspace <ArrowRight size={16} /></Link></div></div>
      </section>
    </MarketingShell>
  );
}
