import { NextResponse } from "next/server";
import { getPools } from "@/lib/db";
import { checkDatabase } from "@/lib/health";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness + database readiness for load balancers and uptime checks. */
export async function GET(): Promise<NextResponse> {
  const report = await checkDatabase(getPools().primary);
  return NextResponse.json(report, {
    status: report.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
