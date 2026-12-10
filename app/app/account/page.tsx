"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Database, Download, LogOut, MonitorSmartphone, Palette, ShieldCheck, UserRound } from "lucide-react";
import { useWorkspace, type Theme } from "@/components/workspace-provider";
import { LESSONS } from "@/lib/content";
import { isClosed, journalSummary } from "@/lib/journal";
import { themeLabel } from "@/lib/format";
import { Badge, PageHeader } from "@/components/ui";

export default function AccountPage() {
  const router = useRouter();
  const { user, updateProfile, theme, setTheme, trades, lessonProgress, logout, provider, notify } = useWorkspace();
  const [name, setName] = useState(user?.name ?? "");
  const summary = journalSummary(trades);
  const completedLessons = LESSONS.filter((l) => lessonProgress[l.id]?.completed).length;

  const exportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      workspace: { username: user?.username, name: user?.name, joinedAt: user?.joinedAt, theme },
      trades,
      lessonProgress,
      provider,
      note: "Market Flow workspace export. Journal, lesson progress and provider status only; market data is not included.",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `market-flow-${user?.username ?? "workspace"}.json`; a.click();
    URL.revokeObjectURL(url);
    notify("Personal data export downloaded.", "success");
  };

  const signOut = () => { logout(); router.push("/login"); };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Account"
        title="Your workspace."
        description="Theme, profile and local data controls. This build uses a local demo identity and browser storage; no production identity provider or payment integration is active."
        actions={<Link href="/app/account/data" className="btn btn-sm btn-outline"><Database size={13} /> Provider & data</Link>}
      />
      <div className="account-grid">
        <aside className="panel profile-card">
          <span className="avatar avatar-lg">{user?.name.slice(0, 2)}</span>
          <div><h2>{user?.name}</h2><p>@{user?.username}</p><div style={{ marginTop: 7 }}><Badge tone="bull">Preview access</Badge></div></div>
          <div className="profile-stats">
            <div className="profile-stat"><b>{summary.completed}</b><span>completed trades</span></div>
            <div className="profile-stat"><b>{completedLessons}/{LESSONS.length}</b><span>lessons</span></div>
            <div className="profile-stat"><b>{trades.length}</b><span>journal records</span></div>
            <div className="profile-stat"><b>{trades.filter((t) => !isClosed(t)).length}</b><span>open trades</span></div>
          </div>
          <button className="btn btn-outline btn-block" style={{ marginTop: 18 }} onClick={signOut}><LogOut size={14} /> Sign out</button>
        </aside>

        <div className="panel">
          <div className="settings-section">
            <h3>Profile</h3>
            <p>Your display name appears in the sidebar and community posts. The username keys local journal isolation.</p>
            <div className="flex" style={{ alignItems: "flex-end", gap: 8, flexWrap: "wrap" }}>
              <div className="field grow" style={{ minWidth: 220 }}><label htmlFor="profile-name">Display name</label><input id="profile-name" className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
              <button className="btn btn-primary" onClick={() => updateProfile(name)} disabled={!name.trim()}>Save profile</button>
            </div>
            <div className="tiny faint" style={{ marginTop: 8 }}>Username <span className="mono">{user?.username}</span> · joined {user?.joinedAt ? new Date(user.joinedAt).toLocaleDateString("en-IN") : "—"}</div>
          </div>
          <div className="settings-section">
            <h3><Palette size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />Appearance</h3>
            <p>Choose a theme. System follows the operating-system preference and updates when it changes.</p>
            <div className="grid-3">
              {(["dark", "light", "system"] as Theme[]).map((option) => (
                <button key={option} className="provider-row" style={{ justifyContent: "flex-start", cursor: "pointer", borderColor: theme === option ? "var(--bull)" : "var(--border)" }} onClick={() => setTheme(option)} aria-pressed={theme === option}>
                  <span className="provider-logo" style={{ background: "var(--panel-3)", color: "var(--muted)" }}><Palette size={14} /></span>
                  <span style={{ textAlign: "left" }}><b className="small">{themeLabel(option)}</b><span className="tiny faint" style={{ display: "block" }}>{option === "system" ? "Follow OS" : "Fixed theme"}</span></span>
                  {theme === option ? <Check size={14} className="bull" style={{ marginLeft: "auto" }} /> : null}
                </button>
              ))}
            </div>
          </div>
          <div className="settings-section">
            <h3><MonitorSmartphone size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />Active sessions</h3>
            <p>Session record for this browser. No server session or credential exists in the demo.</p>
            <div className="session-row"><span className="flex"><span className="avatar">{user?.name.slice(0, 2)}</span><span><b style={{ display: "block" }}>This browser · current session</b><span className="tiny faint">Local demo session · {new Date().toLocaleDateString("en-IN")}</span></span></span><Badge tone="bull" dot>Active</Badge></div>
            <div className="session-row"><span className="flex"><span className="avatar"><ShieldCheck size={14} /></span><span><b style={{ display: "block" }}>Session revocation</b><span className="tiny faint">Signing out clears the local session key</span></span></span><button className="btn btn-sm btn-ghost" onClick={signOut}>Revoke</button></div>
          </div>
          <div className="settings-section">
            <h3><UserRound size={14} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />Plan &amp; personal data</h3>
            <p>Checkout is disabled. All features are unlocked for this evaluation build. Your journal and export remain available regardless of market-feature entitlements.</p>
            <div className="flex" style={{ gap: 8, flexWrap: "wrap" }}>
              <button className="btn btn-outline" onClick={exportData}><Download size={14} /> Export my data</button>
              <Link href="/legal/privacy" className="btn btn-ghost">Privacy details</Link>
            </div>
          </div>
          <div className="settings-section">
            <h3 className="bear">Local demo note</h3>
            <p style={{ marginBottom: 0 }}>No real password is stored or checked. Journal data is private to the local username key, but this browser storage is not a production security boundary. Clear browser storage to remove all local records.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
