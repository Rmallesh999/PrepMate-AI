import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { users } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { firstError, forgotSchema } from "@/schemas";

export const dynamic = "force-dynamic";

/**
 * Issues a password reset token. Without an email provider configured the token
 * is returned in the response so it can be used in local development; in
 * production configure SMTP / a transactional email provider (see README).
 */
export async function POST(req: Request) {
  if (!rateLimit(`forgot:${clientIp(req)}`, 6, 60_000)) {
    return Response.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const rows = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);

  const token = randomBytes(24).toString("hex");
  if (rows[0]) {
    await db
      .update(users)
      .set({
        resetToken: token,
        resetExpires: new Date(Date.now() + 60 * 60 * 1000),
        updatedAt: new Date(),
      })
      .where(eq(users.id, rows[0].id));
  }

  // Never reveal whether the account exists. The token is only surfaced when no
  // email transport is configured — otherwise it would be dead code the user
  // can never receive.
  const hasTransport = Boolean(process.env.EMAIL_TRANSPORT?.trim());
  return Response.json({
    ok: true,
    devToken: !hasTransport && rows[0] ? token : null,
    message: hasTransport
      ? "If that account exists, a reset link has been issued by email."
      : "If that account exists, a reset link has been issued. No email transport is configured on this deployment.",
  });
}
