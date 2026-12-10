import { NextResponse } from "next/server";
import { shopDb } from "@/lib/db";
import { publicOrder } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await publicOrder(shopDb(), (await params).id);
  if (!o) return NextResponse.json({ error: { code: "not_found", message: "We couldn't find that order." } }, { status: 404 });
  return NextResponse.json(o, { headers: { "cache-control": "no-store" } });
}
