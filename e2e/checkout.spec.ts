import { expect, test } from "@playwright/test";
import { availablePiece, fillDetails } from "./helpers";

test("a shopper buys a one-of-a-kind saree, and everyone else sees it held, then sold", async ({ page, browser, request }) => {
  const s = await availablePiece(request);
  await page.goto(`/sarees/${s.slug}`);
  await expect(page.getByRole("heading", { level: 1, name: s.name })).toBeVisible();
  await expect(page.getByText("One of a kind", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add to bag" }).click();
  await page.getByRole("link", { name: "In your bag: check out" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Your bag" })).toBeVisible();
  await expect(page.locator(".steps li[aria-current=step]")).toHaveText("Bag");
  await page.getByRole("button", { name: "Continue to delivery" }).click();

  // Every mistake is explained at once.
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.locator(".field .err")).toHaveCount(7);
  await expect(page.getByLabel("Full name")).toBeFocused();

  await fillDetails(page);
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Payment" })).toBeVisible();
  await expect(page.getByTestId("hold-timer")).toHaveText(/^(10:00|9:5\d)$/);

  // Someone else, in another browser, sees the piece held.
  const other = await browser.newContext();
  const theirs = await other.newPage();
  await theirs.goto(`/sarees/${s.slug}`);
  await expect(theirs.getByText("Someone is checking out with this one")).toBeVisible();
  await expect(theirs.getByRole("button", { name: "Unavailable right now" })).toBeDisabled();

  // A declined card keeps the hold.
  await page.getByLabel("Card number").fill("4000 0000 0000 0002");
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page.locator(".alert[role=alert]")).toContainText("declined");

  await page.getByLabel("Card number").fill("4111 1111 1111 1111");
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Thank you, Ananya." })).toBeVisible();
  await expect(page.getByText(/Order LT-\d{4}-[0-9A-F]{6} is confirmed/)).toBeVisible();
  // The public order page never shows contact details.
  await expect(page.locator("main")).not.toContainText("98450");
  await expect(page.locator("main")).not.toContainText("Indiranagar");

  await theirs.reload();
  await expect(theirs.getByText("This piece has found its home")).toBeVisible();
  await other.close();
});

test("two shoppers race for the same piece: one gets it, the other is told plainly", async ({ browser, request }) => {
  const s = await availablePiece(request);
  const [a, b] = await Promise.all([browser.newContext(), browser.newContext()]);
  const pages = await Promise.all([a.newPage(), b.newPage()]);
  for (const p of pages) {
    await p.goto(`/sarees/${s.slug}`);
    await p.getByRole("button", { name: "Add to bag" }).click();
    await p.goto("/bag");
    await p.getByRole("button", { name: "Continue to delivery" }).click();
    await fillDetails(p);
  }
  await Promise.all(pages.map((p) => p.getByRole("button", { name: "Continue to payment" }).click()));
  const outcomes = await Promise.all(
    pages.map(async (p) => {
      const won = p.getByRole("heading", { level: 1, name: "Payment" });
      const lost = p.locator(".alert[role=alert]").filter({ hasText: "someone else's checkout" });
      await expect(won.or(lost)).toBeVisible();
      return (await won.isVisible()) ? "won" : "lost";
    }),
  );
  expect(outcomes.sort()).toEqual(["lost", "won"]);
  await Promise.all([a.close(), b.close()]);
});
