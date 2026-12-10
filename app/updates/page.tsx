import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { ModeBadge } from "@/components/ui";
import { UPDATES } from "@/lib/content";

export const metadata = { title: "Release notes" };

export default function UpdatesPage() {
  return (
    <MarketingShell>
      <section className="section" style={{ paddingBottom: 20 }}>
        <div className="container">
          <div className="eyebrow">Release notes</div>
          <h1 style={{ fontSize: "clamp(38px, 5vw, 56px)", letterSpacing: "-.045em" }}>Genuine changes to this build.</h1>
          <p className="hero-lede" style={{ maxWidth: 650 }}>No invented customer stories or roadmap promises. These entries describe what is present in the evaluation build and what remains a boundary.</p>
          <div className="hero-note"><ModeBadge mode="LIVE" /><span>Current build · version 0.5.0</span></div>
        </div>
      </section>
      <section style={{ paddingBottom: 50 }}>
        <div className="container" style={{ maxWidth: 980 }}>
          {UPDATES.map((update) => (
            <article className="update-entry" key={update.version}>
              <div className="update-meta"><div className="update-version">v{update.version}</div><div className="update-date">{update.date}</div></div>
              <div><h2>{update.title}</h2><ul>{update.items.map((item) => <li key={item}>{item}</li>)}</ul></div>
            </article>
          ))}
          <div className="legal-callout" style={{ display: "flex", gap: 10 }}>
            <Info size={16} style={{ flex: "none", marginTop: 1 }} />
            <div><strong style={{ color: "var(--text)" }}>Known boundaries in this release.</strong> LIVE mode uses an unofficial Yahoo Finance public endpoint and polls every minute; it is not a licensed exchange feed. DELAYED/HISTORICAL modes, billing checkout, trade execution, option-premium journaling and a public data-distribution arrangement are not implemented. See <Link href="/legal/disclosures" style={{ color: "var(--accent)", textDecoration: "underline" }}>Methodology &amp; disclosures</Link>.</div>
          </div>
          <div style={{ marginTop: 32 }}><Link href="/login?demo=1" className="btn btn-primary">Open the current build <ArrowRight size={15} /></Link></div>
        </div>
      </section>
    </MarketingShell>
  );
}
