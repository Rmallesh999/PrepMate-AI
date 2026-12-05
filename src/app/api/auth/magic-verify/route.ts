import { and, eq, gt, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({ token: z.string().min(10, "Invalid sign-in link") });

/** Exchanges a magic-link token for a session. Single use, 15-minute validity. */
export async function POST(req: Request) {
  if (!rateLimit(`magicverify:${clientIp(req)}`, 20, 60_000)) {
    return Response.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid link." }, { status: 400 });
  }

  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.magicToken, parsed.data.token),
        gt(users.magicExpires, new Date()),
        isNotNull(users.magicToken),
      ),
    )
    .limit(1);

  const user = rows[0];
  if (!user) {
    return Response.json(
      { error: "This sign-in link is invalid or has expired. Request a new one." },
      { status: 400 },
    );
  }

  // Single use: clear the token before opening the session.
  await db
    .update(users)
    .set({ magicToken: null, magicExpires: null, updatedAt: new Date() })
    .where(eq(users.id, user.id));

  await createSession(user.id, req.headers.get("user-agent"));

  const { profiles } = await import("@/db/schema");
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);

  return Response.json({ ok: true, onboarded: profile?.onboarded ?? false });
}
