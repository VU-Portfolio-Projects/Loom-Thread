"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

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

const listeners = new Set<() => void>();
let cache: string[] | null = null;
const NONE: string[] = [];

function readBag(): string[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(raw) ? raw.filter((s): s is string => typeof s === "string").slice(0, 20) : [];
  } catch {
    cache = []; // storage unavailable: the bag lasts for this visit
  }
  return cache;
}

function writeBag(next: string[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

/** Also follows changes made in other tabs. */
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function BagProvider({ children }: { children: ReactNode }) {
  const slugs = useSyncExternalStore(subscribe, readBag, () => NONE);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const value: BagCtx = {
    slugs,
    ready,
    // One of a kind: a piece can only be in the bag once.
    add: (s) => writeBag(slugs.includes(s) ? slugs : [...slugs, s]),
    remove: (s) => writeBag(slugs.filter((x) => x !== s)),
    clear: () => writeBag([]),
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
    <Link href="/bag" className="bag-link" aria-label={ready ? `Bag, ${slugs.length} item${slugs.length === 1 ? "" : "s"}` : "Bag"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M5 8h14l-1 12H6L5 8z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      Bag
      {ready && slugs.length > 0 && <span className="bag-count">{slugs.length}</span>}
    </Link>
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
