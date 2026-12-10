import { describe, expect, it } from "vitest";
import { HOLD_MINUTES, ShopError, TEST_CARDS, availability, pay, publicOrder, startCheckout } from "@/lib/shop";
import { testDb } from "./db";

export const customer = { name: "Ananya Iyer", email: "ananya@example.com", phone: "+91 98450 12345", address: "12, 4th Cross, Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038" };
const T0 = new Date("2026-10-08T06:00:00Z");
const later = (min: number) => new Date(T0.getTime() + min * 60_000);
const db = testDb(5);

const err = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as ShopError;
  }
  throw new Error("expected an error");
};

describe("one-of-a-kind checkout", () => {
  const slug = "kanjivaram-vermilion-temple";

  it("holds a piece so nobody else can check out with it", async () => {
    await startCheckout(db, [slug], customer, T0);
    expect((await availability(db, [slug], later(1)))[slug]).toBe("held");
    const e = await err(startCheckout(db, [slug], { ...customer, email: "someone@else.com" }, later(1)));
    expect(e.code).toBe("unavailable");
    expect(e.status).toBe(409);
  });

  it("releases the hold if payment never happens", async () => {
    await startCheckout(db, [slug], customer, T0);
    expect((await availability(db, [slug], later(HOLD_MINUTES + 1)))[slug]).toBe("available");
    await expect(startCheckout(db, [slug], customer, later(HOLD_MINUTES + 1))).resolves.toBeTruthy();
  });

  it("refuses payment after the hold ran out, and records it as expired", async () => {
    const o = await startCheckout(db, [slug], customer, T0);
    expect((await err(pay(db, o.orderId, TEST_CARDS.success, later(HOLD_MINUTES + 1)))).code).toBe("hold_expired");
    expect((await publicOrder(db, o.orderId))!.status).toBe("expired");
  });

  it("refuses payment once someone else has taken over a lapsed hold", async () => {
    const first = await startCheckout(db, [slug], customer, T0);
    await startCheckout(db, [slug], { ...customer, email: "second@example.com" }, later(HOLD_MINUTES + 1));
    expect((await err(pay(db, first.orderId, TEST_CARDS.success, later(HOLD_MINUTES + 2)))).code).toBe("hold_expired");
  });

  it("sells the piece exactly once", async () => {
    const o = await startCheckout(db, [slug], customer, T0);
    expect(await pay(db, o.orderId, "4111 1111 1111 1111", later(2))).toMatchObject({ status: "paid", replayed: false });
    // Paying again (a double-click, a retry) is harmless.
    expect(await pay(db, o.orderId, TEST_CARDS.success, later(3))).toMatchObject({ status: "paid", replayed: true });
    expect((await availability(db, [slug], later(4)))[slug]).toBe("sold");
    expect((await err(startCheckout(db, [slug], customer, later(30)))).code).toBe("unavailable");
  });

  it("leaves the hold in place after a declined card, so the customer can retry", async () => {
    const o = await startCheckout(db, [slug], customer, T0);
    expect((await err(pay(db, o.orderId, TEST_CARDS.declined, later(1)))).code).toBe("declined");
    expect((await availability(db, [slug], later(2)))[slug]).toBe("held");
    expect((await pay(db, o.orderId, TEST_CARDS.success, later(3))).status).toBe("paid");
  });

  it("takes prices from the catalogue and adds shipping under ₹5,000", async () => {
    const cheap = await startCheckout(db, ["mangalagiri-brick-checks"], customer, T0);
    expect(cheap).toMatchObject({ subtotalPaise: 2_900_00, shippingPaise: 150_00, totalPaise: 3_050_00 });
    const dear = await startCheckout(db, ["chanderi-mint-gold-butis"], customer, T0);
    expect(dear.shippingPaise).toBe(0);
  });

  it("explains every invalid field at once", async () => {
    const e = await err(startCheckout(db, [slug], { ...customer, phone: "12345", pincode: "012345", email: "nope" }, T0));
    expect(e.code).toBe("invalid_details");
    expect(Object.keys(e.detail as object).sort()).toEqual(["email", "phone", "pincode"]);
  });

  it("normalises Indian phone numbers", async () => {
    const o = await startCheckout(db, [slug], { ...customer, phone: "098450-12345" }, T0);
    expect(o.orderId).toBeTruthy();
  });

  it("starts with some pieces already sold", async () => {
    expect((await availability(db, ["paithani-purple-peacock"]))["paithani-purple-peacock"]).toBe("sold");
  });

  it("never shows contact details on the public order page", async () => {
    const o = await startCheckout(db, [slug], customer, T0);
    const p = JSON.stringify(await publicOrder(db, o.orderId));
    expect(p).not.toContain("ananya@example.com");
    expect(p).not.toContain("98450");
    expect(p).not.toContain("Indiranagar");
  });

  it("treats unknown or malformed order ids as not found", async () => {
    expect(await publicOrder(db, "not-a-uuid")).toBeNull();
    expect((await err(pay(db, "not-a-uuid", TEST_CARDS.success))).code).toBe("not_found");
    expect((await err(pay(db, "00000000-0000-4000-8000-000000000000", TEST_CARDS.success))).code).toBe("not_found");
  });

  it("ignores slugs it doesn't know when reporting stock", async () => {
    expect(await availability(db, ["polyester-special", slug])).toEqual({ [slug]: "available" });
  });
});
