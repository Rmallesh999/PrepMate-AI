import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userPreferences } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, preferencesSchema, passwordSchema } from "@/schemas";
import { verifyPassword, hashPassword, destroySession } from "@/lib/auth";
import { users } from "@/db/schema";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);

    if (body && typeof body === "object" && "currentPassword" in body) {
      if (!rateLimit(`pw:${user.id}`, 10, 60_000)) {
        return ok({ error: "Too many attempts. Try again shortly." }, { status: 429 });
      }
      const parsed = passwordSchema.safeParse(body);
      if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

      const rows = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
      if (!rows[0] || !verifyPassword(parsed.data.currentPassword, rows[0].passwordHash)) {
        return ok({ error: "Your current password is incorrect." }, { status: 400 });
      }
      await db
        .update(users)
        .set({ passwordHash: hashPassword(parsed.data.newPassword), updatedAt: new Date() })
        .where(eq(users.id, user.id));
      await destroySession();
      return ok({ ok: true, signedOut: true });
    }

    const parsed = preferencesSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const [row] = await db
      .insert(userPreferences)
      .values({ userId: user.id, ...parsed.data })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: { ...parsed.data, updatedAt: new Date() },
      })
      .returning();

    return ok({ preferences: row });
  } catch (err) {
    return errorResponse(err);
  }
}


