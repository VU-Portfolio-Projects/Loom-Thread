import { NextResponse, type NextRequest } from "next/server";
import { shopDb } from "@/lib/db";
import { ShopError, startCheckout } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { slugs?: unknown; customer?: unknown } | null;
  try {
    const slugs = Array.isArray(body?.slugs) ? body.slugs.filter((s): s is string => typeof s === "string") : [];
    return NextResponse.json(await startCheckout(shopDb(), slugs, body?.customer), { status: 201 });
  } catch (e) {
    if (e instanceof ShopError) return NextResponse.json({ error: { code: e.code, message: e.message, detail: e.detail } }, { status: e.status });
    throw e;
  }
}
