import { expect, test } from "@playwright/test";
import { availablePiece, fillDetails } from "./helpers";

// Screenshots of the key screens for review and the README. Off by default:
// SCREENSHOTS=<folder> npx playwright test e2e/screens.spec.ts
const dir = process.env.SCREENSHOTS;
test.skip(!dir, "set SCREENSHOTS to a folder to take screenshots");

for (const scheme of ["light", "dark"] as const) {
  for (const width of [360, 1440]) {
    test(`key screens, ${scheme}, ${width}px`, async ({ browser, request }) => {
      const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width, height: width < 500 ? 780 : 900 } });
      const page = await ctx.newPage();
      const shot = (name: string, fullPage = true) => page.screenshot({ path: `${dir}/${name}-${width}-${scheme}.png`, fullPage });
      await page.goto("/");
      await expect(page.getByTestId("ledger-available")).not.toHaveText("–");
      await shot("home", false);
      await page.goto("/sarees?fabric=Silk");
      await expect(page.getByRole("button", { name: "Remove filter: Silk" })).toBeVisible();
      await shot("listing", false);
      await page.goto("/sarees/kanjivaram-vermilion-temple");
      await shot("product");
      const s = await availablePiece(request);
      await page.goto(`/sarees/${s.slug}`);
      await page.getByRole("button", { name: "Add to bag" }).click();
      await page.goto("/bag");
      await page.getByRole("button", { name: "Continue to delivery" }).click();
      await page.getByRole("button", { name: "Continue to payment" }).click();
      await expect(page.locator(".field .err").first()).toBeVisible();
      await shot("checkout-errors", false);
      await fillDetails(page);
      await page.getByRole("button", { name: "Continue to payment" }).click();
      await expect(page.getByTestId("hold-timer")).toBeVisible();
      await shot("payment", false);
      await page.getByLabel("Card number").fill("4111 1111 1111 1111");
      await page.getByRole("button", { name: /^Pay / }).click();
      await expect(page.getByRole("heading", { level: 1, name: /Thank you/ })).toBeVisible();
      await shot("order-confirmed", false);
      await ctx.close();
    });
  }
}
