import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { env, strictSsl } from "./env";

const globalForDb = globalThis as unknown as { __loomPool?: Pool };

/**
 * One small `pg` pool per server instance. On Vercel, `attachDatabasePool`
 * lets Fluid Compute close idle connections before an instance is suspended.
 * Reads `DATABASE_URL`: Neon's pooled URL in production, the local Docker
 * Postgres in development and local production runs.
 */
export function shopDb(): Pool {
  if (globalForDb.__loomPool) return globalForDb.__loomPool;
  const pool = new Pool({ connectionString: strictSsl(env().DATABASE_URL), max: 5 });
  attachDatabasePool(pool);
  globalForDb.__loomPool = pool;
  return pool;
}

