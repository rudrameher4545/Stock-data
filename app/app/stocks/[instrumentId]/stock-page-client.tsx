"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useMarketData } from "@/components/market-data-provider";
import { StockDetail } from "@/components/stock-detail";


export function StockPageClient({ instrumentId }: { instrumentId: string }) {
  const { market } = useMarketData();
  const router = useRouter();
  const stock = market.stocks.find((s) => s.instrument.id === instrumentId);
  const ordered = useMemo(() => [...market.stocks].sort((a, b) => a.instrument.symbol.localeCompare(b.instrument.symbol)), [market.stocks]);
  if (!stock) return <div className="page"><div className="empty-state"><h3>Instrument not found</h3><p>This route only opens instruments in the covered cash universe.</p><Link href="/app/terminal" className="btn btn-primary">Back to terminal</Link></div></div>;
  const navigate = (direction: string) => {
    const index = ordered.findIndex((s) => s.instrument.id === instrumentId);
    const nextIndex = direction === "prev" ? (index - 1 + ordered.length) % ordered.length : (index + 1) % ordered.length;
    router.push(`/app/stocks/${ordered[nextIndex].instrument.id}`);
  };
  return (
    <div className="page" style={{ maxWidth: 1100 }}>
      <div className="flex between" style={{ marginBottom: 14 }}>
        <Link href="/app/terminal" className="btn btn-sm btn-ghost"><ArrowLeft size={14} /> Terminal</Link>
        <Link href={`/app/terminal?selected=${instrumentId}`} className="btn btn-sm btn-outline"><ExternalLink size={13} /> Open in drawer</Link>
      </div>
      <StockDetail stock={stock} onNavigate={navigate} />
    </div>
  );
}
