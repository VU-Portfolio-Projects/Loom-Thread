# Loom & Thread: selling things there's only one of

**Role:** designer and engineer. **Platform:** responsive web. **Stack:** Next.js (static generation and route handlers), SQLite.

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

If the hold lapses, the pieces go back on sale with no cleanup job, because availability simply ignores expired holds. Paying after expiry is refused, and the order is recorded as expired in its own transaction, so the refusal can't undo that record. A declined card keeps the hold, so the buyer can try another card. Paying twice (a double-click or a retry) returns the first result. Under all of this, the stock decrement is guarded by a `quantity > 0` condition and a `CHECK` constraint, so the database itself can't sell a piece twice even if the hold logic had a bug. All of these cases are tested.

![Declined payment keeps the hold](images/payment-declined.png)

### Make the weaver visible

Every product page leads with the piece and then the person: "Woven by Narsimha R. in Bhoodan Pochampally, over 14 days." A short story explains what to look for, for example that the feathered edges are the sign of real ikat and not a print, and an "About Pochampally ikat" note explains the tradition. Tiles show the place, not just the price, because "Kanchipuram, Tamil Nadu" carries meaning for a saree buyer.

### Filters that never dead-end

Each filter option shows how many pieces it would give alongside the other active filters. Options that would give zero are greyed out and can't be chosen. Within a facet the options are OR'd (Kanjivaram or Banarasi), and across facets they're AND'd (and red). If someone arrives at an empty combination from a shared link, the page explains why stock is small and offers a one-tap **Remove "Green"** rather than a blank grid.

![No results](images/no-results.png)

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
- **The rack**: the hero shows six sarees hanging side by side, staggered like a shop's display rail. Hovering one lifts it slightly. It's the only decorative motion on the site.

Since a demo has no photography, each saree is drawn from its pattern data (body, border, pallu, motif, zari) with a faint warp-and-weft texture and a soft fold, so the catalogue still looks like cloth. The README and footer say plainly that these are drawings.

## What I'd do next

- Back-in-stock alerts per weaver ("Tell me when Selvi M. finishes her next Kanjivaram").
- Real payment through Razorpay, confirming on the webhook and keeping the same hold logic.
- Test the hold countdown with shoppers. Does a visible timer reassure them, or pressure them?
