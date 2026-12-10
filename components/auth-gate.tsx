"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useWorkspace } from "./workspace-provider";
import { Logo } from "./ui";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { ready, user } = useWorkspace();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!ready || user) return;
    const next = encodeURIComponent(`${window.location.pathname}${window.location.search}`);
    router.replace(`/login?next=${next}`);
  }, [ready, user, router, pathname]);

  if (!ready || !user) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--bg)" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <Logo />
          <span className="small muted">{ready ? "Opening your workspace…" : "Loading workspace…"}</span>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
