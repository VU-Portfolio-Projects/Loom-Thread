# Loom & Thread: design proposal (December 2026)

For the owner, before the move to Vercel. Everything proposed here has been built; the last section records how it
was deployed.

## Where it stands

Loom & Thread is a Next.js storefront for 20 one-of-a-kind handwoven sarees. Product pages are static; stock, the
10-minute checkout hold and orders were kept in a `node:sqlite` file.

**What works well**

- The product idea is sharp: one of each, a named weaver, and a hold so two people can't pay for the same piece.
- The visual identity is distinctive: indigo fields, Archivo stretched to 125% for display type, and sarees drawn
  from pattern data so the catalogue looks like cloth without photography.
- Filters never dead-end (counts per option, zero-result options disabled), live in the URL, and an empty shared link
  offers a one-tap fix. Checkout explains every error at once and accepts Indian phone formats.
- 16 unit tests covered the hold and payment rules.

**What is weak** (evidence in brackets)

- **Architecture: the guarantees didn't survive hosting.** `node:sqlite` writes to `data/shop.db`, which cannot
  persist on Vercel, and every serverless instance would get its own file. "Each piece sells once" rested on
  `BEGIN IMMEDIATE` inside a single Node process, so on several instances two buyers could both pay
  (`src/lib/shop.ts`, old `tx()`).
- **A public demo runs out of stock.** Visitors really buy pieces; after 18 test purchases the shop is empty for
  everyone, for good.
- **Accessibility.** The muted grey `#7a7c84` on `#f8f8f6` is 3.9:1, under AA for the 14px meta text, place names,
  breadcrumbs and form hints. Checkout progress existed only for screen readers (`<ol class="vh">`). The hold timer
  was silent to screen readers until it ran out. Decorative saree drawings were announced as images inside links
  that already had names. Filter group titles were `aria-hidden` headings with hidden legends.
- **Mobile.** Below 560px the main navigation was `display: none`, so a phone visitor could only reach weaves and
  categories from the hero button. Page padding collapsed (`.wrap` overrode `.page` padding), jamming titles against
  the header. Advancing a checkout step left the phone scrolled to the old button.
- **Indexability of `/sarees`.** The listing reads `useSearchParams` inside `<Suspense>` with no fallback, so the
  built HTML of the main category page had no products at all.
- **No dark mode, no lint, no browser tests.** The README's "16 tests" were all unit tests; nothing checked the real
  flow in a browser or that the production build was styled.
- **Docs.** They described SQLite, `npm run dev` with a local file, and "a receipt is on its way to your email",
  which never happened.

## Proposed design: "second edition"

Keep the identity, which is good, and make the one-of-a-kind story visible at every step.

**Type.** Archivo Variable only. Display at `font-stretch: 125%`, weight 800, tight leading; section labels at 112%;
body at 100%, 16px, 1.55 line height. Prices use tabular figures.

**Colour.** Three traditional dyes: indigo `#1e2a5c` (brand, buttons, links), madder `#a8322d` (errors, "New"),
turmeric `#e2a93b` (held pieces, the demo ribbon), on unbleached paper `#f8f7f3`. Text tokens re-cut for AA: muted
grey `#5c5e67` (6.0:1). New **indigo-night** dark theme from `prefers-color-scheme`: paper `#0d1120`, cards
`#151a2e`, text `#eceef6`, muted `#a0a5b9` (7.4:1), and a light periwinkle accent `#b9c3ff` so buttons and links keep
contrast. The saree drawings are the same in both themes.

**Layout and key screens**

1. **Demo ribbon** (turmeric, one line): "Demo shop. Test payments only. Sold sarees return to the rack at 3:00 IST
   each night." Honest about what the visitor is using.
2. **Home.** The indigo hero and its rack of hanging sarees stay. Under it, a new **stock ledger** with live numbers:
   *on the rack*, *in someone's bag*, *sold*, and "One of each, so every number here is a single saree."
3. **Header.** On phones the three shop links become a scrollable row under the wordmark instead of disappearing.
4. **Listing.** Prices align across a row even when names wrap (tiles are a three-row grid), tiles add "woven by",
   filter groups get visible legends, and the page is static HTML with all 20 sarees (the unfiltered listing is the
   Suspense fallback; the browser then applies the URL's filters).
5. **Product page.** After the buy box, a **selvedge label**, styled like the woven tag on a finished piece (a
   striped indigo, madder and turmeric edge): "Woven by Selvi M.", the place, the story, and *21 days on the loom*
   drawn as 21 tally marks grouped by week. A caption under the gallery says the images are drawn, not photographed.
6. **Checkout.** Visible steps (1. Bag, 2. Delivery, 3. Payment). Each step scrolls to the top and moves focus to its
   heading. On payment, the hold is a **thread** that runs out over ten minutes and turns madder in the last two;
   screen readers hear "2 minutes left", "1 minute left" and "30 seconds left" instead of a ticking clock.
7. **Order page.** Confirms the order without contact details and says plainly that it was a demo purchase, when the
   piece returns, and when the order is deleted.

**Motion.** Only what carries meaning: the rack lifts a hanging saree on hover or focus, tiles zoom 3% on hover, the
hold thread shrinks second by second. All of it is off under `prefers-reduced-motion`.

**Accessibility and mobile.** AA contrast in both themes, visible skip link, 44px tap targets for header, chips,
sort and filters toggle, decorative drawings hidden from assistive tech, no sideways scroll at 360px (tested), and
focus management through checkout.

## Hosting on Vercel

- **Postgres instead of `node:sqlite`.** One Neon database in Singapore (`loom-and-thread-db`), `pg` with one small
  pool per instance and `attachDatabasePool` from `@vercel/functions`. Schema and seed are Drizzle migrations in
  `drizzle/` (`npm run db:migrate`); a fresh database is ready after migrating.
- **Concurrency is now the database's job**, and proved with a test that runs against the local Postgres:
  - `holds.slug` is the primary key: a piece has at most one hold row, and a new checkout can take it over only with
    `INSERT ... ON CONFLICT (slug) DO UPDATE ... WHERE holds.expires_at <= now`. Two live holds cannot exist.
  - Checkout locks the pieces' stock rows (`SELECT ... FOR UPDATE`, in slug order); payment locks the order row, then
    the same stock rows, then its holds; the restock locks stock first too. One lock order, so no deadlocks.
  - `stock.quantity` has `CHECK (quantity >= 0)` and is decremented with `WHERE quantity > 0`; a payment that
    doesn't decrement every piece rolls back.
  - `test/concurrency.db.test.ts` fires 25 simultaneous checkouts at one piece (exactly one wins), 20 simultaneous
    payments of one order (charged once), 30 overlapping bags (no deadlock, no double hold), a late payment racing
    ten new buyers for a lapsed hold, and 40 random shoppers double-clicking "Pay" (each piece sold at most once).
    With the locks and the `ON CONFLICT` guard removed, five of its seven tests fail.
- **Static product pages stay static.** `/sarees/[slug]` is `force-static` with `generateStaticParams`; live stock is
  fetched by the browser from `/api/stock`. A browser test checks the HTML has the product, canonical URL and
  `Product` JSON-LD, and that the response is cacheable.
- **The demo restock is a Vercel schedule** (see below), a private function with the `schedule/v1beta` trigger, so
  nobody else can call it.
- Region `sin1`, next to the database. Nothing in this app needs more than Hobby.

### How the demo restocks without breaking the story

Options considered:

| Option | For | Against |
|---|---|---|
| **Nightly restock of one shared shop** (chosen) | Visitors see each other: "In someone's bag" and "Sold" are real, which is the point of the demo. Cheap, one schedule. | A busy day can still sell out before 3:00 IST. |
| Per-visitor sandbox (stock per cookie) | Never runs out. | Nobody ever competes for a piece, so the hold and "sells once" story is invisible; doubles the data model. |
| Relist on demand when stock runs low | Never empty. | A piece would sell twice in one day, which contradicts the story mid-session. |

The rule visitors see: **within a day each saree sells exactly once; overnight the demo shop reopens.** At 03:00 IST
`restockDemo` puts every piece back (the two that start sold stay sold), clears lapsed holds, marks abandoned
checkouts expired and deletes orders older than 24 hours with the names and addresses typed into them. It leaves
live holds alone, so someone paying at 03:00 is not interrupted, and it is idempotent. The ribbon, the home ledger and
the order page all say so.

## Out of scope

- Real payments (Razorpay) and emailed receipts. The test-mode gateway stays.
- Accounts, order history, admin for stock.
- Rate-limiting holds. A determined visitor could hold all 18 pieces for ten minutes at a time; acceptable for a
  portfolio demo, and Vercel's firewall could add a rate rule later.
- Product photography (the drawn sarees stay, and say so).

## Decisions for the owner

1. **Restock time and model.** Assumed nightly at 03:00 IST on one shared shop. Alternative: a per-visitor sandbox
   (see the table). Hobby allows only daily schedules.
2. **Order retention.** Assumed 24 hours, then deleted at the next restock (so at most about 48 hours).
3. **Pieces that start sold.** Assumed the Paithani and the Kota Doria stay sold after every restock, so "Sold" is
   always visible.
4. **Upgrade to Next.js 16.** Done (16.5.1, React 19.3, Turbopack build) for consistency with the live apps. Cache
   Components is not enabled; the app doesn't need it.
5. **Package manager.** Kept npm (the app already had a `package-lock.json`); the other apps use pnpm.

## Deploy steps (done 2026-12-11)

1. Locally: `npm run lint`, `npm run typecheck`, `npm test` (needs `.env.test.local`), `npm run build`,
   `npx playwright test` (starts `next start` on port 3201 against `.env.production.local`, the Docker database).
2. `npx vercel env pull .env.local --yes`, then migrate Neon with the unpooled URL without printing it:
   `node --env-file=.env.local -e "process.env.DATABASE_URL=process.env.DATABASE_URL_UNPOOLED; require('child_process').execFileSync(process.execPath,['node_modules/drizzle-kit/bin.cjs','migrate'],{stdio:'inherit',env:process.env})"`.
3. `SITE_URL=https://loom-thread-sarees.vercel.app` added for production (canonical URLs are baked in at build).
4. `npx vercel domains add loom-thread-sarees.vercel.app loom-and-thread`, then `npx vercel deploy --prod`.
5. Checked: no `-git-main-` alias (Git stays disconnected), `vercel schedules ls` shows `nightly-restock` active,
   `vercel schedules invoke nightly-restock` ran and logged, then `npm run test:live` (the browser suite against
   the production address) passed.

Not yet deployed: commit `bcaa051` (pg `sslmode=verify-full`), which only removes a security warning pg logs at
error level on each cold start; behaviour is identical. It goes out with the next deploy.

Production needs only `DATABASE_URL` (set by the Neon integration) and `SITE_URL`. No secrets of its own.
