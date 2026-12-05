import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aiConversations, aiMessages } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, chatSchema } from "@/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.userId, user.id))
      .orderBy(desc(aiConversations.updatedAt))
      .limit(100);

    const counts = await db
      .select({ conversationId: aiMessages.conversationId })
      .from(aiMessages)
      .where(eq(aiMessages.userId, user.id));

    const map = new Map<string, number>();
    for (const m of counts) map.set(m.conversationId, (map.get(m.conversationId) ?? 0) + 1);

    return ok({
      conversations: rows.map((c) => ({ ...c, messageCount: map.get(c.id) ?? 0 })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => ({}));
    const parsed = chatSchema.pick({ mode: true, level: true, title: true }).safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const [row] = await db
      .insert(aiConversations)
      .values({
        userId: user.id,
        title: parsed.data.title || "New conversation",
        mode: parsed.data.mode || "beginner",
        level: parsed.data.level || "Beginner",
      })
      .returning();
    return ok({ conversation: row }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
