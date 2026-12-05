import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { firstError, resetSchema } from "@/schemas";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit(`reset:${clientIp(req)}`, 8, 60_000)) {
    return Response.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.resetToken, parsed.data.token),
        gt(users.resetExpires, new Date()),
      ),
    )
    .limit(1);

  if (!rows[0]) {
    return Response.json({ error: "This reset link is invalid or has expired." }, { status: 400 });
  }

  await db
    .update(users)
    .set({
      passwordHash: hashPassword(parsed.data.password),
      resetToken: null,
      resetExpires: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, rows[0].id));

  // Revoke every existing session for this account after a password reset.
  await db.delete(sessions).where(eq(sessions.userId, rows[0].id));

  return Response.json({ ok: true });
}
