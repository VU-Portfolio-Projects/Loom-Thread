import { expect, test } from "@playwright/test";

// Product pages are static and indexable: the full product, its metadata and
// structured data are in the HTML, with no JavaScript and no database needed.
test("product pages are static HTML with SEO metadata", async ({ request }) => {
  const res = await request.get("/sarees/pochampally-indigo-ikat");
  expect(res.status()).toBe(200);
  const cache = res.headers()["cache-control"] ?? "";
  expect(cache).not.toMatch(/no-store|private/);
  const html = await res.text();
  expect(html).toContain("<h1");
  expect(html).toContain("Indigo Pochampally");
  expect(html).toMatch(/<link rel="canonical" href="[^"]*\/sarees\/pochampally-indigo-ikat"/);
  expect(html).toContain('"@type":"Product"');
  expect(html).toContain("Woven by");
  expect(html).not.toMatch(/name="robots" content="noindex/);
});

test("the sitemap lists every saree and robots keeps checkout out of the index", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap.match(/\/sarees\/[a-z-]+<\/loc>/g)?.length).toBe(20);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /bag");
  expect(robots).toContain("Disallow: /order/");
});

test("the nightly restock cannot be called from outside", async ({ request }) => {
  const res = await request.post("/api/restock");
  expect(res.ok()).toBe(false);
});

test("the listing is in the static HTML too, not only after JavaScript runs", async ({ request }) => {
  const html = await (await request.get("/sarees")).text();
  expect(html).toContain("All sarees");
  expect(html.match(/href="\/sarees\/[a-z-]+"/g)?.length).toBeGreaterThanOrEqual(20);
});
