import { NextResponse } from "next/server";
import { getXrayTrails } from "@/lib/live-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const payload = getXrayTrails();
  if (!payload) {
    return NextResponse.json({ error: "No cached session bars for the X-Ray yet." }, { status: 404 });
  }
  return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
}
