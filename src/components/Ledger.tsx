"use client";

import { SAREES } from "@/lib/catalog";
import { useAvailability } from "./Bag";

const ALL = SAREES.map((s) => s.slug);

/** Live stock across the whole shop: the one-of-a-kind story in three numbers. */
export function Ledger() {
  const status = useAvailability(ALL);
  const loaded = Object.keys(status).length > 0;
  const count = (k: "available" | "held" | "sold") => (loaded ? ALL.filter((s) => status[s] === k).length : "–");
  return (
    <section className="ledger" aria-label="Stock right now">
      <div className="wrap">
        <dl aria-busy={!loaded}>
          <div>
            <dt>on the rack</dt>
            <dd data-testid="ledger-available">{count("available")}</dd>
          </div>
          <div>
            <dt>in someone's bag</dt>
            <dd data-testid="ledger-held">{count("held")}</dd>
          </div>
          <div>
            <dt>sold</dt>
            <dd data-testid="ledger-sold">{count("sold")}</dd>
          </div>
        </dl>
        <p>One of each, so every number here is a single saree.</p>
      </div>
    </section>
  );
}
