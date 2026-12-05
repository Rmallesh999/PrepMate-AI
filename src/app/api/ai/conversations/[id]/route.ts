import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aiConversations, aiMessages } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { z } from "zod";
import { firstError } from "@/schemas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const owned = (id: string, userId: string) =>
  and(eq(aiConversations.id, id), eq(aiConversations.userId, userId));

export async function GET(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const rows = await db.select().from(aiConversations).where(owned(id, user.id)).limit(1);
    if (!rows[0]) return ok({ error: "Conversation not found." }, { status: 404 });

    const messages = await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.conversationId, id))
      .orderBy(asc(aiMessages.createdAt))
      .limit(500);

    return ok({ conversation: rows[0], messages });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = z
      .object({ title: z.string().min(1).max(120), mode: z.string().max(40).optional(), level: z.string().max(20).optional() })
      .safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const [row] = await db
      .update(aiConversations)
      .set({
        title: parsed.data.title,
        ...(parsed.data.mode ? { mode: parsed.data.mode } : {}),
        ...(parsed.data.level ? { level: parsed.data.level } : {}),
        updatedAt: new Date(),
      })
      .where(owned(id, user.id))
      .returning();
    if (!row) return ok({ error: "Conversation not found." }, { status: 404 });
    return ok({ conversation: row });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db.delete(aiConversations).where(owned(id, user.id));
    return ok({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
