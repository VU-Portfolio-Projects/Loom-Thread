import { NextResponse, type NextRequest } from "next/server";
import { shopDb } from "@/lib/db";
import { availability } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const slugs = (req.nextUrl.searchParams.get("slugs") ?? "").split(",").filter(Boolean).slice(0, 60);
  return NextResponse.json({ status: await availability(shopDb(), slugs) }, { headers: { "cache-control": "no-store" } });
}
