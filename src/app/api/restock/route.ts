import { handleSchedule } from "@vercel/schedules";
import { shopDb } from "@/lib/db";
import { restockDemo } from "@/lib/shop";

/**
 * Nightly demo restock, run by the Vercel schedule "nightly-restock" in
 * vercel.json at 03:00 India time. The route has the `schedule/v1beta`
 * trigger, so it is a private function: only Vercel's scheduler can call it.
 * See `restockDemo` for what it does. Safe to run more than once.
 */
export const POST = handleSchedule(async (metadata) => {
  const r = await restockDemo(shopDb());
  console.log(`[loom] ${metadata.name} ${metadata.executionId}: relisted ${r.relisted}, cleared ${r.lapsedHolds} lapsed holds, removed ${r.removedOrders} old orders`);
});
