"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Activity, AlertTriangle, CalendarDays, CheckCircle2, Database, Eye, EyeOff, FileText,
  Gauge, Info, RefreshCw, Search, Shield, Users,
} from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";
import { LESSONS } from "@/lib/content";
import { istDateTimeLabel } from "@/lib/calculations";
import { Badge, PageHeader, Segmented } from "@/components/ui";
import { useMarketData } from "@/components/market-data-provider";

type Tab = "overview" | "instruments" | "calendar" | "content" | "moderation" | "entitlements" | "audit";

export default function AdminPage() {
  const { market, mode, isRefreshing, refresh } = useMarketData();
  const { posts, moderatePost, calendarOverrides, addCalendarOverride, audit, user } = useWorkspace();
  const [tab, setTab] = useState<Tab>("overview");
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("all");
  const [date, setDate] = useState("2026-11-06");
  const [state, setState] = useState("closed");
  const [note, setNote] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const sectors = useMemo(() => [...new Set(market.stocks.map((s) => s.instrument.sector))].sort(), []);
  const instruments = market.stocks.filter((s) => (sector === "all" || s.instrument.sector === sector) && `${s.instrument.symbol} ${s.instrument.name}`.toLowerCase().includes(query.toLowerCase()));
  const reported = posts.filter((p) => p.reports.length > 0);
  const hidden = posts.filter((p) => p.hidden);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Administration · local demo"
        title="Operate the workspace."
        description={`Feed health, instruments, calendar overrides, content, moderation and auditable actions. Current source: ${market.source}. No role-based server enforcement is present in this build; actions are attributed to the local user.`}
        actions={<><Badge tone={market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear"} dot>{market.health}</Badge>{mode === "LIVE" ? <button className="btn btn-sm btn-outline" onClick={refresh} disabled={isRefreshing}><RefreshCw size={13} className={isRefreshing ? "spin" : ""} /> Refresh feed</button> : null}<Badge tone="amber"><Shield size={11} /> Admin preview</Badge></>}
      />
      <div className="admin-grid">
        <div className="stat"><span className="stat-label">Feed health</span><span className={`stat-value ${market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear"}`} style={{ fontSize: 18 }}>{market.health}</span><span className="stat-hint">{market.asOf} · {market.coverage}/{market.universeSize} fresh</span></div>
        <div className="stat"><span className="stat-label">OI coverage</span><span className="stat-value">{market.oiCoverage}</span><span className="stat-hint">{market.oiSource}</span></div>
        <div className="stat"><span className="stat-label">Universe</span><span className="stat-value">{market.universeSize}</span><span className="stat-hint">cash instruments · {sectors.length} sectors</span></div>
        <div className="stat"><span className="stat-label">Moderation queue</span><span className="stat-value">{reported.length}</span><span className="stat-hint">{hidden.length} hidden · reports retained</span></div>
        <div className="stat"><span className="stat-label">Audit events</span><span className="stat-value">{audit.length}</span><span className="stat-hint">this browser · local only</span></div>
      </div>
      <div className="admin-tabs" role="tablist" aria-label="Administration sections">
        {([
          ["overview", "Overview"], ["instruments", "Instruments"], ["calendar", "Calendar"],
          ["content", "Content"], ["moderation", "Moderation"], ["entitlements", "Entitlements"], ["audit", "Audit log"],
        ] as Array<[Tab, string]>).map(([value, label]) => (
          <button key={value} role="tab" aria-selected={tab === value} className={`admin-tab ${tab === value ? "active" : ""}`} onClick={() => setTab(value)}>{label}</button>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-head"><div><h2 className="panel-title">Feed health</h2><p className="panel-subtitle">Expected cadence, source as-of and mode remain separate fields.</p></div><Badge tone={market.health === "HEALTHY" ? "bull" : market.health === "PARTIAL" ? "amber" : "bear"} dot>{market.health}</Badge></div>
            <div className="panel-body">
              <div className="health-grid">
                <div className="health-item"><span>Mode</span><b>{market.mode}</b><p>{market.mode === "LIVE" ? "live public feed" : "deterministic fixture"}</p></div>
                <div className="health-item"><span>Source</span><b>{market.mode === "LIVE" ? "Yahoo Finance" : "demo adapter"}</b><p>{market.mode === "LIVE" ? "public NSE endpoint" : "deterministic"}</p></div>
                <div className="health-item"><span>As-of</span><b>{market.asOf}</b><p>snapshot #{market.snapshotVersion}</p></div>
                <div className="health-item"><span>Coverage</span><b className={market.health === "HEALTHY" ? "bull" : "amber"}>{market.coverage} / {market.universeSize}</b><p>fresh instruments</p></div>
                <div className="health-item"><span>Calculation</span><b>{market.calculationVersion}</b><p>versioned</p></div>
                <div className="health-item"><span>Stale / excluded</span><b>{market.breadth.stale}</b><p>not ranked as fresh</p></div>
              </div>
              <div className="flex" style={{ marginTop: 14, gap: 8, alignItems: "flex-start" }}><Info size={13} className="faint" style={{ marginTop: 2 }} /><p className="tiny faint">A network failure during an open market shows feed unavailable, not market closed. The live adapter reports PARTIAL when individual symbols cannot be refreshed, and no missing symbol is silently counted as unchanged.</p></div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Session</h2><Badge tone={market.sessionState === "open" ? "bull" : "muted"}>{market.sessionState}</Badge></div>
            <div className="panel-body stack-sm">
              <div className="session-row"><span>Session ID</span><b className="mono">{market.sessionId}</b></div>
              <div className="session-row"><span>Date</span><b className="mono">{market.sessionDate}</b></div>
              <div className="session-row"><span>Regular phase</span><b className="mono">09:15 – 15:30 IST</b></div>
              <div className="session-row"><span>Snapshot</span><b className="mono">#{market.snapshotVersion} · CALC {market.calculationVersion}</b></div>
              <div className="session-row"><span>Warm-up</span><b className="mono">{market.coverage ? "complete · 5 one-minute bars" : "waiting for bars"}</b></div>
              <div className="session-row"><span>Calendar overrides</span><b className="mono">{calendarOverrides.length}</b></div>
            </div>
            <div className="panel-foot"><span>Segment timings are configurable via provider calendar plus audited overrides.</span><Link href="#" onClick={(e) => { e.preventDefault(); setTab("calendar"); }} className="tiny">Manage</Link></div>
          </section>
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Content publication</h2><Badge tone="muted">{LESSONS.length} demo lessons</Badge></div>
            <div className="panel-body">
              {LESSONS.map((lesson) => <div className="session-row" key={lesson.id}><span><b style={{ display: "block", fontSize: 11 }}>{lesson.title}</b><span className="tiny faint">{lesson.category} · order {lesson.order}</span></span><Badge tone={lesson.published ? "bull" : "muted"}>{lesson.published ? "published" : "draft"}</Badge></div>)}
            </div>
            <div className="panel-foot"><span>Admin publication writes are not enabled for demo content.</span><button className="tiny" onClick={() => setTab("content")}>Details</button></div>
          </section>
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Recent audited actions</h2><Link href="#" onClick={(e) => { e.preventDefault(); setTab("audit"); }} className="tiny">Full log</Link></div>
            <div className="panel-body">
              {audit.length ? audit.slice(0, 5).map((entry) => <div className="session-row" key={entry.id}><span><b style={{ display: "block", fontSize: 11 }}>{entry.action}</b><span className="tiny faint">{entry.target} · {entry.actor}</span></span><span className="tiny faint">{istDateTimeLabel(Date.parse(entry.at))}</span></div>) : <p className="small muted">No admin mutations yet. Hiding a post or adding a calendar override creates an audit record.</p>}
            </div>
          </section>
        </div>
      ) : null}

      {tab === "instruments" ? (
        <section className="panel">
          <div className="panel-head"><div><h2 className="panel-title">Instrument universe</h2><p className="panel-subtitle">Versioned membership with sector assignment and tick size. Effective-date editing is disabled in this demo.</p></div><Badge tone="accent">{instruments.length} shown</Badge></div>
          <div className="panel-body" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <div className="input-group" style={{ width: 240 }}><Search size={15} /><input className="input" placeholder="Symbol or company…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search instruments" /></div>
            <select className="select" value={sector} onChange={(e) => setSector(e.target.value)} style={{ width: 170 }} aria-label="Filter sector"><option value="all">All sectors</option>{sectors.map((s) => <option key={s}>{s}</option>)}</select>
            <span className="tiny faint" style={{ alignSelf: "center" }}>F&amp;O eligibility is a universe input; it does not make cash, futures and option prices interchangeable.</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Symbol</th><th>Company</th><th>Sector</th><th>Type</th><th className="num">Tick</th><th className="num">Last</th><th>Candidate</th><th>Anomaly</th></tr></thead>
              <tbody>
                {instruments.map((stock) => (
                  <tr key={stock.instrument.id}>
                    <td className="sym">{stock.instrument.symbol}</td>
                    <td>{stock.instrument.name}</td>
                    <td>{stock.instrument.sector}</td>
                    <td><Badge tone="accent">CASH</Badge></td>
                    <td className="num">{stock.instrument.tickSize.toFixed(2)}</td>
                    <td className="num mono">{stock.last ? stock.last.toFixed(2) : "—"}</td>
                    <td>{stock.candidate ? <Badge tone="bull">selected</Badge> : <span className="tiny faint">{stock.candidateReason}</span>}</td>
                    <td>{stock.anomaly ? <Badge tone="amber"><AlertTriangle size={9} /> flagged</Badge> : <span className="tiny faint">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="panel-foot"><span>{market.universeSize} covered cash instruments · sector assignment v1</span><span>{market.mode} · {market.asOf}</span></div>
        </section>
      ) : null}

      {tab === "calendar" ? (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-head"><div><h2 className="panel-title">Add calendar override</h2><p className="panel-subtitle">Overrides are attributed and recorded in the audit log. In a connected build they would require provider calendar context.</p></div><CalendarDays size={16} className="faint" /></div>
            <div className="panel-body">
              <div className="form-grid">
                <div className="field"><label htmlFor="override-date">Date</label><input id="override-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                <div className="field"><label htmlFor="override-state">Session state</label><select id="override-state" className="select" value={state} onChange={(e) => setState(e.target.value)}><option value="closed">Closed</option><option value="holiday">Holiday</option><option value="special">Special session</option><option value="open">Open</option><option value="auction">Auction</option></select></div>
              </div>
              <div className="field" style={{ marginTop: 12 }}><label htmlFor="override-note">Reason</label><textarea id="override-note" className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why is this override needed? Attributed to your local user." /></div>
              <div className="modal-actions"><button className="btn btn-primary" onClick={() => { addCalendarOverride(date, state, note); setNote(""); }} disabled={!date}>Save override</button></div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Override records</h2><Badge tone="muted">{calendarOverrides.length}</Badge></div>
            <div className="panel-body">
              {calendarOverrides.length ? calendarOverrides.map((override) => (
                <div className="moderation-row" key={override.id}><div><b className="small">{override.date} · {override.state}</b><p>{override.note || "No note supplied."}</p><span className="tiny faint">{override.actor} · {istDateTimeLabel(Date.parse(override.createdAt))}</span></div><Badge tone="amber">override</Badge></div>
              )) : <div className="empty-state empty-compact"><CalendarDays size={18} /><h3>No overrides</h3><p>Weekends and provider holidays are handled by the configured calendar. Add an override only when an audited exception is needed.</p></div>}
            </div>
          </section>
        </div>
      ) : null}

      {tab === "content" ? (
        <section className="panel">
          <div className="panel-head"><div><h2 className="panel-title">Content</h2><p className="panel-subtitle">Publish original lessons and manage ordering. Demo lessons are seeded content.</p></div><Badge tone="amber">read-only demo</Badge></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Title</th><th>Category</th><th className="num">Order</th><th className="num">Minutes</th><th>Publication</th><th>Sample</th></tr></thead>
              <tbody>{LESSONS.map((l) => <tr key={l.id}><td><b style={{ color: "var(--text)", fontWeight: 550 }}>{l.title}</b><div className="sub">{l.summary}</div></td><td>{l.category}</td><td className="num">{l.order}</td><td className="num">{l.minutes}</td><td><Badge tone="bull">published</Badge></td><td><Badge tone="amber">demo</Badge></td></tr>)}</tbody>
            </table>
          </div>
          <div className="panel-foot"><span>No unpublished lessons are exposed to learners.</span><span>Content editing is outside this demo build</span></div>
        </section>
      ) : null}

      {tab === "moderation" ? (
        <section className="panel">
          <div className="panel-head"><div><h2 className="panel-title">Moderation queue</h2><p className="panel-subtitle">Hide or restore content with a recorded reason. Reports remain on the record.</p></div><Badge tone={reported.length ? "amber" : "muted"}>{reported.length} reported</Badge></div>
          <div className="panel-body">
            {posts.map((post) => (
              <div className="moderation-row" key={post.id}>
                <div>
                  <div className="flex" style={{ gap: 6 }}><b className="small">{post.author}</b>{post.hidden ? <Badge tone="amber">hidden</Badge> : null}{post.sample ? <Badge tone="muted">demo</Badge> : null}{post.reports.length ? <Badge tone="bear">{post.reports.length} report{post.reports.length === 1 ? "" : "s"}</Badge> : null}</div>
                  <p>{post.body.slice(0, 220)}</p>
                  {post.reports.length ? <span className="tiny faint">{post.reports.map((r) => `${r.reporter}: ${r.reason}`).join(" · ")}</span> : null}
                  <div className="flex" style={{ marginTop: 8, gap: 6 }}>
                    <input className="input" style={{ maxWidth: 300, minHeight: 30, fontSize: 11 }} placeholder="Moderation reason (retained)…" value={reasons[post.id] ?? ""} onChange={(e) => setReasons((current) => ({ ...current, [post.id]: e.target.value }))} aria-label={`Moderation reason for ${post.id}`} />
                    <button className="btn btn-sm btn-outline" onClick={() => moderatePost(post.id, !post.hidden, reasons[post.id] ?? "")}>{post.hidden ? <><Eye size={12} /> Restore</> : <><EyeOff size={12} /> Hide</>}</button>
                  </div>
                </div>
                <span className="tiny faint">{post.createdAt.slice(0, 10)}</span>
              </div>
            ))}
          </div>
          <div className="panel-foot"><span>Every hide/restore is attributed in the audit log.</span><span>Text content only · no HTML</span></div>
        </section>
      ) : null}

      {tab === "entitlements" ? (
        <div className="grid-2">
          <section className="panel">
            <div className="panel-head"><div><h2 className="panel-title">Member entitlement</h2><p className="panel-subtitle">Preview access is unlocked for this local demo. Checkout is disabled.</p></div><Badge tone="bull">active preview</Badge></div>
            <div className="panel-body">
              <div className="provider-row"><div className="flex"><span className="avatar">{user?.name.slice(0, 2)}</span><div><b className="small">{user?.name}</b><span className="tiny faint" style={{ display: "block" }}>@{user?.username}</span></div></div><Badge tone="bull">Member · complimentary</Badge></div>
              <div className="stack-sm" style={{ marginTop: 12 }}>
                <div className="session-row"><span>Plan</span><b>Private preview</b></div>
                <div className="session-row"><span>Status</span><b className="bull">active</b></div>
                <div className="session-row"><span>Checkout</span><b className="faint">disabled</b></div>
                <div className="session-row"><span>Journal after market expiry</span><b>Retained + export</b></div>
              </div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Billing safeguards</h2><Gauge size={15} className="faint" /></div>
            <div className="panel-body stack-sm">
              {["Signed webhook verification required", "Idempotent activation keys", "Server-side entitlement expiry", "Payment history and invoices", "Journal export not gated"].map((item) => <div className="flex" key={item}><CheckCircle2 size={13} className="bull" /> <span className="small muted">{item}</span></div>)}
              <p className="tiny faint" style={{ marginTop: 6 }}>These are requirements for a paid release, not claims about this build. No payment integration is present.</p>
            </div>
          </section>
        </div>
      ) : null}

      {tab === "audit" ? (
        <section className="panel">
          <div className="panel-head"><div><h2 className="panel-title">Immutable action log</h2><p className="panel-subtitle">Local demonstration audit trail. Journal content is excluded.</p></div><Badge tone="muted">{audit.length} events</Badge></div>
          <div className="panel-body">
            {audit.length ? audit.map((entry) => (
              <div className="audit-row" key={entry.id}><code>{istDateTimeLabel(Date.parse(entry.at))}</code><span><b style={{ color: "var(--text-soft)", fontWeight: 550 }}>{entry.action}</b> → {entry.target}</span><span>{entry.actor}</span></div>
            )) : <div className="empty-state empty-compact"><FileText size={18} /><h3>No actions recorded</h3><p>Calendar overrides, provider changes and moderation actions appear here.</p></div>}
          </div>
          <div className="panel-foot"><span>Journal notes and provider secrets are never written to this log.</span><span>Actor = local username</span></div>
        </section>
      ) : null}

      <div className="disclaimer-note" style={{ marginTop: 16 }}>
        <Shield size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
        Administration in this build is a functional local demonstration. Production requires server-enforced role grants, immutable server-side logs, rate limits and audited instrument/calendar mutations. No real member data is present.
      </div>
    </div>
  );
}
