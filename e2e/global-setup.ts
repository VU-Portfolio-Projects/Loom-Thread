import { existsSync } from "node:fs";
import { Pool } from "pg";
import { restockDemo } from "../src/lib/shop";

/** Locally, start every run from the demo's opening stock. Against a deployed site, leave its data alone. */
export default async function setup() {
  if (process.env.E2E_BASE_URL) return;
  if (!process.env.DATABASE_URL && existsSync(".env.production.local")) process.loadEnvFile(".env.production.local");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  await pool.query("DELETE FROM holds");
  await restockDemo(pool);
  await pool.end();
}
