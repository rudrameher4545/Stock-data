import { AuthGate } from "@/components/auth-gate";
import { AppShell } from "@/components/app-shell";
import { MarketDataProvider } from "@/components/market-data-provider";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <MarketDataProvider>
        <AppShell>{children}</AppShell>
      </MarketDataProvider>
    </AuthGate>
  );
}
