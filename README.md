# Loom & Thread

A storefront for handwoven sarees, where every piece is one of a kind. Built with Next.js: product pages are static and indexable, while stock, holds and checkout are live.

![Home](docs/images/home.png)

## What it does

- **20 sarees from 12 weaving traditions**: Kanjivaram, Banarasi, Chanderi, Jamdani, Pochampally ikat, Paithani and more. Each page tells you who wove the piece, where, and how many days it took.
- **Filters** for weave, fabric, colour, occasion and price, with counts beside each option. Options that would lead to no results are disabled. Filters live in the URL, so a filtered view can be shared.
- **One-of-a-kind stock.** Starting checkout holds your pieces for 10 minutes, so nobody else can buy them while you pay. Everyone else sees "In someone's bag", and the hold lapses on its own if you don't finish.
- **Checkout** validates Indian mobile numbers and PIN codes and explains every mistake at once. Prices always come from the server, never from the browser.
- **Test-mode payment**: `4111 1111 1111 1111` succeeds and `4000 0000 0000 0002` is declined. A decline keeps your hold, so you can retry.
- **Delivery estimate** from your PIN code on every product page.
- **SEO**: static product pages with per-page metadata, `Product` structured data, a sitemap and robots.txt.
- Works on phones, with keyboard access and visible focus throughout.

| Product | Checkout with errors | Confirmed |
|---|---|---|
| ![Product](docs/images/product.png) | ![Errors](docs/images/checkout-errors.png) | ![Confirmed](docs/images/order-confirmed.png) |

## Run it

Needs Node 22.13 or later (it uses the built-in `node:sqlite` for stock and orders).

```bash
npm install
npm run dev        # http://localhost:3200
```

Stock lives in `data/shop.db`, which is created on first run. Delete the file to put everything back on sale.

## Tests

```bash
npm test
```

There are 16 tests. They cover holds blocking a second buyer, holds lapsing, expired holds refusing payment, each piece selling exactly once, safe retries, declined cards keeping the hold, server-side pricing and shipping, field-by-field validation, keeping personal details off the public order page, and the filter logic.

## A note on the images

There's no product photography in a demo, so each saree is **drawn from its pattern data**: body colour, border, pallu, motif and zari, with a faint weave texture and fold. The images are generated SVG, not photographs. A real store would put photos in the same slots.

The shop, weavers' names and stories are fictional. The weaving traditions, places and techniques are real.

Read the [case study](docs/case-study.md) for the design decisions.
