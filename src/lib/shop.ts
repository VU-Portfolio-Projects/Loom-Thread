import { randomBytes, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { SAREES, sareeBySlug } from "./catalog";
import { deliveryEstimate } from "./delivery";
export { deliveryEstimate };

/**
 * Every saree is one of a kind, so two people can't both buy it. Starting
 * checkout puts a 10-minute hold on each piece; a hold stops anyone else
 * checking out with it, and lapses on its own if payment never happens.
 *
 * Correctness under concurrency rests on Postgres, not on the app:
 * - `holds.slug` is a primary key, so a piece has at most one hold row, and a
 *   new checkout may only take that row over once it has expired.
 * - `stock.quantity` has a CHECK (>= 0) and is decremented with
 *   `WHERE quantity > 0`, so a piece can be sold once and only once.
 * - Writers lock rows in one order (stock, then holds, by slug) so concurrent
 *   checkouts, payments and the nightly restock cannot deadlock each other.
 */
export const HOLD_MINUTES = 10;
export const FREE_SHIPPING_PAISE = 5_000_00;
export const SHIPPING_PAISE = 150_00;

/** Pieces that are already sold when the demo opens (and after each restock), so "Sold" is visible. */
export const SOLD_AT_START = new Set(["paithani-purple-peacock", "kota-doria-lemon-checks"]);

export type Db = Pool;
export type Status = "available" | "held" | "sold";

async function tx<T>(db: Db, fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

export class ShopError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly detail?: unknown,
  ) {
    super(message);
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isKnown = (slug: string) => sareeBySlug(slug) !== undefined;

/** Available = in stock and not held by someone else's checkout. */
export async function availability(db: Db | PoolClient, slugs: string[], now = new Date(), exceptOrder?: string): Promise<Record<string, Status>> {
  const known = [...new Set(slugs)].filter(isKnown);
  const out: Record<string, Status> = {};
  if (known.length === 0) return out;
  const { rows } = await db.query<{ slug: string; quantity: number; held: boolean }>(
    `SELECT s.slug, s.quantity,
            EXISTS (SELECT 1 FROM holds h WHERE h.slug = s.slug AND h.expires_at > $2 AND h.order_id IS DISTINCT FROM $3::uuid) AS held
       FROM stock s WHERE s.slug = ANY($1::text[])`,
    [known, now, exceptOrder ?? null],
  );
  for (const slug of known) out[slug] = "sold";
  for (const r of rows) out[r.slug] = r.quantity <= 0 ? "sold" : r.held ? "held" : "available";
  return out;
}

export const Customer = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().email("Enter an email address like name@example.com."),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number.")),
  address: z.string().trim().min(8, "Enter your house number and street.").max(200),
  city: z.string().trim().min(2, "Enter your city.").max(60),
  state: z.string().trim().min(2, "Choose your state.").max(60),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "PIN codes are 6 digits and don't start with 0."),
});
export type Customer = z.infer<typeof Customer>;

export function shippingFor(subtotalPaise: number) {
  return subtotalPaise >= FREE_SHIPPING_PAISE ? 0 : SHIPPING_PAISE;
}

function unavailable(slugs: string[], status: Record<string, Status>) {
  return new ShopError(
    409,
    "unavailable",
    slugs.length === 1
      ? "One piece in your bag has just been sold or is in someone else's checkout."
      : "Some pieces in your bag have just been sold or are in someone else's checkout.",
    { slugs, status },
  );
}

/**
 * Starts checkout: prices come from the catalogue (never from the browser),
 * every piece must be available, and each gets a hold until payment.
 */
export async function startCheckout(db: Db, slugs: string[], customer: unknown, now = new Date()) {
  const unique = [...new Set(slugs)].sort();
  if (unique.length === 0) throw new ShopError(400, "empty_bag", "Your bag is empty.");
  if (unique.length > 10) throw new ShopError(400, "too_many", "You can check out up to 10 pieces at a time.");
  const items = unique.map((slug) => {
    const s = sareeBySlug(slug);
    if (!s) throw new ShopError(400, "unknown_item", "Something in your bag is no longer in our catalogue.");
    return { slug, name: s.name, pricePaise: s.pricePaise };
  });
  const parsed = Customer.safeParse(customer);
  if (!parsed.success) {
    throw new ShopError(400, "invalid_details", "Some details need fixing.", Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])));
  }
  const c = parsed.data;
  return tx(db, async (q) => {
    // Lock the pieces' stock rows in slug order: concurrent checkouts for the same saree queue here.
    await q.query("SELECT slug FROM stock WHERE slug = ANY($1::text[]) ORDER BY slug FOR UPDATE", [unique]);
    const status = await availability(q, unique, now);
    const gone = unique.filter((s) => status[s] !== "available");
    if (gone.length) throw unavailable(gone, status);

    const subtotal = items.reduce((a, i) => a + i.pricePaise, 0);
    const shipping = shippingFor(subtotal);
    const id = randomUUID();
    const number = `LT-${now.getUTCFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const expires = new Date(now.getTime() + HOLD_MINUTES * 60_000);
    await q.query(
      `INSERT INTO orders (id, number, status, created_at, hold_expires_at, name, email, phone, address, city, state, pincode, items, subtotal_paise, shipping_paise, total_paise)
       VALUES ($1, $2, 'awaiting_payment', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, $14, $15)`,
      [id, number, now, expires, c.name, c.email, c.phone, c.address, c.city, c.state, c.pincode, JSON.stringify(items), subtotal, shipping, subtotal + shipping],
    );
    // The database's own guard: a hold row can only be taken over once it has expired.
    const held = await q.query(
      `INSERT INTO holds (slug, order_id, expires_at)
       SELECT unnest($1::text[]), $2::uuid, $3
       ON CONFLICT (slug) DO UPDATE SET order_id = EXCLUDED.order_id, expires_at = EXCLUDED.expires_at
       WHERE holds.expires_at <= $4`,
      [unique, id, expires, now],
    );
    if (held.rowCount !== unique.length) throw unavailable(unique, await availability(q, unique, now, id));
    return { orderId: id, number, items, subtotalPaise: subtotal, shippingPaise: shipping, totalPaise: subtotal + shipping, holdExpiresAt: expires.toISOString() };
  });
}

/**
 * Test-mode payment gateway. Card 4111 1111 1111 1111 succeeds, 4000 0000
 * 0000 0002 is declined. A real store would hand off to Razorpay or similar
 * and confirm on its webhook; the stock logic around it would be the same.
 */
export const TEST_CARDS = { success: "4111111111111111", declined: "4000000000000002" };

const expiredError = () => new ShopError(410, "hold_expired", `Your ${HOLD_MINUTES}-minute hold ran out, so the pieces went back on sale. Go back to your bag to try again.`);

export async function pay(db: Db, orderId: string, card: string, now = new Date()) {
  if (!UUID.test(orderId)) throw new ShopError(404, "not_found", "We couldn't find that order.");
  // Expiry is recorded in its own transaction, so it sticks even though we then refuse the payment.
  const expired = await tx(db, async (q) => {
    const { rows } = await q.query<{ status: string; hold_expires_at: Date }>("SELECT status, hold_expires_at FROM orders WHERE id = $1 FOR UPDATE", [orderId]);
    const o = rows[0];
    if (!o || o.status === "paid") return false;
    if (o.status === "expired" || o.hold_expires_at <= now) {
      await q.query("UPDATE orders SET status = 'expired' WHERE id = $1", [orderId]);
      await q.query("DELETE FROM holds WHERE order_id = $1", [orderId]);
      return true;
    }
    return false;
  });
  if (expired) throw expiredError();

  return tx(db, async (q) => {
    const { rows } = await q.query<{ status: string; number: string; items: Array<{ slug: string }> }>("SELECT status, number, items FROM orders WHERE id = $1 FOR UPDATE", [orderId]);
    const o = rows[0];
    if (!o) throw new ShopError(404, "not_found", "We couldn't find that order.");
    // Paying twice (a double-click, a retry, a second tab) returns the first result.
    if (o.status === "paid") return { status: "paid" as const, number: o.number, replayed: true };
    if (o.status === "expired") throw expiredError();
    const digits = card.replace(/\D/g, "");
    if (digits === TEST_CARDS.declined) throw new ShopError(402, "declined", "Your bank declined this payment. Nothing was charged. Try another card.");
    if (digits !== TEST_CARDS.success) throw new ShopError(402, "test_mode", "This shop is in test mode. Use the test card 4111 1111 1111 1111.");

    const slugs = o.items.map((i) => i.slug).sort();
    // Same lock order as checkout: stock rows, then hold rows.
    await q.query("SELECT slug FROM stock WHERE slug = ANY($1::text[]) ORDER BY slug FOR UPDATE", [slugs]);
    const mine = await q.query("SELECT slug FROM holds WHERE order_id = $1 AND expires_at > $2 ORDER BY slug FOR UPDATE", [orderId, now]);
    if (mine.rowCount !== slugs.length) throw expiredError();
    // The hold guarantees this, but the CHECK constraint and the WHERE make overselling impossible regardless.
    const sold = await q.query("UPDATE stock SET quantity = quantity - 1 WHERE slug = ANY($1::text[]) AND quantity > 0", [slugs]);
    if (sold.rowCount !== slugs.length) throw new ShopError(409, "oversold", "One of these pieces sold out. You have not been charged.");
    await q.query("DELETE FROM holds WHERE order_id = $1", [orderId]);
    await q.query("UPDATE orders SET status = 'paid', paid_at = $2, payment_ref = $3 WHERE id = $1", [orderId, now, `test_${randomBytes(6).toString("hex")}`]);
    return { status: "paid" as const, number: o.number, replayed: false };
  });
}

/** What the confirmation page may show. No phone, email or street address. */
export async function publicOrder(db: Db, id: string) {
  if (!UUID.test(id)) return null;
  const { rows } = await db.query<{
    number: string;
    status: string;
    created_at: Date;
    hold_expires_at: Date;
    name: string;
    city: string;
    pincode: string;
    items: Array<{ slug: string; name: string; pricePaise: number }>;
    subtotal_paise: number;
    shipping_paise: number;
    total_paise: number;
  }>("SELECT number, status, created_at, hold_expires_at, name, city, pincode, items, subtotal_paise, shipping_paise, total_paise FROM orders WHERE id = $1", [id]);
  const o = rows[0];
  if (!o) return null;
  return {
    number: o.number,
    status: o.status,
    createdAt: o.created_at.toISOString(),
    holdExpiresAt: o.hold_expires_at.toISOString(),
    firstName: o.name.split(" ")[0],
    city: o.city,
    delivery: deliveryEstimate(o.pincode),
    items: o.items,
    subtotalPaise: o.subtotal_paise,
    shippingPaise: o.shipping_paise,
    totalPaise: o.total_paise,
  };
}

/** How long a demo order (and the personal details typed into it) is kept. */
export const ORDER_RETENTION_HOURS = 24;

/**
 * The nightly demo restock, run by a Vercel schedule at 03:00 India time.
 *
 * Within a day every piece sells exactly once. Overnight the shared demo shop
 * goes back to its opening state: each saree returns to the rack (except the
 * two that start sold), lapsed holds and abandoned checkouts are cleared, and
 * orders older than a day are deleted with the names and addresses visitors
 * typed into them. Live holds are left alone, so someone paying at 03:00 is
 * not interrupted. Safe to run any number of times.
 */
export async function restockDemo(db: Db, now = new Date()) {
  return tx(db, async (q) => {
    await q.query("SELECT slug FROM stock ORDER BY slug FOR UPDATE");
    const slugs = SAREES.map((s) => s.slug);
    const qty = SAREES.map((s) => (SOLD_AT_START.has(s.slug) ? 0 : 1));
    const relisted = await q.query(
      `INSERT INTO stock (slug, quantity) SELECT * FROM unnest($1::text[], $2::int[])
       ON CONFLICT (slug) DO UPDATE SET quantity = EXCLUDED.quantity WHERE stock.quantity IS DISTINCT FROM EXCLUDED.quantity`,
      [slugs, qty],
    );
    const lapsed = await q.query("DELETE FROM holds WHERE expires_at <= $1", [now]);
    await q.query("UPDATE orders SET status = 'expired' WHERE status = 'awaiting_payment' AND hold_expires_at <= $1", [now]);
    const removed = await q.query(
      `DELETE FROM orders o WHERE o.created_at < $1 AND NOT EXISTS (SELECT 1 FROM holds h WHERE h.order_id = o.id)`,
      [new Date(now.getTime() - ORDER_RETENTION_HOURS * 3_600_000)],
    );
    return { relisted: relisted.rowCount ?? 0, lapsedHolds: lapsed.rowCount ?? 0, removedOrders: removed.rowCount ?? 0 };
  });
}
