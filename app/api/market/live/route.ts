import { NextResponse } from "next/server";
import { getLiveMarket } from "@/lib/live-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const refresh = new URL(request.url).searchParams.get("refresh") === "1";
  try {
    const snapshot = await getLiveMarket(refresh);
    if (!snapshot.coverage) throw new Error("No instruments could be refreshed from the live source.");
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Live market data is temporarily unavailable.",
        detail: error instanceof Error ? error.message : "Unknown provider error",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
