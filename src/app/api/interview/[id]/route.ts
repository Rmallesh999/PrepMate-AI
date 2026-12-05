import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { interviewSessions, interviewAnswers } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, interviewAnswerSchema } from "@/schemas";
import { pickQuestion, questionCount } from "@/lib/question-bank";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const owned = (id: string, userId: string) =>
  and(eq(interviewSessions.id, id), eq(interviewSessions.userId, userId));

export async function GET(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const rows = await db.select().from(interviewSessions).where(owned(id, user.id)).limit(1);
    const session = rows[0];
    if (!session) return ok({ error: "Session not found." }, { status: 404 });

    const answers = await db
      .select()
      .from(interviewAnswers)
      .where(eq(interviewAnswers.sessionId, id))
      .orderBy(asc(interviewAnswers.createdAt));

    return ok({ session, answers });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const status = typeof body.status === "string" ? body.status : "completed";

    const [row] = await db
      .update(interviewSessions)
      .set({
        status,
        endedAt: status === "completed" ? new Date() : null,
      })
      .where(owned(id, user.id))
      .returning();
    if (!row) return ok({ error: "Session not found." }, { status: 404 });
    return ok({ session: row });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db.delete(interviewSessions).where(owned(id, user.id));
    return ok({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Saves an answer and returns the next question from the bank. */
export async function POST(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = interviewAnswerSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const rows = await db.select().from(interviewSessions).where(owned(id, user.id)).limit(1);
    const session = rows[0];
    if (!session) return ok({ error: "Session not found." }, { status: 404 });

    const [answer] = await db
      .insert(interviewAnswers)
      .values({
        sessionId: id,
        userId: user.id,
        question: parsed.data.question,
        answer: parsed.data.answer || null,
      })
      .returning();

    const category = session.category === "hr" ? "hr" : "technical";
    const total = questionCount(category, session.topic);
    const answered = await countAnswers(id);
    const next = pickQuestion(
      category,
      session.topic,
      session.difficulty,
      total ? answered : 0,
    );

    return ok({ answer, question: next }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

async function countAnswers(sessionId: string): Promise<number> {
  const rows = await db
    .select({ id: interviewAnswers.id })
    .from(interviewAnswers)
    .where(eq(interviewAnswers.sessionId, sessionId));
  return rows.length;
}
