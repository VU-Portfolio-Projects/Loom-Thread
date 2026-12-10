# Loom & Thread: selling things there's only one of

**Role:** designer and engineer. **Platform:** responsive web. **Stack:** Next.js 16 (static generation and route handlers) on Vercel, Neon Postgres.

## The problem

Most e-commerce templates assume stock is a number that occasionally reaches zero. A handloom saree isn't like that. Each piece varies thread by thread, and when it sells it's gone for good. That changes three things a store has to get right:

1. **Two people can't both buy it.** If two shoppers reach checkout with the same saree, one of them gets a refund email and a bad feeling.
2. **The story is the product.** Shoppers pay more for handloom because of who made it and how. A generic product page loses that.
3. **Discovery has to work with very little stock.** With 20 pieces, three filters can easily rule out everything.

## Decisions

### Hold, don't race

Starting checkout puts a 10-minute hold on each piece. While it's held:

- Nobody else can start a checkout with it. The server refuses with a clear "someone else is checking out with this one".
- Product pages and tiles show **In someone's bag**, and the product page explains, "They have 10 minutes. If they don't finish, it comes back here."
- The buyer sees a live countdown on the payment step: "Your pieces are held for 9:58."

If the hold lapses, the pieces go back on sale with no cleanup job, because availability simply ignores expired holds. Paying after expiry is refused, and the order is recorded as expired in its own transaction, so the refusal can't undo that record. A declined card keeps the hold, so the buyer can try another card. Paying twice (a double-click or a retry) returns the first result.

![Payment with the hold running](images/payment-1440-light.png)

### Let the database enforce "only once"

The first version kept stock in SQLite and relied on one Node process running one transaction at a time. That can't survive serverless hosting, where several instances serve at once. In the second edition the rules live in Postgres:

- A piece has **one hold row at most** (the slug is the primary key). A new checkout can take the row over only if the old hold has expired, in a single `INSERT ... ON CONFLICT DO UPDATE ... WHERE expires_at <= now`. Two live holds on the same saree can't exist, whatever the application does.
- Checkout, payment and the nightly restock lock rows **in the same order** (stock, then holds, by slug), so they queue instead of deadlocking.
- `quantity` has a `CHECK (quantity >= 0)` and is decremented only `WHERE quantity > 0`; if any piece in an order fails to decrement, the whole payment rolls back.

I proved it with a test that runs on a real Postgres: 25 simultaneous checkouts for one piece (one wins), 20 simultaneous payments of one order (charged once), 30 overlapping bags (no deadlocks, no double holds), and 40 shoppers double-clicking "Pay" at random (no piece sold twice). With the locks and the conflict guard removed, the suite fails.

### Keep a public demo honest

On a live demo, visitors really buy the pieces, so the shop would empty within a day and stay empty. I weighed three fixes. A per-visitor sandbox never runs out, but nobody would ever compete for a piece, which is the whole point. Relisting a piece as soon as stock runs low would let a saree sell twice in one afternoon. So the shop is shared, and **within a day each piece sells exactly once**; at 03:00 IST a scheduled function reopens it, leaving any checkout in progress alone and deleting orders older than a day along with the details people typed. A ribbon on every page and a note on the order page say exactly that.

### Make the weaver visible

Every product page leads with the piece and then the person, on a *selvedge label* styled like the woven tag on a finished saree: "Woven by Narsimha R.", Bhoodan Pochampally, and 14 tally marks for the 14 days it spent on the loom. A short story explains what to look for, for example that the feathered edges are the sign of real ikat and not a print, and an "About Pochampally ikat" note explains the tradition. Tiles show the place, not just the price, because "Kanchipuram, Tamil Nadu" carries meaning for a saree buyer.

### Filters that never dead-end

Each filter option shows how many pieces it would give alongside the other active filters. Options that would give zero are greyed out and can't be chosen. Within a facet the options are OR'd (Kanjivaram or Banarasi), and across facets they're AND'd (and red). If someone arrives at an empty combination from a shared link, the page explains why stock is small and offers a one-tap **Remove "Green"** rather than a blank grid.

The listing's unfiltered view is built into the page's HTML, so search engines see all twenty sarees; the browser then applies whatever filters are in the link.

![Listing with filters](images/listing-1440-dark.png)

### Checkout that respects Indian addresses

- Mobile numbers accept the formats people actually type: `+91 98450 12345`, `098450-12345`, `9845012345`.
- PIN codes are checked (six digits, not starting with 0), and the first digit gives a delivery estimate on the spot.
- All errors appear at once, next to their fields, and focus moves to the first one.
- Prices, shipping and the total are computed on the server from the catalogue. The browser only sends which pieces you want.
- The public order page shows your first name and city, never your phone number, email or street.

## Visual direction

The obvious direction for an Indian craft brand is warm cream, terracotta and a high-contrast serif. Every artisanal brand already looks like that. I went the other way:

- **Indigo** (the oldest Indian dye) as the brand colour, used in big confident fields for the hero and footer, with madder red and turmeric as accents. Those are both also traditional dyes.
- **Archivo stretched to 125% width at weight 800** for display type. It's wide and architectural, more like a printed textile label than a wedding invitation, set against the regular width for body text.
- **The rack**: the hero shows six sarees hanging side by side, staggered like a shop's display rail. Hovering one lifts it slightly. The only other motion is the hold's thread running out.
- **A stock ledger** under the hero: live counts of what's on the rack, in someone's bag, and sold. With one of each, every number is a single saree.
- **Indigo night**: a dark theme that keeps the dyes but swaps the indigo accent for a light periwinkle so buttons and links keep their contrast. Every text colour meets WCAG AA in both themes; the first edition's grey meta text didn't (3.9:1).

Since a demo has no photography, each saree is drawn from its pattern data (body, border, pallu, motif, zari) with a faint warp-and-weft texture and a soft fold, so the catalogue still looks like cloth. The README and footer say plainly that these are drawings.

## What I'd do next

- Back-in-stock alerts per weaver ("Tell me when Selvi M. finishes her next Kanjivaram").
- Real payment through Razorpay, confirming on the webhook and keeping the same hold logic.
- A rate limit on holds, so one visitor can't keep every piece in their bag at once.
- Test the hold countdown with shoppers. Does a visible timer reassure them, or pressure them?
