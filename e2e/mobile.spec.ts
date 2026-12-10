import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 780 } });

test("on a phone the shop sections stay reachable and nothing scrolls sideways", async ({ page }) => {
  for (const path of ["/", "/sarees", "/sarees/kanjivaram-vermilion-temple", "/bag"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "All sarees" })).toBeVisible();
  await page.goto("/sarees");
  await page.getByRole("button", { name: /^Filters/ }).click();
  await page.getByRole("group", { name: "Fabric" }).getByLabel(/^Cotton/).click();
  await expect(page).toHaveURL(/fabric=Cotton/);
});
