"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAvailability, useBag } from "@/components/Bag";
import { SareeArt } from "@/components/SareeArt";
import { SAREES, weaveById } from "@/lib/catalog";
import { deliveryEstimate } from "@/lib/delivery";
import { rupees } from "@/lib/filters";

const HOLD_MS = 10 * 60_000;

const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];
const FREE_SHIPPING = 5_000_00;
const SHIPPING = 150_00;

type Step = "bag" | "details" | "pay";
interface Hold {
  orderId: string;
  number: string;
  totalPaise: number;
  holdExpiresAt: string;
}

export default function BagPage() {
  const bag = useBag();
  const items = useMemo(() => bag.slugs.map((s) => SAREES.find((x) => x.slug === s)).filter((x) => x != null), [bag.slugs]);
  const status = useAvailability(bag.slugs);
  const unavailable = items.filter((s) => status[s.slug] && status[s.slug] !== "available");
  const buyable = items.filter((s) => !unavailable.includes(s));
  const subtotal = buyable.reduce((a, s) => a + s.pricePaise, 0);
  const shipping = subtotal >= FREE_SHIPPING || subtotal === 0 ? 0 : SHIPPING;

  const [step, setStep] = useState<Step>("bag");
  const [hold, setHold] = useState<Hold | null>(null);

  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    document.title = step === "pay" ? "Payment | Loom & Thread" : "Your bag | Loom & Thread";
    // Each step starts at the top, with focus on its heading, so phone and screen-reader users land in the right place.
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, [step]);

  if (!bag.ready)
    return (
      <div className="wrap page" aria-busy="true">
        <h1 className="display">Your bag</h1>
        <div className="skeleton" aria-hidden>
          <div />
          <div />
        </div>
      </div>
    );

  if (items.length === 0 && step !== "pay") {
    return (
      <div className="wrap page">
        <h1 className="display">Your bag is empty</h1>
        <p style={{ maxWidth: "48ch" }}>Every saree here is the only one of its kind, so if you see one you love, add it before someone else does.</p>
        <Link className="btn" href="/sarees">
          Browse sarees
        </Link>
      </div>
    );
  }

  return (
    <div className="wrap page">
      <h1 className="display" ref={heading} tabIndex={-1} style={{ outline: "none" }}>{step === "bag" ? "Your bag" : step === "details" ? "Delivery details" : "Payment"}</h1>
      <ol className="steps" aria-label="Checkout steps">
        {(["bag", "details", "pay"] as const).map((k, i) => {
          const at = ["bag", "details", "pay"].indexOf(step);
          return (
            <li key={k} aria-current={step === k ? "step" : undefined} data-state={i < at ? "done" : i === at ? "current" : "todo"}>
              {k === "bag" ? "Bag" : k === "details" ? "Delivery" : "Payment"}
            </li>
          );
        })}
      </ol>
      <div className="two">
        <div>
          {step === "bag" && (
            <>
              {unavailable.length > 0 && (
                <div className="alert" role="alert">
                  <b>{unavailable.length === 1 ? "One piece is no longer available" : `${unavailable.length} pieces are no longer available`}</b>
                  Each saree is one of a kind. It's been left out of your total; remove it to tidy your bag.
                </div>
              )}
              {items.map((s) => {
                const st = status[s.slug];
                return (
                  <div className="line" key={s.slug}>
                    <Link className="art" href={`/sarees/${s.slug}`} aria-hidden tabIndex={-1}>
                      <SareeArt pattern={s.pattern} id={`bag-${s.slug}`} label="" />
                    </Link>
                    <div>
                      <Link className="name" href={`/sarees/${s.slug}`}>
                        {s.name}
                      </Link>
                      <div className="meta">
                        {weaveById(s.weave).name}, woven by {s.weaver}
                      </div>
                      {st === "sold" && <span className="tag tag-sold" style={{ marginTop: 6 }}>Sold to someone else</span>}
                      {st === "held" && <span className="tag tag-held" style={{ marginTop: 6 }}>In someone else's checkout</span>}
                      <div>
                        <button className="textlink" onClick={() => bag.remove(s.slug)} style={{ fontSize: 14, marginTop: 6 }}>
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className={`amount${st && st !== "available" ? " struck" : ""}`}>{rupees(s.pricePaise)}</div>
                  </div>
                );
              })}
            </>
          )}
          {step === "details" && (
            <Details
              slugs={buyable.map((s) => s.slug)}
              onBack={() => setStep("bag")}
              onHeld={(h) => {
                setHold(h);
                setStep("pay");
              }}
            />
          )}
          {step === "pay" && hold && <Pay hold={hold} onDone={() => bag.clear()} onExpired={() => { setHold(null); setStep("bag"); }} />}
        </div>
        <aside className="summary" aria-label="Order summary">
          <div className="row">
            <span>
              {buyable.length} {buyable.length === 1 ? "saree" : "sarees"}
            </span>
            <span>{rupees(subtotal)}</span>
          </div>
          <div className="row">
            <span>Shipping</span>
            <span>{shipping ? rupees(shipping) : "Free"}</span>
          </div>
          {shipping > 0 && <div className="note">Add {rupees(FREE_SHIPPING - subtotal)} more for free shipping.</div>}
          <div className="row total">
            <span>Total</span>
            <span>{rupees(subtotal + shipping)}</span>
          </div>
          <div className="note">Prices include GST.</div>
          {step === "bag" && (
            <button className="btn btn-block" disabled={buyable.length === 0} onClick={() => setStep("details")}>
              Continue to delivery
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}

const EMPTY = { name: "", email: "", phone: "", address: "", city: "", state: "", pincode: "" };

function Details({ slugs, onBack, onHeld }: { slugs: string[]; onBack: () => void; onHeld: (h: Hold) => void }) {
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const est = deliveryEstimate(v.pincode);

  const field = (key: keyof typeof EMPTY, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <div className="field">
      <label htmlFor={key}>{label}</label>
      <input
        id={key}
        name={key}
        value={v[key]}
        onChange={(e) => setV({ ...v, [key]: e.target.value })}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `${key}-err` : hint ? `${key}-hint` : undefined}
        {...props}
      />
      {errors[key] ? (
        <span className="err" id={`${key}-err`}>
          {errors[key]}
        </span>
      ) : hint ? (
        <span className="hint" id={`${key}-hint`}>
          {hint}
        </span>
      ) : null}
    </div>
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slugs, customer: v }) });
      const body = await res.json();
      if (res.ok) return onHeld(body as Hold);
      if (body.error?.code === "invalid_details") {
        setErrors(body.error.detail ?? {});
        const first = Object.keys(body.error.detail ?? {})[0];
        if (first) document.getElementById(first)?.focus();
      } else {
        setProblem(body.error?.message ?? "Something went wrong. Try again.");
      }
    } catch {
      setProblem("We couldn't reach the shop. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      {problem && (
        <div className="alert" role="alert">
          <b>{problem}</b>
          <button type="button" className="textlink" onClick={onBack}>
            Back to your bag
          </button>
        </div>
      )}
      {field("name", "Full name", { autoComplete: "name" })}
      <div className="row2">
        {field("email", "Email", { type: "email", autoComplete: "email" }, "For your receipt and tracking link.")}
        {field("phone", "Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel" }, "The courier calls this number.")}
      </div>
      {field("address", "House number and street", { autoComplete: "street-address" })}
      <div className="row2">
        {field("pincode", "PIN code", { inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" }, est ? `Delivery in about ${est.minDays}–${est.maxDays} days after dispatch.` : undefined)}
        {field("city", "City", { autoComplete: "address-level2" })}
      </div>
      <div className="field">
        <label htmlFor="state">State</label>
        <select id="state" value={v.state} onChange={(e) => setV({ ...v, state: e.target.value })} aria-invalid={errors.state ? true : undefined} autoComplete="address-level1">
          <option value="">Choose a state</option>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {errors.state && <span className="err">{errors.state}</span>}
      </div>
      <div className="actions">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Holding your pieces…" : "Continue to payment"}
        </button>
        <button type="button" className="textlink" onClick={onBack}>
          Back to bag
        </button>
      </div>
      <p className="note" style={{ margin: 0 }}>
        When you continue, we hold your pieces for 10 minutes so nobody else can buy them while you pay.
      </p>
    </form>
  );
}

function Pay({ hold, onDone, onExpired }: { hold: Hold; onDone: () => void; onExpired: () => void }) {
  const [card, setCard] = useState("");
  const [left, setLeft] = useState(() => Date.parse(hold.holdExpiresAt) - Date.now());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => setLeft(Date.parse(hold.holdExpiresAt) - Date.now()), 1000);
    return () => clearInterval(t);
  }, [hold.holdExpiresAt]);
  const expired = left <= 0;
  const mm = Math.max(0, Math.floor(left / 60_000));
  const ss = String(Math.max(0, Math.floor((left % 60_000) / 1000))).padStart(2, "0");
  // The ticking clock is silent for screen readers; they hear it at 2 minutes, 1 minute and 30 seconds instead.
  const [announce, setAnnounce] = useState("");
  const said = useRef(new Set<number>());
  useEffect(() => {
    for (const mark of [120_000, 60_000, 30_000]) {
      if (left <= mark && left > mark - 5_000 && !said.current.has(mark)) {
        said.current.add(mark);
        setAnnounce(mark >= 60_000 ? `${mark / 60_000} minute${mark === 60_000 ? "" : "s"} left on your hold.` : "30 seconds left on your hold.");
      }
    }
  }, [left]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: hold.orderId, card }) });
      const body = await res.json();
      if (res.ok) {
        onDone();
        router.push(`/order/${hold.orderId}`);
        return;
      }
      setError(body.error?.message ?? "Payment didn't go through. Nothing was charged.");
    } catch {
      setError("We couldn't reach the payment service. Nothing was charged; try again.");
    } finally {
      setBusy(false);
    }
  };

  if (expired) {
    return (
      <div className="alert" role="alert">
        <b>Your hold ran out</b>
        The pieces went back on sale. If they're still available, you can check out again from your bag.
        <div style={{ marginTop: 10 }}>
          <button className="btn btn-line" onClick={onExpired}>
            Back to your bag
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className={`alert info hold${left < 120_000 ? " low" : ""}`}>
        <b>
          Your pieces are held for <span className="timer" data-testid="hold-timer">{mm}:{ss}</span>
        </b>
        <div className="thread" aria-hidden>
          <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / HOLD_MS))})` }} />
        </div>
        <span>Order {hold.number}. Nobody else can buy them while you pay.</span>
        <span className="vh" aria-live="polite">
          {announce}
        </span>
      </div>
      {error && (
        <div className="alert" role="alert">
          <b>{error}</b>
        </div>
      )}
      <div className="field">
        <label htmlFor="card">Card number</label>
        <input id="card" inputMode="numeric" autoComplete="cc-number" value={card} onChange={(e) => setCard(e.target.value.replace(/[^\d ]/g, "").slice(0, 23))} placeholder="1234 5678 9012 3456" />
      </div>
      <div className="testcard">
        This shop runs in test mode. Use <code>4111 1111 1111 1111</code> to pay, or <code>4000 0000 0000 0002</code> to see a declined payment. No real money moves.
      </div>
      <button className="btn" type="submit" disabled={busy}>
        {busy ? "Paying…" : `Pay ${rupees(hold.totalPaise)}`}
      </button>
    </form>
  );
}
