import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { SAREES } from "../src/lib/catalog";

/** A piece that is on sale right now, so the suite also works on the live demo. */
export async function availablePiece(request: APIRequestContext, skip: string[] = []) {
  const slugs = SAREES.map((s) => s.slug);
  const res = await request.get(`/api/stock?slugs=${slugs.join(",")}`);
  expect(res.ok()).toBe(true);
  const { status } = (await res.json()) as { status: Record<string, string> };
  const s = SAREES.find((x) => status[x.slug] === "available" && !skip.includes(x.slug));
  if (!s) throw new Error("No saree is on sale right now");
  return s;
}

export async function fillDetails(page: Page) {
  await page.getByLabel("Full name").fill("Ananya Iyer");
  await page.getByLabel("Email").fill("ananya@example.com");
  await page.getByLabel("Mobile number").fill("98450 12345");
  await page.getByLabel("House number and street").fill("12, 4th Cross, Indiranagar");
  await page.getByLabel("PIN code").fill("560038");
  await page.getByLabel("City").fill("Bengaluru");
  await page.getByLabel("State").selectOption("Karnataka");
}
