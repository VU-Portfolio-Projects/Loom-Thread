"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { COLOURS, FABRICS, OCCASIONS, SAREES, WEAVES } from "@/lib/catalog";
import { PRICE_STEPS, SORTS, apply, facetCounts, isEmpty, parseFilters, toQuery, type Filters } from "@/lib/filters";
import { LiveGrid } from "./LiveGrid";

const inr = new Intl.NumberFormat("en-IN");

/** Reads the filters from the URL. Wrap in <Suspense> with `<ListingView query="" />` as the fallback. */
export function Listing() {
  const params = useSearchParams();
  return <ListingView query={params.toString()} />;
}

/**
 * The listing for a given query. Rendered with an empty query at build time,
 * so /sarees is static, indexable HTML with every saree on it; the browser then
 * applies whatever filters are in the URL.
 */
export function ListingView({ query }: { query: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const f = useMemo(() => parseFilters(new URLSearchParams(query)), [query]);
  const results = useMemo(() => apply(SAREES, f), [f]);
  const counts = useMemo(() => facetCounts(SAREES, f), [f]);
  const [open, setOpen] = useState(false);

  const update = (next: Filters) => {
    const q = toQuery(next);
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };
  const toggle = <K extends "weave" | "fabric" | "colour" | "occasion">(key: K, value: Filters[K][number]) => {
    const cur = f[key] as string[];
    update({ ...f, [key]: cur.includes(value as string) ? cur.filter((v) => v !== value) : [...cur, value] });
  };

  const chips: Array<{ label: string; remove: () => void }> = [
    ...f.weave.map((w) => ({ label: WEAVES.find((x) => x.id === w)!.name, remove: () => toggle("weave", w) })),
    ...f.fabric.map((x) => ({ label: x, remove: () => toggle("fabric", x) })),
    ...f.colour.map((x) => ({ label: x, remove: () => toggle("colour", x) })),
    ...f.occasion.map((x) => ({ label: x, remove: () => toggle("occasion", x) })),
    ...(f.maxPrice ? [{ label: `Under ₹${inr.format(f.maxPrice)}`, remove: () => update({ ...f, maxPrice: null }) }] : []),
  ];

  const facet = <K extends "weave" | "fabric" | "occasion">(key: K, title: string, options: Array<[string, string]>) => (
    <fieldset className="facet">
      <legend className="facet-title">{title}</legend>
      <ul>
        {options.map(([value, label]) => {
          const n = (counts[key] as Record<string, number>)[value] ?? 0;
          const checked = (f[key] as string[]).includes(value);
          // Never offer a choice that leads to an empty page, unless it's already chosen.
          const off = n === 0 && !checked;
          return (
            <li key={value}>
              <label className={`opt${off ? " off" : ""}`}>
                <input type="checkbox" checked={checked} disabled={off} onChange={() => toggle(key, value as Filters[K][number])} />
                {label}
                <span className="n" aria-label={`${n} results`}>
                  {n}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );

  return (
    <div className="wrap listing">
      <aside id="filters" className={`filters${open ? " open" : ""}`} aria-label="Filters">
        {facet("weave", "Weave", WEAVES.map((w) => [w.id, w.name]))}
        {facet("fabric", "Fabric", FABRICS.map((x) => [x, x]))}
        <div className="facet">
          <h2 id="colour-h" className="facet-title">
            Colour
          </h2>
          <div className="swatches" role="group" aria-labelledby="colour-h">
            {COLOURS.map((c) => {
              const n = counts.colour[c.name] ?? 0;
              const on = f.colour.includes(c.name);
              return (
                <button
                  key={c.name}
                  className="swatch"
                  style={{ background: c.hex }}
                  aria-pressed={on}
                  aria-label={`${c.name}, ${n} results`}
                  title={`${c.name} (${n})`}
                  disabled={n === 0 && !on}
                  onClick={() => toggle("colour", c.name)}
                />
              );
            })}
          </div>
        </div>
        {facet("occasion", "Occasion", OCCASIONS.map((x) => [x, x]))}
        <fieldset className="facet">
          <legend className="facet-title">Price</legend>
          <ul>
            {[null, ...PRICE_STEPS].map((p) => (
              <li key={String(p)}>
                <label className="opt">
                  <input type="radio" name="price" checked={f.maxPrice === p} onChange={() => update({ ...f, maxPrice: p })} />
                  {p ? `Under ₹${inr.format(p)}` : "Any price"}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      </aside>

      <div>
        <h1 className="display">{f.weave.length === 1 ? `${WEAVES.find((w) => w.id === f.weave[0])!.name} sarees` : "All sarees"}</h1>
        {f.weave.length === 1 && <p style={{ maxWidth: "62ch", color: "var(--ink-2)", margin: 0 }}>{WEAVES.find((w) => w.id === f.weave[0])!.about}</p>}
        <div className="bar">
          <div className="chips" aria-live="polite">
            <span style={{ fontWeight: 600, marginRight: 4 }}>
              {results.length} {results.length === 1 ? "saree" : "sarees"}
            </span>
            {chips.map((c) => (
              <button key={c.label} className="chip" onClick={c.remove} aria-label={`Remove filter: ${c.label}`}>
                {c.label}
                <span aria-hidden>×</span>
              </button>
            ))}
            {chips.length > 1 && (
              <button className="textlink" onClick={() => update({ ...parseFilters(new URLSearchParams()), sort: f.sort })}>
                Clear all
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-line filters-toggle" aria-expanded={open} aria-controls="filters" onClick={() => setOpen((v) => !v)} style={{ minHeight: 44 }}>
              {open ? "Hide filters" : `Filters${chips.length ? ` (${chips.length})` : ""}`}
            </button>
            <label className="vh" htmlFor="sort">
              Sort
            </label>
            <select id="sort" className="sort" value={f.sort} onChange={(e) => update({ ...f, sort: e.target.value as Filters["sort"] })}>
              {SORTS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>
        {results.length === 0 ? (
          <div className="empty">
            <h2>Nothing matches all of those</h2>
            <p>Handloom stock is small, so combining several filters can rule everything out. Remove one to see more.</p>
            {!isEmpty(f) && (
              <button className="btn btn-line" onClick={() => chips.at(-1)?.remove()}>
                Remove “{chips.at(-1)?.label}”
              </button>
            )}
          </div>
        ) : (
          <LiveGrid items={results} />
        )}
      </div>
    </div>
  );
}
