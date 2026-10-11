import { beforeEach, describe, expect, it } from "vitest";
import { SAREES } from "@/lib/catalog";
import { apply, facetCounts, parseFilters, toQuery } from "@/lib/filters";
import { HOLD_MINUTES, ShopError, TEST_CARDS, availability, deliveryEstimate, openShopDb, pay, publicOrder, startCheckout, type Db } from "@/lib/shop";

const customer = { name: "Ananya Iyer", email: "ananya@example.com", phone: "+91 98450 12345", address: "12, 4th Cross, Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038" };
const T0 = new Date("2026-10-08T06:00:00Z");
const later = (min: number) => new Date(T0.getTime() + min * 60_000);
let db: Db;
beforeEach(() => {
  db = openShopDb(":memory:");
});

const err = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e as ShopError;
  }
  throw new Error("expected an error");
};

describe("one-of-a-kind checkout", () => {
  const slug = "kanjivaram-vermilion-temple";

  it("holds a piece so nobody else can check out with it", () => {
    startCheckout(db, [slug], customer, T0);
    expect(availability(db, [slug], later(1))[slug]).toBe("held");
    const e = err(() => startCheckout(db, [slug], { ...customer, email: "someone@else.com" }, later(1)));
    expect(e.code).toBe("unavailable");
    expect(e.status).toBe(409);
  });

  it("releases the hold if payment never happens", () => {
    startCheckout(db, [slug], customer, T0);
    expect(availability(db, [slug], later(HOLD_MINUTES + 1))[slug]).toBe("available");
    expect(() => startCheckout(db, [slug], customer, later(HOLD_MINUTES + 1))).not.toThrow();
  });

  it("refuses payment after the hold ran out, and records it as expired", () => {
    const o = startCheckout(db, [slug], customer, T0);
    expect(err(() => pay(db, o.orderId, TEST_CARDS.success, later(HOLD_MINUTES + 1))).code).toBe("hold_expired");
    expect(publicOrder(db, o.orderId)!.status).toBe("expired");
  });

  it("sells the piece exactly once", () => {
    const o = startCheckout(db, [slug], customer, T0);
    expect(pay(db, o.orderId, "4111 1111 1111 1111", later(2))).toMatchObject({ status: "paid", replayed: false });
    // Paying again (a double-click, a retry) is harmless.
    expect(pay(db, o.orderId, TEST_CARDS.success, later(3))).toMatchObject({ status: "paid", replayed: true });
    expect(availability(db, [slug], later(4))[slug]).toBe("sold");
    expect(err(() => startCheckout(db, [slug], customer, later(30))).code).toBe("unavailable");
  });

  it("leaves the hold in place after a declined card, so the customer can retry", () => {
    const o = startCheckout(db, [slug], customer, T0);
    expect(err(() => pay(db, o.orderId, TEST_CARDS.declined, later(1))).code).toBe("declined");
    expect(availability(db, [slug], later(2))[slug]).toBe("held");
    expect(pay(db, o.orderId, TEST_CARDS.success, later(3)).status).toBe("paid");
  });

  it("takes prices from the catalogue and adds shipping under ₹5,000", () => {
    const cheap = startCheckout(db, ["mangalagiri-brick-checks"], customer, T0);
    expect(cheap).toMatchObject({ subtotalPaise: 2_900_00, shippingPaise: 150_00, totalPaise: 3_050_00 });
    const dear = startCheckout(db, ["chanderi-mint-gold-butis"], customer, T0);
    expect(dear.shippingPaise).toBe(0);
  });

  it("explains every invalid field at once", () => {
    const e = err(() => startCheckout(db, [slug], { ...customer, phone: "12345", pincode: "012345", email: "nope" }, T0));
    expect(e.code).toBe("invalid_details");
    expect(Object.keys(e.detail as object).sort()).toEqual(["email", "phone", "pincode"]);
  });

  it("normalises Indian phone numbers", () => {
    const o = startCheckout(db, [slug], { ...customer, phone: "098450-12345" }, T0);
    expect(o.orderId).toBeTruthy();
  });

  it("starts with some pieces already sold", () => {
    expect(availability(db, ["paithani-purple-peacock"])["paithani-purple-peacock"]).toBe("sold");
  });

  it("never shows contact details on the public order page", () => {
    const o = startCheckout(db, [slug], customer, T0);
    const p = JSON.stringify(publicOrder(db, o.orderId));
    expect(p).not.toContain("ananya@example.com");
    expect(p).not.toContain("98450");
    expect(p).not.toContain("Indiranagar");
  });
});

describe("filters", () => {
  it("ORs within a facet and ANDs across facets", () => {
    const f = parseFilters(new URLSearchParams("weave=kanjivaram,banarasi&colour=Red"));
    expect(apply(SAREES, f).map((s) => s.slug)).toEqual(["kanjivaram-vermilion-temple"]);
  });
  it("drops values it doesn't recognise", () => {
    const f = parseFilters(new URLSearchParams("weave=polyester&fabric=Nylon&max=999&sort=random"));
    expect(toQuery(f)).toBe("");
  });
  it("round-trips through the URL", () => {
    const q = "weave=jamdani&fabric=Cotton&occasion=Festive&max=20000&sort=price-asc";
    expect(toQuery(parseFilters(new URLSearchParams(q)))).toBe(q);
  });
  it("counts what each option would give, so dead ends can be disabled", () => {
    const c = facetCounts(SAREES, parseFilters(new URLSearchParams("fabric=Cotton")));
    expect(c.weave.kanjivaram).toBe(0);
    expect(c.weave.jamdani).toBe(2);
  });
  it("sorts by price", () => {
    const r = apply(SAREES, parseFilters(new URLSearchParams("sort=price-asc")));
    expect(r[0]!.pricePaise).toBeLessThanOrEqual(r[1]!.pricePaise);
  });
});

describe("delivery estimates", () => {
  it("is quickest near Hyderabad and slowest to the east", () => {
    expect(deliveryEstimate("500001")).toEqual({ minDays: 2, maxDays: 3 });
    expect(deliveryEstimate("781001")!.maxDays).toBeGreaterThan(deliveryEstimate("110001")!.maxDays);
    expect(deliveryEstimate("012345")).toBeNull();
  });
});
