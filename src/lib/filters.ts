import { FABRICS, OCCASIONS, SAREES, WEAVES, type ColourFamily, type Fabric, type Occasion, type Saree } from "./catalog";

export interface Filters {
  weave: string[];
  fabric: Fabric[];
  colour: ColourFamily[];
  occasion: Occasion[];
  maxPrice: number | null; // rupees
  sort: "new" | "price-asc" | "price-desc";
}

export const PRICE_STEPS = [5_000, 10_000, 20_000, 40_000];
export const SORTS: Array<[Filters["sort"], string]> = [
  ["new", "Newest first"],
  ["price-asc", "Price, low to high"],
  ["price-desc", "Price, high to low"],
];

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

/** URL query ⇄ filters. Unknown values are dropped, never trusted. */
export function parseFilters(q: URLSearchParams): Filters {
  const weaveIds = new Set(WEAVES.map((w) => w.id));
  const colours = new Set(SAREES.map((s) => s.colour));
  const max = Number(q.get("max"));
  const sort = q.get("sort");
  return {
    weave: list(q.get("weave")).filter((w) => weaveIds.has(w)),
    fabric: list(q.get("fabric")).filter((f): f is Fabric => (FABRICS as string[]).includes(f)),
    colour: list(q.get("colour")).filter((c): c is ColourFamily => colours.has(c as ColourFamily)),
    occasion: list(q.get("occasion")).filter((o): o is Occasion => (OCCASIONS as string[]).includes(o)),
    maxPrice: PRICE_STEPS.includes(max) ? max : null,
    sort: sort === "price-asc" || sort === "price-desc" ? sort : "new",
  };
}

export function toQuery(f: Filters): string {
  const q = new URLSearchParams();
  if (f.weave.length) q.set("weave", f.weave.join(","));
  if (f.fabric.length) q.set("fabric", f.fabric.join(","));
  if (f.colour.length) q.set("colour", f.colour.join(","));
  if (f.occasion.length) q.set("occasion", f.occasion.join(","));
  if (f.maxPrice) q.set("max", String(f.maxPrice));
  if (f.sort !== "new") q.set("sort", f.sort);
  return q.toString();
}

/**
 * Within a facet, options are OR'd (Kanjivaram or Banarasi); across facets
 * they're AND'd (and Silk, and Red).
 */
export function apply(items: Saree[], f: Filters): Saree[] {
  const out = items.filter(
    (s) =>
      (!f.weave.length || f.weave.includes(s.weave)) &&
      (!f.fabric.length || f.fabric.includes(s.fabric)) &&
      (!f.colour.length || f.colour.includes(s.colour)) &&
      (!f.occasion.length || s.occasions.some((o) => f.occasion.includes(o))) &&
      (f.maxPrice == null || s.pricePaise <= f.maxPrice * 100),
  );
  return out.sort((a, b) =>
    f.sort === "price-asc" ? a.pricePaise - b.pricePaise : f.sort === "price-desc" ? b.pricePaise - a.pricePaise : b.addedOn.localeCompare(a.addedOn),
  );
}

/**
 * How many results each option would give if it were added, given the other
 * active filters. Options that would lead to nothing are shown disabled
 * instead of leading to an empty page.
 */
export function facetCounts(items: Saree[], f: Filters) {
  const count = (patch: Partial<Filters>) => apply(items, { ...f, ...patch }).length;
  return {
    weave: Object.fromEntries(WEAVES.map((w) => [w.id, count({ weave: [w.id] })])),
    fabric: Object.fromEntries(FABRICS.map((x) => [x, count({ fabric: [x] })])),
    colour: Object.fromEntries([...new Set(items.map((s) => s.colour))].map((c) => [c, count({ colour: [c] })])),
    occasion: Object.fromEntries(OCCASIONS.map((o) => [o, count({ occasion: [o] })])),
  };
}

export const isEmpty = (f: Filters) => !f.weave.length && !f.fabric.length && !f.colour.length && !f.occasion.length && f.maxPrice == null;

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const rupees = (paise: number) => `₹${inr.format(Math.round(paise / 100))}`;
