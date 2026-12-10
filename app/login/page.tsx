"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Info, LockKeyhole } from "lucide-react";
import { Logo, ModeBadge, ThemeToggle } from "@/components/ui";
import { useWorkspace } from "@/components/workspace-provider";

function safeNext(raw: string | null): string {
  if (!raw) return "/app";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/app";
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login, ready, user } = useWorkspace();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [next, setNext] = useState("/app");
  const demoRequested = params.get("demo") === "1";

  useEffect(() => {
    setNext(safeNext(params.get("next")));
    if (demoRequested) {
      setUsername("demo.trader");
      setPassword("demo-access");
    }
  }, [params, demoRequested]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const result = login(username, password);
    if (!result.ok) {
      setError(result.error ?? "Unable to enter the workspace.");
      return;
    }
    router.push(next);
  };

  const enterDemo = () => {
    const result = login("demo.trader", "demo-access");
    if (!result.ok) { setError(result.error ?? "Unable to enter."); return; }
    router.push(next);
  };

  return (
    <div className="login-page">
      <aside className="login-art">
        <Link href="/" aria-label="Market Flow home"><Logo /></Link>
        <div className="login-art-copy">
          <div className="eyebrow">The market workspace</div>
          <h1>Understand the market before the market makes the decision for you.</h1>
          <p>Breadth, sectors, directional strength, order-block evidence and a private trade record — in one terminal. After sign-in, default LIVE mode reads an unofficial public NSE source; DEMO remains one switch away.</p>
          <div className="login-preview" aria-hidden>
            <div className="login-preview-head"><span>NSE CASH · 14:25 IST</span><span>DEMO · SNAPSHOT 1847</span></div>
            <div className="login-preview-rows">
              {[
                ["TATATECH", "925.07", "+1.95"],
                ["LT", "3,513.72", "+1.95"],
                ["BPCL", "294.69", "-2.29"],
              ].map(([sym, price, strength]) => (
                <div className="login-preview-row" key={sym}><span className="sym">{sym}</span><span className="mono">{price}</span><span className={`mono ${strength.startsWith("-") ? "bear" : "bull"}`}>{strength}</span></div>
              ))}
            </div>
          </div>
        </div>
        <div className="login-art-foot"><Info size={12} /> Independent prototype · public live adapter + demo fallback</div>
      </aside>
      <main className="login-panel">
        <div className="login-box">
          <div className="login-mobile-brand"><Logo /></div>
          <div className="flex between">
            <Link href="/" className="login-back"><ArrowLeft size={14} /> Back to home</Link>
            <ThemeToggle />
          </div>
          <div className="mode-badge mode-demo" style={{ width: "fit-content" }}><span className="mode-dot" />LOCAL DEMO ACCESS</div>
          <h2>Enter your workspace</h2>
          <p className="login-sub">No real account is required. Any username and password enter the workspace. Live public data is selected by default; switch to DEMO from the workspace top bar at any time.</p>
          <div className="login-demo-note">
            <LockKeyhole size={15} />
            <span>Do not enter a real password. The credential field is not checked, stored or transmitted. Use the demo shortcut below if you want to skip typing.</span>
          </div>
          {user ? (
            <div className="login-demo-note" style={{ marginTop: 12 }}>
              <Info size={15} />
              <span>You are already signed in as <strong>{user.username}</strong>. <Link href={next} style={{ textDecoration: "underline" }}>Continue to workspace</Link>.</span>
            </div>
          ) : null}
          <form className="login-form" onSubmit={submit} noValidate style={{ marginTop: 18 }}>
            <div className="field">
              <label htmlFor="username">Username</label>
              <input id="username" className="input" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. demo.trader" />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Any password" />
              <span className="field-hint">Any non-empty password is accepted in this demo.</span>
            </div>
            {error ? <div className="form-error" role="alert">{error}</div> : null}
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={!ready}>Enter workspace <ArrowRight size={16} /></button>
            <div className="login-divider">or</div>
            <button type="button" className="btn btn-outline btn-block" onClick={enterDemo}>
              Continue with demo account
            </button>
          </form>
          <p className="login-foot">
            By entering, you acknowledge this is a private evaluation build using synthetic market data, not investment advice.{" "}
            <Link href="/legal/terms" style={{ color: "var(--muted)", textDecoration: "underline" }}>Terms</Link> ·{" "}
            <Link href="/legal/privacy" style={{ color: "var(--muted)", textDecoration: "underline" }}>Privacy</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}><ModeBadge /><span className="sr-only">Loading sign in</span></div>}>
      <LoginForm />
    </Suspense>
  );
}
