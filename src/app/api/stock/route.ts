import { NextResponse, type NextRequest } from "next/server";
import { availability, shopDb } from "@/lib/shop";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const slugs = (req.nextUrl.searchParams.get("slugs") ?? "").split(",").filter(Boolean).slice(0, 60);
  return NextResponse.json({ status: availability(shopDb(), slugs) }, { headers: { "cache-control": "no-store" } });
}
