import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Info } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { LEGAL } from "@/lib/content";

export function generateStaticParams() {
  return Object.keys(LEGAL).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = LEGAL[slug];
  return { title: entry?.title ?? "Information" };
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = LEGAL[slug];
  if (!entry) notFound();
  return (
    <MarketingShell>
      <div className="container legal-page">
        <div className="legal-grid">
          <aside>
            <Link href="/" className="login-back"><ArrowLeft size={14} /> Back to home</Link>
            <nav className="legal-nav" aria-label="Policy pages">
              {Object.entries(LEGAL).map(([key, value]) => (
                <Link key={key} href={`/legal/${key}`} style={key === slug ? { color: "var(--text)", background: "var(--panel)" } : undefined}>{value.title}</Link>
              ))}
            </nav>
          </aside>
          <article className="legal-content">
            <div className="eyebrow">Market Flow · Private evaluation</div>
            <h1>{entry.title}</h1>
            <div className="legal-updated">Last updated {entry.updated} · Working name</div>
            {entry.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                <p>{section.body}</p>
              </section>
            ))}
            <div className="legal-callout" style={{ display: "flex", gap: 10 }}>
              <Info size={16} style={{ flex: "none", marginTop: 1 }} />
              <span>This page is part of an independent demonstration build. It is not a live trading service, and all default market data is synthetic.</span>
            </div>
          </article>
        </div>
      </div>
    </MarketingShell>
  );
}
