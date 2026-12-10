import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Stock for one-of-a-kind pieces. `quantity` is 1 while a saree is on sale and
 * 0 once it has sold; the CHECK means no bug can ever take it below zero.
 */
export const stock = pgTable(
  "stock",
  {
    slug: text("slug").primaryKey(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [check("stock_quantity_not_negative", sql`${t.quantity} >= 0`)],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey(),
    number: text("number").notNull().unique(),
    status: text("status").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    items: jsonb("items").notNull(),
    subtotalPaise: integer("subtotal_paise").notNull(),
    shippingPaise: integer("shipping_paise").notNull(),
    totalPaise: integer("total_paise").notNull(),
    paymentRef: text("payment_ref"),
  },
  (t) => [
    check("orders_status_known", sql`${t.status} in ('awaiting_payment', 'paid', 'expired')`),
    index("orders_created_at_idx").on(t.createdAt),
  ],
);

/**
 * At most one hold per piece: the slug is the primary key. A new checkout can
 * only take over a hold row once it has expired (see `startCheckout`), so two
 * live holds on the same saree cannot exist, whatever the application does.
 */
export const holds = pgTable(
  "holds",
  {
    slug: text("slug")
      .primaryKey()
      .references(() => stock.slug),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("holds_order_id_idx").on(t.orderId)],
);
