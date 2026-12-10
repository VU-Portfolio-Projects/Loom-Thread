import { describe, expect, it } from "vitest";
import { HOLD_MINUTES, ShopError, TEST_CARDS, availability, pay, restockDemo, startCheckout } from "@/lib/shop";
import { testDb } from "./db";

/**
 * These run many real transactions at once on separate Postgres connections,
 * so they exercise the row locks and constraints, not a single-threaded
 * stand-in. Each test checks the outcome against what the database holds.
 */
const db = testDb(30);

const buyer = (n: number) => ({ name: `Buyer ${n}`, email: `buyer${n}@example.com`, phone: "9845012345", address: "12, 4th Cross, Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038" });

async function settle<T>(work: Array<() => Promise<T>>) {
  const results = await Promise.allSettled(work.map((w) => w()));
  const ok = results.filter((r): r is PromiseFulfilledResult<Awaited<T>> => r.status === "fulfilled").map((r) => r.value);
  const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected").map((r) => r.reason);
  // Anything other than a ShopError (a deadlock, a constraint violation) is a bug.
  for (const f of failed) if (!(f instanceof ShopError)) throw f;
  return { ok, failed: failed as ShopError[] };
}

async function paidOrdersFor(slug: string) {
  const { rows } = await db.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM orders WHERE status = 'paid' AND items @> $1::jsonb",
    [JSON.stringify([{ slug }])],
  );
  return rows[0]!.n;
}

async function quantity(slug: string) {
  const { rows } = await db.query<{ quantity: number }>("SELECT quantity FROM stock WHERE slug = $1", [slug]);
  return rows[0]!.quantity;
}

describe("under real concurrency on Postgres", () => {
  const slug = "pochampally-indigo-ikat";

  it("gives a piece to exactly one of 25 simultaneous checkouts", async () => {
    const { ok, failed } = await settle(Array.from({ length: 25 }, (_, i) => () => startCheckout(db, [slug], buyer(i))));
    expect(ok).toHaveLength(1);
    expect(failed).toHaveLength(24);
    expect(new Set(failed.map((f) => f.code))).toEqual(new Set(["unavailable"]));
    const holds = await db.query("SELECT order_id FROM holds WHERE slug = $1", [slug]);
    expect(holds.rows).toEqual([{ order_id: ok[0]!.orderId }]);
  });

  it("charges exactly once when the same order is paid 20 times at once", async () => {
    const o = await startCheckout(db, [slug], buyer(1));
    const { ok, failed } = await settle(Array.from({ length: 20 }, () => () => pay(db, o.orderId, TEST_CARDS.success)));
    expect(failed).toHaveLength(0);
    expect(ok.filter((r) => !r.replayed)).toHaveLength(1);
    expect(ok.filter((r) => r.replayed)).toHaveLength(19);
    expect(await quantity(slug)).toBe(0);
    expect(await paidOrdersFor(slug)).toBe(1);
  });

  it("never deadlocks or double-holds when overlapping bags check out together", async () => {
    const [a, b, c] = ["kanjivaram-vermilion-temple", "banarasi-rose-paisley", "chanderi-mint-gold-butis"];
    const bags = [
      [a, b],
      [b, c],
      [c, a],
      [b, a],
      [a, b, c],
      [c, b],
    ];
    const work = Array.from({ length: 30 }, (_, i) => () => startCheckout(db, bags[i % bags.length]!, buyer(i)));
    const { ok } = await settle(work);
    expect(ok.length).toBeGreaterThanOrEqual(1);
    // Every piece is held by at most one order, and the winning orders don't share pieces.
    const won = ok.flatMap((o) => o.items.map((i) => i.slug));
    expect(new Set(won).size).toBe(won.length);
    const holds = await db.query<{ slug: string; n: number }>("SELECT slug, count(*)::int AS n FROM holds GROUP BY slug");
    for (const h of holds.rows) expect(h.n).toBe(1);
  });

  it("lets a new buyer win a lapsed hold while the old buyer's late payment is refused", async () => {
    const t0 = new Date();
    const late = new Date(t0.getTime() + (HOLD_MINUTES + 1) * 60_000);
    const first = await startCheckout(db, [slug], buyer(1), t0);
    const { ok, failed } = await settle<unknown>([
      () => pay(db, first.orderId, TEST_CARDS.success, late),
      ...Array.from({ length: 10 }, (_, i) => () => startCheckout(db, [slug], buyer(10 + i), late)),
    ]);
    expect(failed.some((f) => f.code === "hold_expired")).toBe(true);
    expect(ok).toHaveLength(1); // exactly one of the ten new checkouts
    expect(await quantity(slug)).toBe(1);
    expect(await paidOrdersFor(slug)).toBe(0);
  });

  it("sells each piece at most once in a crowd of buyers checking out and paying at random", async () => {
    const pieces = ["kanjivaram-vermilion-temple", "pochampally-indigo-ikat", "banarasi-rose-paisley", "jamdani-charcoal-red", "gadwal-saffron-silk-border"];
    let seed = 42;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    const shoppers = Array.from({ length: 40 }, (_, i) => async () => {
      const bag = pieces.filter(() => rand() < 0.4);
      const o = await startCheckout(db, bag.length ? bag : [pieces[i % pieces.length]!], buyer(i));
      // Some double-click the pay button.
      const clicks = Array.from({ length: 1 + (i % 3) }, () => pay(db, o.orderId, TEST_CARDS.success));
      return Promise.all(clicks);
    });
    await settle(shoppers);
    for (const p of pieces) {
      const paid = await paidOrdersFor(p);
      expect(paid).toBeLessThanOrEqual(1);
      expect(await quantity(p)).toBe(1 - paid);
    }
    expect((await db.query("SELECT 1 FROM stock WHERE quantity < 0")).rowCount).toBe(0);
  });

  it("restocks overnight without disturbing someone who is paying at that moment", async () => {
    const sold = await startCheckout(db, ["jamdani-charcoal-red"], buyer(1));
    await pay(db, sold.orderId, TEST_CARDS.success);
    const paying = await startCheckout(db, [slug], buyer(2));
    const [r1, r2, paid] = await Promise.all([restockDemo(db), restockDemo(db), pay(db, paying.orderId, TEST_CARDS.success)]);
    expect(paid.status).toBe("paid");
    expect(r1.relisted + r2.relisted).toBeGreaterThanOrEqual(1);
    // The sold Jamdani is back on the rack; the piece paid for during the restock either stays sold or was relisted after it sold.
    expect((await availability(db, ["jamdani-charcoal-red"]))["jamdani-charcoal-red"]).toBe("available");
    expect(await quantity(slug)).toBeGreaterThanOrEqual(0);
    // Running it again changes nothing.
    await restockDemo(db);
    const again = await restockDemo(db);
    expect(again).toEqual({ relisted: 0, lapsedHolds: 0, removedOrders: 0 });
  });

  it("keeps live holds and recent orders through a restock, and drops orders older than a day", async () => {
    const now = new Date();
    const old = await startCheckout(db, ["kasavu-gold-classic"], buyer(1), new Date(now.getTime() - 30 * 3_600_000));
    const live = await startCheckout(db, [slug], buyer(2), now);
    const r = await restockDemo(db, now);
    expect(r.removedOrders).toBe(1);
    expect((await db.query("SELECT 1 FROM orders WHERE id = $1", [old.orderId])).rowCount).toBe(0);
    expect((await availability(db, [slug], now))[slug]).toBe("held");
    expect((await pay(db, live.orderId, TEST_CARDS.success, now)).status).toBe("paid");
  });
});
