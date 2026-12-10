import { Pool } from "pg";
import { afterAll, beforeEach, inject } from "vitest";
import { restockDemo } from "@/lib/shop";

/** A pool on the test database, wiped and restocked before every test. Big enough for real concurrency. */
export function testDb(max = 30) {
  const pool = new Pool({ connectionString: inject("databaseUrl"), max });
  beforeEach(async () => {
    await pool.query("TRUNCATE holds, orders, stock");
    await restockDemo(pool);
  });
  afterAll(() => pool.end());
  return pool;
}
