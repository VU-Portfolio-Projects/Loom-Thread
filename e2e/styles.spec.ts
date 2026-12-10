import { expect, test } from "@playwright/test";

// Fails if the production build ships without its stylesheet: every behaviour
// test could still pass on an unstyled page.
test("the production build is styled", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toBeVisible();
  expect(await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(40);
  expect(await h1.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Archivo");
  // The hero is an indigo field, and the header sticks.
  expect(await page.locator(".hero").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(30, 42, 92)");
  expect(await page.locator(".hdr").evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
});

test("dark mode switches the palette", async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto("/sarees");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(13, 17, 32)");
  await ctx.close();
});
