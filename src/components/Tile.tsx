import Link from "next/link";
import type { Saree } from "@/lib/catalog";
import { weaveById } from "@/lib/catalog";
import { rupees } from "@/lib/filters";
import { SareeArt } from "./SareeArt";

export function Tile({ s, status, isNew }: { s: Saree; status?: "available" | "held" | "sold"; isNew?: boolean }) {
  const w = weaveById(s.weave);
  const state = status === "sold" ? "Sold" : status === "held" ? "In someone's bag" : isNew ? "New" : null;
  return (
    <Link href={`/sarees/${s.slug}`} className={`tile${status === "sold" ? " sold" : ""}`} data-status={status ?? "unknown"}>
      <div className="tile-art">
        <SareeArt pattern={s.pattern} id={`t-${s.slug}`} label="" />
        {state && <span className={`tag ${status === "sold" ? "tag-sold" : status === "held" ? "tag-held" : "tag-new"}`}>{state}</span>}
      </div>
      <div>
        <div className="tile-name">{s.name}</div>
        <div className="tile-meta">
          {w.place}, {w.state} · woven by {s.weaver}
        </div>
      </div>
      <div className="tile-price">
        {rupees(s.pricePaise)}
      </div>
    </Link>
  );
}
