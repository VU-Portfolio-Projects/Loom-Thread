import Link from "next/link";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { BagLink, BagProvider } from "@/components/Bag";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Loom & Thread: handloom sarees, one of a kind", template: "%s | Loom & Thread" },
  description: "Handwoven sarees from twelve weaving clusters across India. Every piece is one of a kind, with the weaver's name and the days it took.",
  openGraph: { siteName: "Loom & Thread", type: "website", locale: "en_IN" },
  icons: { icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='4' fill='%231e2a5c'/%3E%3Cpath d='M6 5v14M10 5v14M14 5v14M18 5v14M4 9h16M4 15h16' stroke='%23e2a93b' stroke-width='1.6'/%3E%3C/svg%3E" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f7f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1120" },
  ],
};

function Mark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M5 3v18M9.5 3v18M14 3v18M18.5 3v18" />
      <path d="M3 8h18M3 16h18" strokeWidth="2.6" />
    </svg>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <BagProvider>
          <a href="#main" className="vh">
            Skip to content
          </a>
          <div className="ribbon" role="note" aria-label="About this demo">
            <div className="wrap">
              <span>
                <b>Demo shop.</b> Test payments only. Sold sarees return to the rack at 3:00 IST each night.
              </span>
            </div>
          </div>
          <header className="hdr">
            <div className="wrap">
              <Link href="/" className="wordmark">
                <Mark />
                Loom &amp; Thread
              </Link>
              <nav aria-label="Main">
                <Link href="/sarees">All sarees</Link>
                <Link href="/sarees?fabric=Silk&occasion=Wedding">Wedding silks</Link>
                <Link href="/sarees?occasion=Everyday">Everyday cottons</Link>
              </nav>
              <BagLink />
            </div>
          </header>
          <main id="main">{children}</main>
          <footer className="ftr">
            <div className="wrap">
              <div>
                <b>Loom &amp; Thread</b>
                <p>Handwoven sarees from twelve weaving clusters. Every piece is one of a kind, and every one carries the name of the person who wove it.</p>
                <p style={{ marginTop: 12 }}>
                  This is a portfolio project. The shop, weavers and stories are fictional; the weaving traditions are real. The sarees are drawn from their pattern
                  data, not photographed. Payments run in test mode.
                </p>
              </div>
              <div>
                <b>Shop</b>
                <p><Link href="/sarees?fabric=Silk">Silk</Link></p>
                <p><Link href="/sarees?fabric=Cotton">Cotton</Link></p>
                <p><Link href="/sarees?max=10000">Under ₹10,000</Link></p>
              </div>
              <div>
                <b>Help</b>
                <p>Free shipping over ₹5,000</p>
                <p>Ships from Hyderabad in 2 days</p>
                <p>Returns within 7 days of delivery</p>
              </div>
            </div>
          </footer>
        </BagProvider>
      </body>
    </html>
  );
}
