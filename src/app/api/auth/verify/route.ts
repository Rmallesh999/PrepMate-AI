import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { firstError, verifySchema } from "@/schemas";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.verificationToken, parsed.data.token))
    .limit(1);

  if (!rows[0]) {
    return Response.json({ error: "This verification link is invalid or already used." }, { status: 400 });
  }

  await db
    .update(users)
    .set({ emailVerified: true, verificationToken: null, updatedAt: new Date() })
    .where(eq(users.id, rows[0].id));

  return Response.json({ ok: true });
}
