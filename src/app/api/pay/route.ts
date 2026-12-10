import { NextResponse, type NextRequest } from "next/server";
import { shopDb } from "@/lib/db";
import { ShopError, pay } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { orderId?: unknown; card?: unknown } | null;
  try {
    if (typeof body?.orderId !== "string") throw new ShopError(400, "invalid_request", "Missing order.");
    return NextResponse.json(await pay(shopDb(), body.orderId, String(body.card ?? "")));
  } catch (e) {
    if (e instanceof ShopError) return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
    throw e;
  }
}
