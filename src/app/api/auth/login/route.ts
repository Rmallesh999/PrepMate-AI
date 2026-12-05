import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { firstError, loginSchema } from "@/schemas";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(`login:${ip}`, 12, 60_000)) {
    return Response.json({ error: "Too many sign-in attempts. Wait a minute and retry." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];

  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  if (process.env.REQUIRE_EMAIL_VERIFICATION === "true" && !user.emailVerified) {
    return Response.json(
      { error: "Verify your email first. Check your inbox for the verification link." },
      { status: 403 },
    );
  }

  await createSession(user.id, req.headers.get("user-agent"));
  return Response.json({ ok: true });
}
