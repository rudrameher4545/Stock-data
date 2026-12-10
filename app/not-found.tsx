import Link from "next/link";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "var(--bg)" }}>
      <div style={{ maxWidth: 440, textAlign: "center" }}>
        <Logo />
        <div className="eyebrow" style={{ justifyContent: "center", marginTop: 32 }}>404 · Not found</div>
        <h1 style={{ fontSize: 34, letterSpacing: "-.04em", marginTop: 8 }}>This route is not in the workspace.</h1>
        <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 12, lineHeight: 1.7 }}>The market views, journal and account routes are available from the workspace navigation. Demo data remains deterministic.</p>
        <div className="flex" style={{ justifyContent: "center", marginTop: 22, flexWrap: "wrap" }}>
          <Link href="/" className="btn btn-outline">Marketing home</Link>
          <Link href="/app" className="btn btn-primary">Open workspace</Link>
        </div>
      </div>
    </div>
  );
}
