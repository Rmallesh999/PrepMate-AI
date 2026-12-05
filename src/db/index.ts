import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

function resolvePoolSsl(connectionString: string): PoolConfig["ssl"] {
  try {
    const url = new URL(connectionString);
    // Respect explicit ssl or sslmode query parameters when provided.
    if (url.searchParams.has("sslmode") || url.searchParams.has("ssl")) {
      return undefined;
    }
    const isLocalHost =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "::1" ||
      url.hostname === "[::1]";
    if (!isLocalHost) {
      return { rejectUnauthorized: true };
    }
  } catch {
    // Fall back to pg's default connection string parsing.
  }
  return undefined;
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

const ssl = resolvePoolSsl(databaseUrl);

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    ...(ssl !== undefined ? { ssl } : {}),
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
