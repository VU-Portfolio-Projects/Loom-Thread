"use client";

import type { Saree } from "@/lib/catalog";
import { weaveById } from "@/lib/catalog";
import { rupees } from "@/lib/filters";
import { SareeArt } from "./SareeArt";

export function Tile({ s, status, isNew }: { s: Saree; status?: "available" | "held" | "sold"; isNew?: boolean }) {
  const w = weaveById(s.weave);
  return (
    <a href={`/sarees/${s.slug}`} className={`tile${status === "sold" ? " sold" : ""}`}>
      <div className="tile-art">
        <SareeArt pattern={s.pattern} id={`t-${s.slug}`} label={`${s.name}, drawn from its pattern`} />
        {status === "sold" ? (
          <span className="tag tag-sold tag">Sold</span>
        ) : status === "held" ? (
          <span className="tag tag-held">In someone's bag</span>
        ) : isNew ? (
          <span className="tag tag-new">New this week</span>
        ) : null}
      </div>
      <div>
        <div className="tile-name">{s.name}</div>
        <div className="tile-meta">
          {w.place}, {w.state}
        </div>
      </div>
      <div className="tile-price">{rupees(s.pricePaise)}</div>
    </a>
  );
}
