"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * The bag lives in this browser (localStorage), as most shops' guest bags do.
 * It's a list of slugs only; prices and availability always come from the server.
 */
const KEY = "lt.bag";

interface BagCtx {
  slugs: string[];
  ready: boolean;
  add: (slug: string) => void;
  remove: (slug: string) => void;
  clear: () => void;
  has: (slug: string) => boolean;
}

const Ctx = createContext<BagCtx | null>(null);

export function BagProvider({ children }: { children: ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(raw)) setSlugs(raw.filter((s) => typeof s === "string").slice(0, 20));
    } catch {
      /* storage unavailable: bag lasts for this visit */
    }
    setReady(true);
  }, []);
  const persist = useCallback((next: string[]) => {
    setSlugs(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);
  const value: BagCtx = {
    slugs,
    ready,
    // One of a kind: a piece can only be in the bag once.
    add: (s) => persist(slugs.includes(s) ? slugs : [...slugs, s]),
    remove: (s) => persist(slugs.filter((x) => x !== s)),
    clear: () => persist([]),
    has: (s) => slugs.includes(s),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBag() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useBag outside BagProvider");
  return c;
}

export function BagLink() {
  const { slugs, ready } = useBag();
  return (
    <a href="/bag" className="bag-link" aria-label={ready ? `Bag, ${slugs.length} item${slugs.length === 1 ? "" : "s"}` : "Bag"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M5 8h14l-1 12H6L5 8z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      Bag
      {ready && slugs.length > 0 && <span className="bag-count">{slugs.length}</span>}
    </a>
  );
}

/** Live stock for a set of pieces, so static pages still show "Sold" the moment it happens. */
export function useAvailability(slugs: string[]) {
  const [status, setStatus] = useState<Record<string, "available" | "held" | "sold">>({});
  const key = slugs.join(",");
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const load = () =>
      fetch(`/api/stock?slugs=${encodeURIComponent(key)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => alive && d && setStatus(d.status))
        .catch(() => {});
    void load();
    const t = setInterval(load, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [key]);
  return status;
}
