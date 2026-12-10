"use client";

import Link from "next/link";
import { useState } from "react";
import { deliveryEstimate } from "@/lib/delivery";
import { useAvailability, useBag } from "./Bag";

export function BuyBox({ slug }: { slug: string }) {
  const status = useAvailability([slug])[slug];
  const bag = useBag();
  const inBag = bag.has(slug);
  const [pin, setPin] = useState("");
  const [estimate, setEstimate] = useState<string | null>(null);

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    const est = deliveryEstimate(pin.trim());
    if (!est) return setEstimate("PIN codes are 6 digits and don't start with 0.");
    const d = (n: number) => new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date(Date.now() + n * 86_400_000));
    setEstimate(`Arrives between ${d(est.minDays + 2)} and ${d(est.maxDays + 2)} if you order today.`);
  };

  return (
    <div>
      {status === "sold" ? (
        <div className="unique sold" role="status">
          <div>
            <b>Sold</b>
            <span>This piece has found its home. Handloom isn't repeated exactly, but the same weaver may have something similar.</span>
          </div>
        </div>
      ) : status === "held" ? (
        <div className="unique held" role="status">
          <div>
            <b>Someone is checking out with this one</b>
            <span>They have 10 minutes. If they don't finish, it comes back here.</span>
          </div>
        </div>
      ) : (
        <div className="unique">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v10" />
          </svg>
          <div>
            <b>One of a kind</b>
            <span>There's only this piece. When it sells, it's gone.</span>
          </div>
        </div>
      )}
      {inBag ? (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn" href="/bag">
            In your bag: check out
          </Link>
          <button className="btn btn-line" onClick={() => bag.remove(slug)}>
            Remove
          </button>
        </div>
      ) : (
        <button className="btn btn-block" disabled={status === "sold" || status === "held" || !bag.ready} onClick={() => bag.add(slug)}>
          {status === "sold" ? "Sold" : status === "held" ? "Unavailable right now" : "Add to bag"}
        </button>
      )}
      <div className="pin">
        <form onSubmit={check}>
          <label className="vh" htmlFor="pin">
            Your PIN code
          </label>
          <input id="pin" inputMode="numeric" maxLength={6} placeholder="PIN code" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
          <button className="btn btn-line" type="submit" style={{ minHeight: 46 }}>
            Check delivery
          </button>
        </form>
        <p aria-live="polite">{estimate}</p>
      </div>
    </div>
  );
}
