import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SareeArt } from "@/components/SareeArt";
import { sareeBySlug } from "@/lib/catalog";
import { rupees } from "@/lib/filters";
import { shopDb } from "@/lib/db";
import { ORDER_RETENTION_HOURS, publicOrder } from "@/lib/shop";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const o = await publicOrder(shopDb(), (await params).id);
  if (!o) notFound();
  const paid = o.status === "paid";
  return (
    <div className="wrap page">
      <h1 className="display">{paid ? `Thank you, ${o.firstName}.` : "This order wasn't completed"}</h1>
      {paid ? (
        <div className="alert ok" role="status">
          <b>Order {o.number} is confirmed.</b>
          We'll ship it from Hyderabad within two days{o.delivery ? `, and it should reach ${o.city} ${o.delivery.minDays}–${o.delivery.maxDays} days after that` : ""}. 
        </div>
      ) : (
        <div className="alert" role="status">
          <b>Order {o.number} wasn't paid for.</b>
          {o.status === "expired" ? "The hold ran out and the pieces went back on sale." : "Payment is still pending."} You haven't been charged.
        </div>
      )}
      <div className="two">
        <div>
          {o.items.map((i) => {
            const s = sareeBySlug(i.slug);
            return (
              <div className="line" key={i.slug}>
                <div className="art">{s && <SareeArt pattern={s.pattern} id={`ord-${i.slug}`} label="" />}</div>
                <div>
                  <div className="name">{i.name}</div>
                  {s && <div className="meta">Woven by {s.weaver} over {s.daysToWeave} days</div>}
                </div>
                <div className="amount">{rupees(i.pricePaise)}</div>
              </div>
            );
          })}
        </div>
        <aside className="summary">
          <div className="row">
            <span>Subtotal</span>
            <span>{rupees(o.subtotalPaise)}</span>
          </div>
          <div className="row">
            <span>Shipping</span>
            <span>{o.shippingPaise ? rupees(o.shippingPaise) : "Free"}</span>
          </div>
          <div className="row total">
            <span>{paid ? "Paid" : "Total"}</span>
            <span>{rupees(o.totalPaise)}</span>
          </div>
          <p className="note" style={{ margin: 0 }}>
            This was a demo purchase. {paid ? "Your saree is off the rack for everyone until 3:00 IST tonight, when the demo shop restocks so the next visitor can try. " : ""}This page and
            the details you typed are deleted within {ORDER_RETENTION_HOURS * 2} hours.
          </p>
          <Link className="btn btn-line btn-block" href="/sarees">
            Keep browsing
          </Link>
        </aside>
      </div>
    </div>
  );
}
