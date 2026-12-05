import { existsSync } from "node:fs";
import { config as loadEnv } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load local env files without overriding already-set environment variables
// (for example Vercel, CI/CD, or an inline shell DATABASE_URL).
if (existsSync(".env.local")) {
  loadEnv({ path: ".env.local", quiet: true });
}
if (existsSync(".env")) {
  loadEnv({ path: ".env", quiet: true });
}

function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) {
    throw new Error(
      "DATABASE_URL environment variable is required. Set it in your shell, .env.local, or .env.",
    );
  }

  try {
    const url = new URL(raw);
    const isLocalHost =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "::1" ||
      url.hostname === "[::1]";

    // Neon and other hosted PostgreSQL providers require TLS/SSL.
    if (!isLocalHost && !url.searchParams.has("sslmode") && !url.searchParams.has("ssl")) {
      url.searchParams.set("sslmode", "verify-full");
    }

    return url.toString();
  } catch {
    return raw;
  }
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  strict: true,
  verbose: true,
  dbCredentials: {
    url: resolveDatabaseUrl(),
  },
});
