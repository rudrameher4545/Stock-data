"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, BookOpen, ChevronRight, Compass, Home, LogOut, Menu, Radar, RefreshCw, Search,
  Settings, Shield, TerminalSquare, Users, Wallet, Wifi, WifiOff, X,
} from "lucide-react";
import { useWorkspace } from "./workspace-provider";
import { MarketDataGate, useMarketData, type MarketDataMode } from "./market-data-provider";
import { Logo, ThemeToggle, Modal } from "./ui";
import { inr, pct } from "@/lib/format";

const WORKSPACE_NAV = [
  { href: "/app", label: "Home", icon: Home, exact: true },
  { href: "/app/terminal", label: "Terminal", icon: TerminalSquare },
  { href: "/app/xray", label: "X-Ray", icon: Radar },
  { href: "/app/market", label: "Market map", icon: Compass },
  { href: "/app/journal", label: "Journal", icon: Wallet },
];
const MORE_NAV = [
  { href: "/app/learn", label: "Learn", icon: BookOpen },
  { href: "/app/community", label: "Community", icon: Users },
  { href: "/app/account", label: "Account", icon: Settings },
  { href: "/admin", label: "Administration", icon: Shield },
];

const MOBILE = [
  { href: "/app", label: "Home", icon: Home, exact: true },
  { href: "/app/terminal", label: "Terminal", icon: TerminalSquare },
  { href: "/app/journal", label: "Journal", icon: Wallet },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, notify } = useWorkspace();
  const [commandOpen, setCommandOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { market, mode, setMode, status, isRefreshing, refresh, error: liveError } = useMarketData();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return market.stocks.slice(0, 8);
    return market.stocks
      .filter((s) => s.instrument.symbol.toLowerCase().includes(q) || s.instrument.name.toLowerCase().includes(q) || s.instrument.sector.toLowerCase().includes(q))
      .slice(0, 10);
  }, [market.stocks, query]);

  const active = (href: string, exact = false) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  const initials = (user?.name ?? "MF").slice(0, 2);
  const isToolPage = pathname.startsWith("/app") || pathname.startsWith("/admin");
  const isLiveLoading = mode === "LIVE" && status === "loading";
  const health = isLiveLoading ? "CONNECTING" : mode === "DEMO" ? "HEALTHY" : market.health;
  const healthClass = isLiveLoading ? "warn" : health === "HEALTHY" ? "" : health === "PARTIAL" ? "warn" : "bad";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-head">
          <Link href="/app" aria-label="Market Flow home"><Logo /></Link>
        </div>
        <nav className="sidebar-nav" aria-label="Workspace navigation">
          <span className="nav-label">Workspace</span>
          {WORKSPACE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={`nav-item ${active(item.href, item.exact) ? "active" : ""}`}>
                <Icon size={16} />
                <span className="nav-text">{item.label}</span>
              </Link>
            );
          })}
          <span className="nav-label">More</span>
          {MORE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={`nav-item ${active(item.href, item.href === "/admin") ? "active" : ""}`}>
                <Icon size={16} />
                <span className="nav-text">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <div className="sidebar-plan">
            <b>Preview access</b>
            <span>{mode === "LIVE" ? "Live public feed · unofficial" : "Deterministic demo data"}</span>
          </div>
          <Link href="/app/account" className="sidebar-user">
            <span className="avatar">{initials}</span>
            <span className="sidebar-user-info"><b>{user?.name}</b><span>@{user?.username}</span></span>
          </Link>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-market">
            <span className={`market-pulse ${market.sessionState === "open" ? "" : "closed"}`} />
            <span><strong>NSE F&amp;O</strong> {market.sessionState}</span>
          </div>
          <span className="topbar-sep" />
          <div className="topbar-status">
            <Activity size={13} /> {isLiveLoading ? "Connecting…" : `${market.asOf} · v${market.snapshotVersion}`}
          </div>
          <div className="topbar-right">
            <button className="topbar-search" onClick={() => setCommandOpen(true)} aria-label="Search instruments" disabled={isLiveLoading}>
              <Search size={13} /><span>Search instruments</span><kbd>⌘K</kbd>
            </button>
            <span className="topbar-health" title={`${market.source} · coverage ${market.coverage}/${market.universeSize}`}>
              <span className={`health-dot ${healthClass}`} />{health}
            </span>
            {mode === "LIVE" ? (
              <button className="icon-btn topbar-refresh" onClick={refresh} disabled={isRefreshing} aria-label="Refresh live market data" title="Refresh live data">
                <RefreshCw size={14} className={isRefreshing ? "spin" : ""} />
              </button>
            ) : null}
            <select
              className={`mode-select mode-${mode.toLowerCase()}`}
              value={mode}
              onChange={(event) => setMode(event.target.value as MarketDataMode)}
              aria-label="Market data mode"
              title="Switch market data mode"
            >
              <option value="LIVE">LIVE</option>
              <option value="DEMO">DEMO</option>
            </select>
            <ThemeToggle />
            <Link href="/app/account" className="avatar" aria-label="Account settings">{initials}</Link>
          </div>
        </header>

        {mode === "LIVE" && liveError && status === "ready" ? (
          <div className="data-error-strip" role="status">
            <WifiOff size={13} /> Live refresh failed: {liveError}. Last good snapshot remains visible.
            <button className="link-button" onClick={refresh}>Retry</button>
          </div>
        ) : null}

        {isToolPage ? <MarketDataGate>{children}</MarketDataGate> : null}

        <nav className="mobile-nav" aria-label="Mobile navigation">
          {MOBILE.map((item) => {
            const Icon = item.icon;
            return <Link key={item.href} href={item.href} className={active(item.href, item.exact) ? "active" : ""}><Icon size={18} /><span>{item.label}</span></Link>;
          })}
          <button onClick={() => setMoreOpen(true)} className={MORE_NAV.some((item) => active(item.href, item.href === "/admin")) ? "active" : ""}><Menu size={18} /><span>More</span></button>
        </nav>
      </div>

      <Modal open={commandOpen} onClose={() => setCommandOpen(false)} title="Find an instrument">
        <div className="input-group" style={{ marginBottom: 12 }}>
          <Search size={15} />
          <input autoFocus data-autofocus className="input" placeholder="Symbol, company or sector…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search instruments" />
        </div>
        <div className="stack-sm" style={{ maxHeight: 380, overflowY: "auto" }}>
          {results.length ? results.map((stock) => (
            <button
              key={stock.instrument.id}
              className="older-setup"
              style={{ marginBottom: 0 }}
              onClick={() => { setCommandOpen(false); setQuery(""); router.push(`/app/stocks/${stock.instrument.id}`); }}
            >
              <span className="flex"><span className="sym-badge">{stock.instrument.symbol.slice(0, 3)}</span><span><b className="mono" style={{ fontSize: 11 }}>{stock.instrument.symbol}</b><span className="tiny faint" style={{ display: "block" }}>{stock.instrument.sector} · CASH</span></span></span>
              <span className="flex" style={{ gap: 14 }}><span className="mono small">{inr(stock.last)}</span><span className={`mono small ${stock.changePct >= 0 ? "bull" : "bear"}`}>{pct(stock.changePct)}</span><ChevronRight size={14} className="faint" /></span>
            </button>
          )) : <div className="empty-state empty-compact"><h3>No covered instrument</h3><p>Search a symbol, company name or sector.</p></div>}
        </div>
        <p className="tiny faint" style={{ marginTop: 12 }}>Search opens any of the {market.universeSize} covered cash instruments, even when outside the top-ranked boards. Source: {market.source}.</p>
      </Modal>

      {moreOpen ? (
        <div className="overlay centered" onMouseDown={(e) => { if (e.target === e.currentTarget) setMoreOpen(false); }}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="More workspace navigation" style={{ width: "100%" }}>
            <div className="modal-head"><h2>More</h2><button className="icon-btn" onClick={() => setMoreOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
            <div className="modal-body">
              <div className="stack-sm">
                {[{ href: "/app/xray", label: "X-Ray", icon: Radar }, { href: "/app/market", label: "Market map", icon: Compass }, ...MORE_NAV].map((item) => {
                  const Icon = item.icon;
                  return <Link key={item.href} href={item.href} className="older-setup" onClick={() => setMoreOpen(false)}><span className="flex"><Icon size={16} className="muted" /> {item.label}</span><ChevronRight size={14} className="faint" /></Link>;
                })}
              </div>
              <div className="divider" style={{ height: 1, background: "var(--border)", margin: "16px 0" }} />
              <button className="btn btn-outline btn-block" onClick={() => { setMoreOpen(false); logout(); router.push("/login"); }}><LogOut size={15} /> Sign out</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
