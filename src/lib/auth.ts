import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { eq, and, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, profiles, userPreferences } from "@/db/schema";

export const SESSION_COOKIE = "pm_session";
const SESSION_TTL_DAYS = 30;

/* ----------------------------- passwords ---------------------------- */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hash] = parts;
  try {
    const derived = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/* ------------------------------ sessions ---------------------------- */

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string, userAgent?: string | null) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt,
    userAgent: userAgent?.slice(0, 300) ?? null,
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  return expiresAt;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  store.delete(SESSION_COOKIE);
}

export type AuthUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  fullName: string | null;
  onboarded: boolean;
  targetRole: string;
  guidedTourStatus: string;
};

async function loadUserFromCookie(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      emailVerified: users.emailVerified,
      fullName: profiles.fullName,
      onboarded: profiles.onboarded,
      targetRole: profiles.targetRole,
      guidedTourStatus: userPreferences.guidedTourStatus,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    emailVerified: row.emailVerified,
    fullName: row.fullName,
    onboarded: row.onboarded ?? false,
    targetRole: row.targetRole ?? "Frontend Developer",
    guidedTourStatus: row.guidedTourStatus ?? "pending",
  };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  return loadUserFromCookie();
}

/** For API routes: returns the user or throws a Response-shaped error. */
export async function requireUser(): Promise<AuthUser> {
  const user = await loadUserFromCookie();
  if (!user) {
    throw new ApiError(401, "Your session has expired. Please sign in again.");
  }
  return user;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Creates the rows every new account needs. */
export async function bootstrapAccount(userId: string) {
  await db.insert(userPreferences).values({ userId }).onConflictDoNothing();
  await db
    .insert(profiles)
    .values({ userId })
    .onConflictDoNothing();
}
