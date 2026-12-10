"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Logo, ModeBadge, ThemeToggle } from "./ui";

const NAV = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/updates", label: "Updates" },
  { href: "/legal/disclosures", label: "Methodology" },
];

export function MarketingShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="marketing">
      <header className="site-header">
        <div className="site-header-inner">
          <Link href="/" aria-label="Market Flow home"><Logo /></Link>
          <nav className="site-nav" aria-label="Main navigation">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className={pathname === item.href ? "active" : ""}>{item.label}</Link>
            ))}
          </nav>
          <div className="site-actions">
            <ModeBadge mode="LIVE" />
            <ThemeToggle />
            <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
            <Link href="/login?demo=1" className="btn btn-primary btn-sm">Open workspace <ArrowRight size={14} /></Link>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="footer-grid">
            <div className="footer-brand">
              <Logo />
              <p>A disciplined market terminal for understanding participation, inspecting chart evidence and reviewing your own decisions. Live public data with deterministic demo fallback.</p>
              <div style={{ marginTop: 14 }}><ModeBadge mode="LIVE" /></div>
            </div>
            <div className="footer-col">
              <h4>Product</h4>
              <Link href="/features">Features</Link>
              <Link href="/pricing">Plans</Link>
              <Link href="/updates">Release notes</Link>
              <Link href="/login?demo=1">Demo workspace</Link>
            </div>
            <div className="footer-col">
              <h4>Trust</h4>
              <Link href="/legal/disclosures">Methodology</Link>
              <Link href="/legal/disclaimer">Market disclaimer</Link>
              <Link href="/legal/privacy">Privacy</Link>
              <Link href="/legal/terms">Terms</Link>
            </div>
            <div className="footer-col">
              <h4>Company</h4>
              <Link href="/legal/about">About</Link>
              <Link href="/legal/contact">Contact</Link>
              <Link href="/legal/refunds">Plans & refunds</Link>
              <span>Private evaluation build</span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 Market Flow. Working name. Independent prototype, not affiliated with OrderBlock.</span>
            <span>Demo mode uses deterministic fixtures; live mode uses an unofficial public source. Not investment advice.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
