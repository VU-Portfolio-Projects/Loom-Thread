import { NextResponse, type NextRequest } from "next/server";
import { ShopError, pay, shopDb } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { orderId?: string; card?: string } | null;
  try {
    if (!body?.orderId) throw new ShopError(400, "invalid_request", "Missing order.");
    return NextResponse.json(pay(shopDb(), body.orderId, String(body.card ?? "")));
  } catch (e) {
    if (e instanceof ShopError) return NextResponse.json({ error: { code: e.code, message: e.message } }, { status: e.status });
    throw e;
  }
}
