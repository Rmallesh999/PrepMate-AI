import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { interviewSessions, interviewAnswers } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, interviewStartSchema } from "@/schemas";
import { pickQuestion } from "@/lib/question-bank";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, user.id))
      .orderBy(desc(interviewSessions.startedAt))
      .limit(100);

    const answers = await db
      .select({ sessionId: interviewAnswers.sessionId })
      .from(interviewAnswers)
      .where(eq(interviewAnswers.userId, user.id));

    const counts = new Map<string, number>();
    for (const a of answers) counts.set(a.sessionId, (counts.get(a.sessionId) ?? 0) + 1);

    return ok({
      sessions: rows.map((s) => ({ ...s, answerCount: counts.get(s.id) ?? 0 })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = interviewStartSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const { category, topic, difficulty } = parsed.data;
    const [row] = await db
      .insert(interviewSessions)
      .values({
        userId: user.id,
        category,
        topic,
        difficulty: difficulty ?? "Medium",
      })
      .returning();

    const question = pickQuestion(category, topic, difficulty ?? "Medium", 0);
    return ok({ session: row, question }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
