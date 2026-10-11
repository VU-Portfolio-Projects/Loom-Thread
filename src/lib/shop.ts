import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { SAREES, sareeBySlug } from "./catalog";
import { deliveryEstimate } from "./delivery";
export { deliveryEstimate };

const sqlite = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");

/**
 * Every saree is one of a kind, so two people can't both buy it. Starting
 * checkout puts a 10-minute hold on each piece; a hold stops anyone else
 * checking out with it, and lapses on its own if payment never happens.
 */
export const HOLD_MINUTES = 10;
export const FREE_SHIPPING_PAISE = 5_000_00;
export const SHIPPING_PAISE = 150_00;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS stock (slug TEXT PRIMARY KEY, quantity INTEGER NOT NULL CHECK (quantity >= 0));
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('awaiting_payment','paid','expired')),
  created_at TEXT NOT NULL,
  hold_expires_at TEXT NOT NULL,
  paid_at TEXT,
  name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
  address TEXT NOT NULL, city TEXT NOT NULL, state TEXT NOT NULL, pincode TEXT NOT NULL,
  items TEXT NOT NULL,
  subtotal_paise INTEGER NOT NULL, shipping_paise INTEGER NOT NULL, total_paise INTEGER NOT NULL,
  payment_ref TEXT
);
CREATE TABLE IF NOT EXISTS holds (
  slug TEXT NOT NULL,
  order_id TEXT NOT NULL REFERENCES orders(id),
  expires_at TEXT NOT NULL,
  PRIMARY KEY (slug, order_id)
);
`;

// Pieces that are already sold in the demo, so "Sold" states are visible.
const SOLD_AT_START = new Set(["paithani-purple-peacock", "kota-doria-lemon-checks"]);

export type Db = DatabaseSync;
let shared: Db | null = null;

export function openShopDb(path: string, seed = true): Db {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new sqlite.DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA);
  if (seed) {
    const ins = db.prepare("INSERT OR IGNORE INTO stock (slug, quantity) VALUES (?, ?)");
    for (const s of SAREES) ins.run(s.slug, SOLD_AT_START.has(s.slug) ? 0 : 1);
  }
  return db;
}

export function shopDb(): Db {
  shared ??= openShopDb(process.env.SHOP_DB ?? join(process.cwd(), "data", "shop.db"));
  return shared;
}

function tx<T>(db: Db, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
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

/** Available = in stock and not held by someone else's checkout. */
export function availability(db: Db, slugs: string[], now = new Date(), exceptOrder?: string): Record<string, "available" | "held" | "sold"> {
  const out: Record<string, "available" | "held" | "sold"> = {};
  const stock = db.prepare("SELECT quantity FROM stock WHERE slug = ?");
  const held = db.prepare("SELECT COUNT(*) AS n FROM holds WHERE slug = ? AND expires_at > ? AND order_id IS NOT ?");
  for (const slug of slugs) {
    const q = (stock.get(slug) as { quantity: number } | undefined)?.quantity ?? 0;
    if (q <= 0) out[slug] = "sold";
    else out[slug] = (held.get(slug, now.toISOString(), exceptOrder ?? null) as { n: number }).n >= q ? "held" : "available";
  }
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

/**
 * Starts checkout: prices come from the catalogue (never from the browser),
 * every piece must be available, and each gets a hold until payment.
 */
export function startCheckout(db: Db, slugs: string[], customer: unknown, now = new Date()) {
  const unique = [...new Set(slugs)];
  if (unique.length === 0) throw new ShopError(400, "empty_bag", "Your bag is empty.");
  if (unique.length > 10) throw new ShopError(400, "too_many", "You can check out up to 10 pieces at a time.");
  const items = unique.map((slug) => {
    const s = sareeBySlug(slug);
    if (!s) throw new ShopError(400, "unknown_item", "Something in your bag is no longer in our catalogue.");
    return { slug, name: s.name, pricePaise: s.pricePaise };
  });
  const parsed = Customer.safeParse(customer);
  if (!parsed.success) {
    throw new ShopError(
      400,
      "invalid_details",
      "Some details need fixing.",
      Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])),
    );
  }
  const c = parsed.data;
  return tx(db, () => {
    const avail = availability(db, unique, now);
    const gone = unique.filter((s) => avail[s] !== "available");
    if (gone.length) {
      throw new ShopError(409, "unavailable", gone.length === 1 ? "One piece in your bag has just been sold or is in someone else's checkout." : "Some pieces in your bag have just been sold or are in someone else's checkout.", { slugs: gone, status: avail });
    }
    const subtotal = items.reduce((a, i) => a + i.pricePaise, 0);
    const shipping = shippingFor(subtotal);
    const id = randomUUID();
    const number = `LT-${now.getUTCFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const expires = new Date(now.getTime() + HOLD_MINUTES * 60_000).toISOString();
    db.prepare(
      `INSERT INTO orders (id, number, status, created_at, hold_expires_at, name, email, phone, address, city, state, pincode, items, subtotal_paise, shipping_paise, total_paise)
       VALUES (?, ?, 'awaiting_payment', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(id, number, now.toISOString(), expires, c.name, c.email, c.phone, c.address, c.city, c.state, c.pincode, JSON.stringify(items), subtotal, shipping, subtotal + shipping);
    const hold = db.prepare("INSERT INTO holds (slug, order_id, expires_at) VALUES (?, ?, ?)");
    for (const i of items) hold.run(i.slug, id, expires);
    return { orderId: id, number, items, subtotalPaise: subtotal, shippingPaise: shipping, totalPaise: subtotal + shipping, holdExpiresAt: expires };
  });
}

/**
 * Test-mode payment gateway. Card 4111 1111 1111 1111 succeeds, 4000 0000
 * 0000 0002 is declined. A real store would hand off to Razorpay or similar
 * and confirm on its webhook; the stock logic around it would be the same.
 */
export const TEST_CARDS = { success: "4111111111111111", declined: "4000000000000002" };

export function pay(db: Db, orderId: string, card: string, now = new Date()) {
  // Expiry is recorded in its own transaction, so it sticks even though we then refuse the payment.
  const expired = tx(db, () => {
    const o = db.prepare("SELECT status, hold_expires_at FROM orders WHERE id = ?").get(orderId) as { status: string; hold_expires_at: string } | undefined;
    if (!o || o.status === "paid") return false;
    if (o.status === "expired" || o.hold_expires_at <= now.toISOString()) {
      db.prepare("UPDATE orders SET status = 'expired' WHERE id = ?").run(orderId);
      db.prepare("DELETE FROM holds WHERE order_id = ?").run(orderId);
      return true;
    }
    return false;
  });
  if (expired) throw new ShopError(410, "hold_expired", `Your ${HOLD_MINUTES}-minute hold ran out, so the pieces went back on sale. Go back to your bag to try again.`);
  return tx(db, () => {
    const o = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as Record<string, string | number> | undefined;
    if (!o) throw new ShopError(404, "not_found", "We couldn't find that order.");
    if (o.status === "paid") return { status: "paid" as const, number: String(o.number), replayed: true };
    const digits = card.replace(/\D/g, "");
    if (digits === TEST_CARDS.declined) throw new ShopError(402, "declined", "Your bank declined this payment. Nothing was charged. Try another card.");
    if (digits !== TEST_CARDS.success) throw new ShopError(402, "test_mode", "This shop is in test mode. Use the test card 4111 1111 1111 1111.");
    const items = JSON.parse(String(o.items)) as Array<{ slug: string }>;
    const dec = db.prepare("UPDATE stock SET quantity = quantity - 1 WHERE slug = ? AND quantity > 0");
    for (const i of items) {
      // The hold guarantees this, but the CHECK constraint and the WHERE make it impossible to oversell regardless.
      if (dec.run(i.slug).changes !== 1) throw new ShopError(409, "oversold", "One of these pieces sold out. You have not been charged.");
    }
    db.prepare("DELETE FROM holds WHERE order_id = ?").run(orderId);
    db.prepare("UPDATE orders SET status = 'paid', paid_at = ?, payment_ref = ? WHERE id = ?").run(now.toISOString(), `test_${randomBytes(6).toString("hex")}`, orderId);
    return { status: "paid" as const, number: String(o.number), replayed: false };
  });
}

/** What the confirmation page may show. No phone, email or street address. */
export function publicOrder(db: Db, id: string) {
  const o = db.prepare("SELECT number, status, created_at, hold_expires_at, name, city, pincode, items, subtotal_paise, shipping_paise, total_paise FROM orders WHERE id = ?").get(id) as
    | Record<string, string | number>
    | undefined;
  if (!o) return null;
  return {
    number: String(o.number),
    status: String(o.status),
    createdAt: String(o.created_at),
    holdExpiresAt: String(o.hold_expires_at),
    firstName: String(o.name).split(" ")[0],
    city: String(o.city),
    delivery: deliveryEstimate(String(o.pincode)),
    items: JSON.parse(String(o.items)) as Array<{ slug: string; name: string; pricePaise: number }>,
    subtotalPaise: Number(o.subtotal_paise),
    shippingPaise: Number(o.shipping_paise),
    totalPaise: Number(o.total_paise),
  };
}
