# Loom & Thread

A storefront for handwoven sarees where every piece is one of a kind. Product pages are static and indexable;
stock, 10-minute checkout holds and orders are live in Postgres, and each piece sells exactly once even when
many people try at the same moment.

**Live demo:** [loom-thread-sarees.vercel.app](https://loom-thread-sarees.vercel.app) (test payments only)

![Home](docs/images/home-1440-light.png)

## What it does

- **20 sarees from 12 weaving traditions**: Kanjivaram, Banarasi, Chanderi, Jamdani, Pochampally ikat, Paithani and
  more. Each product page carries a *selvedge label*: who wove it, where, the story, and the days it spent on the loom.
- **Live stock you can see.** The home page counts what's on the rack, in someone's bag and sold. Tiles and product
  pages show "In someone's bag" and "Sold" as they happen.
- **One-of-a-kind checkout.** Starting checkout holds your pieces for 10 minutes; nobody else can check out with them.
  The hold shows as a thread that runs out, with spoken warnings for screen readers. It lapses on its own if you
  don't pay. A declined card keeps the hold; paying twice returns the first result.
- **Filters** for weave, fabric, colour, occasion and price, with counts beside each option and dead ends disabled.
  Filters live in the URL.
- **Checkout for India**: mobile numbers in the formats people type, PIN codes with a delivery estimate, every error
  explained at once. Prices always come from the server.
- **Light and dark themes**, AA contrast in both, works from 360px up with keyboard access throughout.
- **SEO**: static product and listing pages, per-page metadata, `Product` structured data, sitemap and robots.txt.

| Product | Payment, with the hold | Confirmed |
|---|---|---|
| ![Product](docs/images/product-1440-light.png) | ![Payment](docs/images/payment-360-light.png) | ![Confirmed](docs/images/order-confirmed-360-dark.png) |

## How the demo stays stocked

Visitors really buy the pieces, so a public demo would sell out. Within a day each saree sells exactly once; at
03:00 IST a Vercel schedule reopens the shop: every piece goes back on the rack, lapsed holds are cleared, and orders
older than a day are deleted with the details typed into them. A checkout in progress at 03:00 is left alone. The
ribbon at the top of every page says so.

## Stack

Next.js 16 (App Router) on Vercel, region `sin1`. Neon Postgres in Singapore through `pg`, with Drizzle migrations.
A Vercel schedule for the nightly restock. Vitest against a real Postgres, Playwright for the browser.

The "sells exactly once" guarantee lives in the database: one hold row per piece that only an expired hold can give
up (`ON CONFLICT ... WHERE expires_at <= now`), row locks taken in one order by every writer, and a `CHECK
(quantity >= 0)` with a guarded decrement. `test/concurrency.db.test.ts` proves it with dozens of simultaneous
checkouts and payments.

## Run it locally

Needs Node 22+ and Docker.

```bash
docker run -d --name loom-pg -e POSTGRES_PASSWORD=<password> -e POSTGRES_DB=loom -p 127.0.0.1:5445:5432 postgres:17-alpine
npm install
# .env.development.local and .env.production.local: DATABASE_URL=postgres://postgres:<password>@127.0.0.1:5445/loom
# .env.test.local: TEST_DATABASE_URL=postgres://postgres:<password>@127.0.0.1:5445/loom_test
DATABASE_URL=postgres://postgres:<password>@127.0.0.1:5445/loom npm run db:migrate
npm run dev        # http://localhost:3200
```

## Tests

```bash
npm run lint && npm run typecheck
npm test               # 27 unit and database tests (creates and migrates loom_test)
npm run build
npx playwright test    # browser tests against the production build on port 3201
npm run test:live      # the same browser tests against the live demo
```

The database tests cover holds, expiry, declined cards, safe retries, server-side pricing, validation, privacy of
the public order page, the nightly restock, and the concurrency suite. The browser tests cover a full purchase seen
from a second browser, two shoppers racing for one piece, static and indexable pages, phone layout, dark mode, and a
check that fails if the production build ships unstyled.

## A note on the images

There's no product photography in a demo, so each saree is **drawn from its pattern data**: body colour, border,
pallu, motif and zari, with a faint weave texture and fold. A real store would put photos in the same slots.

The shop, weavers' names and stories are fictional. The weaving traditions, places and techniques are real.

Read the [case study](docs/case-study.md) for the design decisions and the [design proposal](docs/design-proposal.md)
for the second edition and its move to Vercel.
