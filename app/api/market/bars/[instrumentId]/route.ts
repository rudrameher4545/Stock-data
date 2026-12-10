import { NextResponse } from "next/server";
import { getCachedBars } from "@/lib/live-server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ instrumentId: string }> }) {
  const { instrumentId } = await context.params;
  const bars = getCachedBars(instrumentId);
  if (!bars) {
    return NextResponse.json({ error: "No cached session bars for this instrument yet." }, { status: 404 });
  }
  return NextResponse.json({ bars1m: bars });
}
