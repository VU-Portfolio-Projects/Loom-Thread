import { z } from "zod";

const schema = z.object({
  // Postgres connection string: Neon (pooled) on Vercel, the local Docker database otherwise.
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a postgres:// connection string"),
});

let cached: z.infer<typeof schema> | undefined;

/**
 * Validated environment. Read lazily (first request, not import time) so
 * `next build` can prerender the static catalogue without a database.
 */
export function env(): z.infer<typeof schema> {
  if (cached) return cached;
  const parsed = schema.safeParse({ DATABASE_URL: process.env.DATABASE_URL });
  if (!parsed.success) throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => i.message).join("; ")}`);
  cached = parsed.data;
  return cached;
}

/**
 * Neon's URLs say `sslmode=require`, which pg 8 already treats as full
 * certificate verification but warns about on every cold start. Saying
 * `verify-full` keeps the same behaviour without the warning.
 */
export function strictSsl(url: string) {
  const u = new URL(url);
  if (u.searchParams.get("sslmode") === "require") u.searchParams.set("sslmode", "verify-full");
  return u.toString();
}
