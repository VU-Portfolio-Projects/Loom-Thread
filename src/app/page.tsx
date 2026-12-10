import Link from "next/link";
import { SareeArt } from "@/components/SareeArt";
import { LiveGrid } from "@/components/LiveGrid";
import { Ledger } from "@/components/Ledger";
import { SAREES, WEAVES } from "@/lib/catalog";

const RACK = ["kanjivaram-vermilion-temple", "pochampally-indigo-ikat", "chanderi-mint-gold-butis", "banarasi-rose-paisley", "jamdani-charcoal-red", "gadwal-saffron-silk-border"];

export default function Home() {
  const rack = RACK.map((slug) => SAREES.find((s) => s.slug === slug)!);
  const newest = [...SAREES].sort((a, b) => b.addedOn.localeCompare(a.addedOn)).slice(0, 8);
  const count = (id: string) => SAREES.filter((s) => s.weave === id).length;
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1 className="display">Woven by hand, one at a time.</h1>
            <p>
              Sarees from twelve weaving clusters, from Kanchipuram to Phulia. Every piece is the only one of its kind, and comes with the name of the person who
              wove it and how long it took.
            </p>
            <Link className="btn" href="/sarees">
              Browse all {SAREES.length} sarees
            </Link>
          </div>
          <nav className="rack" aria-label="Featured sarees">
            {rack.map((s) => (
              <Link key={s.slug} href={`/sarees/${s.slug}`} aria-label={s.name}>
                <SareeArt pattern={s.pattern} id={`rack-${s.slug}`} label="" />
              </Link>
            ))}
          </nav>
        </div>
      </section>
      <Ledger />

      <div className="wrap">
        <section className="section" aria-labelledby="new-h">
          <div className="section-head">
            <div>
              <h2 id="new-h" className="display">
                Just off the loom
              </h2>
              <p>The latest pieces. Once one sells, it's gone; we don't make it again.</p>
            </div>
            <Link className="textlink" href="/sarees">
              See everything
            </Link>
          </div>
          <LiveGrid items={newest} />
        </section>

        <section className="section" aria-labelledby="weaves-h">
          <div className="section-head">
            <div>
              <h2 id="weaves-h" className="display">
                By weave
              </h2>
              <p>Each tradition has its own loom, technique and town. Pick one to see its pieces.</p>
            </div>
          </div>
          <div className="weaves">
            {WEAVES.map((w) => (
              <Link key={w.id} className="weave" href={`/sarees?weave=${w.id}`}>
                <h3>{w.name}</h3>
                <span>
                  {w.place}, {w.state}
                </span>
                <span>
                  {count(w.id)} piece{count(w.id) === 1 ? "" : "s"}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section" aria-label="How we work">
          <div className="promise">
            <div>
              <h3>Only one of each</h3>
              <p>Handloom pieces vary thread by thread. When you buy one, it comes off the shop for good.</p>
            </div>
            <div>
              <h3>Named, not anonymous</h3>
              <p>Every saree page tells you who wove it, where, and how many days it took.</p>
            </div>
            <div>
              <h3>Free shipping over ₹5,000</h3>
              <p>Shipped from Hyderabad within two days, with returns accepted for seven days after delivery.</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
