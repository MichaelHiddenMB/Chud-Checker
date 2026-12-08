import "server-only";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

const g = globalThis as unknown as { __chudDb?: Promise<DB> };

const MIGRATIONS = path.join(process.cwd(), "drizzle");

/**
 * Production: Neon over HTTP (DATABASE_URL).
 * Local dev with no DATABASE_URL: an embedded PGlite database in ./.pglite,
 * migrated automatically, so the app runs with zero setup.
 */
async function connect(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    return drizzle(neon(url), { schema }) as unknown as DB;
  }
  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_PGLITE) {
    throw new Error("DATABASE_URL is not set");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".pglite");
  const db = drizzle(new PGlite(dir), { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db as unknown as DB;
}

async function seed(db: DB) {
  await db
    .insert(schema.users)
    .values([
      { id: "michael", displayName: "Michael" },
      { id: "sara", displayName: "Sara" },
    ])
    .onConflictDoNothing();
  return db;
}

export function getDb(): Promise<DB> {
  if (!g.__chudDb) {
    g.__chudDb = connect().then(seed);
    g.__chudDb.catch(() => {
      g.__chudDb = undefined;
    });
  }
  return g.__chudDb;
}

export { schema };
