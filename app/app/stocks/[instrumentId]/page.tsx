import { notFound } from "next/navigation";
import { INSTRUMENTS } from "@/lib/universe";
import { StockPageClient } from "./stock-page-client";

export default async function StockPage({ params }: { params: Promise<{ instrumentId: string }> }) {
  const { instrumentId } = await params;
  if (!INSTRUMENTS.some((instrument) => instrument.id === instrumentId)) notFound();
  return <StockPageClient instrumentId={instrumentId} />;
}
