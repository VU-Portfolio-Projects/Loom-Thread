import { existsSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client, Pool } from "pg";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

/**
 * The shop's tests run against a real Postgres, because the guarantees they
 * check (row locks, ON CONFLICT, CHECK constraints) are Postgres's own.
 * TEST_DATABASE_URL names a throwaway database (default: `loom_test` on the
 * local Docker container); it is created if missing and migrated from drizzle/.
 */
export default async function setup(project: TestProject) {
  if (!process.env.TEST_DATABASE_URL && existsSync(".env.test.local")) process.loadEnvFile(".env.test.local");
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("Set TEST_DATABASE_URL (see .env.example) to a Postgres database the tests may wipe.");
  const target = new URL(url);
  const name = target.pathname.slice(1);
  if (!/^[a-z0-9_]*test[a-z0-9_]*$/.test(name)) throw new Error(`Refusing to run tests against "${name}": the database name must contain "test".`);

  const admin = new URL(url);
  admin.pathname = "/postgres";
  const c = new Client({ connectionString: admin.toString() });
  await c.connect();
  const exists = await c.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
  if (exists.rowCount === 0) await c.query(`CREATE DATABASE "${name}"`);
  await c.end();

  const pool = new Pool({ connectionString: url, max: 1 });
  await migrate(drizzle({ client: pool }), { migrationsFolder: "./drizzle" });
  await pool.end();
  project.provide("databaseUrl", url);
}
