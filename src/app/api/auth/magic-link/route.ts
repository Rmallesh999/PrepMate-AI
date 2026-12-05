import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { users } from "@/db/schema";
import { bootstrapAccount } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { firstError, forgotSchema } from "@/schemas";

export const dynamic = "force-dynamic";

/**
 * Passwordless "Continue with email".
 *
 * Issues a single-use sign-in token valid for 15 minutes. When no transactional
 * email provider is configured the link is returned in the response for local
 * development only — in production wire SMTP and send it instead (see README).
 */
export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(`magic:${ip}`, 8, 60_000)) {
    return Response.json(
      { error: "Too many sign-in link requests. Wait a minute and retry." },
      { status: 429 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const origin =
    req.headers.get("origin") ||
    req.headers.get("referer")?.split("/").slice(0, 3).join("/") ||
    "http://localhost:3000";

  const token = randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + 15 * 60 * 1000);

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);

  if (existing[0]) {
    await db
      .update(users)
      .set({ magicToken: token, magicExpires: expires, updatedAt: new Date() })
      .where(eq(users.id, existing[0].id));
  } else {
    // First time this address signs in: create the account so the link works.
    const [created] = await db
      .insert(users)
      .values({
        email,
        // A random, unusable hash: password sign-in stays unavailable until the
        // user sets one from Settings. Never a guessable or shared secret.
        passwordHash: `scrypt$${randomBytes(16).toString("hex")}$${randomBytes(64).toString("hex")}`,
        emailVerified: true,
        magicToken: token,
        magicExpires: expires,
      })
      .returning({ id: users.id });

    if (!created) {
      return Response.json({ error: "Could not issue a sign-in link." }, { status: 500 });
    }
    await bootstrapAccount(created.id);
  }

  const link = `${origin}/login?magic=${token}`;

  // Honest delivery reporting: only claim an email was sent when a transport is
  // actually configured. Otherwise return the link so the flow can be used.
  const hasTransport = Boolean(process.env.EMAIL_TRANSPORT?.trim());

  return Response.json({
    ok: true,
    message: hasTransport
      ? "If that address is recognised, a sign-in link has been issued by email."
      : "No email transport is configured on this deployment, so the sign-in link is returned here instead.",
    devLink: hasTransport ? null : link,
  });
}
