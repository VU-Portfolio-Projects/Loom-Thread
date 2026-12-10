import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/BuyBox";
import { LiveGrid } from "@/components/LiveGrid";
import { SareeArt } from "@/components/SareeArt";
import { SAREES, sareeBySlug, weaveById } from "@/lib/catalog";
import { rupees } from "@/lib/filters";
import { SITE_URL } from "@/lib/site";

// Product pages are built once, at build time, and served as static HTML; live stock is fetched in the browser.
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return SAREES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = sareeBySlug((await params).slug);
  if (!s) return {};
  const w = weaveById(s.weave);
  const description = `${w.name} from ${w.place}, ${w.state}. Handwoven by ${s.weaver} in ${s.daysToWeave} days. ${rupees(s.pricePaise)}, one of a kind.`;
  return {
    title: s.name,
    description,
    alternates: { canonical: `/sarees/${s.slug}` },
    openGraph: { title: s.name, description, url: `/sarees/${s.slug}` },
  };
}

export default async function SareePage({ params }: { params: Promise<{ slug: string }> }) {
  const s = sareeBySlug((await params).slug);
  if (!s) notFound();
  const w = weaveById(s.weave);
  const related = SAREES.filter((x) => x.slug !== s.slug && (x.weave === s.weave || x.colour === s.colour)).slice(0, 4);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: s.name,
    description: s.story,
    sku: s.slug,
    brand: { "@type": "Brand", name: "Loom & Thread" },
    material: s.fabric,
    color: s.colour,
    offers: { "@type": "Offer", priceCurrency: "INR", price: (s.pricePaise / 100).toFixed(2), url: `${SITE_URL}/sarees/${s.slug}`, itemCondition: "https://schema.org/NewCondition" },
  };
  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="pdp">
        <div className="gallery">
          <div>
            <SareeArt pattern={s.pattern} id={`pdp-${s.slug}`} label={`${s.name}: the body, border and pallu`} />
          </div>
          <div>
            <SareeArt pattern={s.pattern} id={`pdp-${s.slug}`} view="detail" label="Close-up of the border and pallu" />
          </div>
          <div>
            <SareeArt pattern={s.pattern} id={`pdp-${s.slug}`} view="pallu" label="The pallu" />
          </div>
          <p className="art-note">Drawn from the saree's pattern (body, border, pallu, motif and zari), not photographed.</p>
        </div>
        <div>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/sarees">Sarees</Link> / <Link href={`/sarees?weave=${w.id}`}>{w.name}</Link>
          </nav>
          <h1 className="display">{s.name}</h1>
          <div className="price">{rupees(s.pricePaise)}</div>
          <p className="price-note">Includes GST. {s.pricePaise >= 5_000_00 ? "Free shipping." : "Free shipping on orders over ₹5,000."}</p>
          <BuyBox slug={s.slug} />
          <section className="selvedge" aria-labelledby="maker-h">
            <h2 id="maker-h" className="who">
              Woven by {s.weaver}
            </h2>
            <div className="where">
              {w.place}, {w.state}
            </div>
            <p className="story">{s.story}</p>
            <div className="days">
              <span className="days-label">
                {s.daysToWeave} days on the loom
              </span>
              <div className="ticks" aria-hidden>
                {Array.from({ length: s.daysToWeave }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
            </div>
          </section>
          <dl className="facts">
            <dt>Weave</dt>
            <dd>
              {w.name}, {w.place}, {w.state}
            </dd>
            <dt>Fabric</dt>
            <dd>{s.fabric}</dd>
            <dt>Length</dt>
            <dd>5.5 m{s.blousePiece ? ", plus an 80 cm blouse piece" : ""}</dd>
            <dt>Good for</dt>
            <dd>{s.occasions.join(", ")}</dd>
            <dt>Care</dt>
            <dd>{s.fabric === "Cotton" ? "Hand wash cold, separately for the first two washes. Dry in shade." : "Dry clean only. Store folded in muslin, and refold every few months so creases don't set."}</dd>
          </dl>
          <div className="about-weave">
            <h2>About {w.name}</h2>
            <p>{w.about}</p>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="section" style={{ paddingTop: 0, paddingBottom: 40 }} aria-labelledby="rel-h">
          <div className="section-head">
            <h2 id="rel-h" className="display" style={{ fontSize: 30 }}>
              You might also like
            </h2>
          </div>
          <LiveGrid items={related} />
        </section>
      )}
    </div>
  );
}
