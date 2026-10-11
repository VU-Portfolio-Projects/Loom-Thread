"use client";

import type { Saree } from "@/lib/catalog";
import { useAvailability } from "./Bag";
import { Tile } from "./Tile";

const WEEK = 7 * 86_400_000;

export function LiveGrid({ items }: { items: Saree[] }) {
  const status = useAvailability(items.map((s) => s.slug));
  const now = Date.now();
  return (
    <div className="grid">
      {items.map((s) => (
        <Tile key={s.slug} s={s} status={status[s.slug]} isNew={now - Date.parse(`${s.addedOn}T00:00:00+05:30`) < WEEK} />
      ))}
    </div>
  );
}
