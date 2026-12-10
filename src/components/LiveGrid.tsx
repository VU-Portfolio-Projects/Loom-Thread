"use client";

import { NEWEST, type Saree } from "@/lib/catalog";
import { useAvailability } from "./Bag";
import { Tile } from "./Tile";

export function LiveGrid({ items }: { items: Saree[] }) {
  const status = useAvailability(items.map((s) => s.slug));
  return (
    <div className="grid">
      {items.map((s) => (
        <Tile key={s.slug} s={s} status={status[s.slug]} isNew={NEWEST.has(s.slug)} />
      ))}
    </div>
  );
}
