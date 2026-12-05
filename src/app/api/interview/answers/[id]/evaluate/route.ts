import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { interviewAnswers, interviewSessions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { completeChat, aiConfigStatus } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/**
 * AI evaluation of a saved answer. Clearly separated from objective results:
 * the response is labelled `source: "ai"` and only produced when a provider
 * is configured.
 */
export async function POST(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;

    if (!rateLimit(`evaluate:${user.id}`, 8, 60_000)) {
      return ok({ error: "You are evaluating answers too quickly. Wait a minute." }, { status: 429 });
    }
    if (!aiConfigStatus().configured) {
      return ok(
        {
          error:
            "AI feedback is unavailable because no AI provider is configured on this deployment. Your saved answer is still stored.",
          configured: false,
        },
        { status: 503 },
      );
    }

    const rows = await db
      .select()
      .from(interviewAnswers)
      .where(and(eq(interviewAnswers.id, id), eq(interviewAnswers.userId, user.id)))
      .limit(1);
    const answer = rows[0];
    if (!answer) return ok({ error: "Answer not found." }, { status: 404 });

    const [session] = await db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.id, answer.sessionId))
      .limit(1);

    const result = await completeChat(
      [
        {
          role: "system",
          content: `You are PrepMate AI, a placement interview coach for engineering students in India.
Evaluate the candidate's answer to the interview question below.

Respond in markdown with exactly these sections:
## Verdict — one line: Strong / Adequate / Needs work
## Missing concepts — bullet list of what is absent
## Improved answer — a model answer in 80-140 words
## Next step — one concrete action the candidate can take today

Be specific and honest. Do not invent facts, libraries or benchmarks. If the answer is vague, say so plainly.`,
        },
        {
          role: "user",
          content: `Category: ${session?.category ?? "technical"}\nTopic: ${session?.topic ?? "-"}\nDifficulty: ${session?.difficulty ?? "Medium"}\n\nQuestion: ${answer.question}\n\nCandidate answer:\n${answer.answer || "(no answer written)"}`,
        },
      ],
      { temperature: 0.3, maxTokens: 1100 },
    );

    if (!result.ok) {
      return ok({ error: result.message, configured: true, code: result.code }, { status: 502 });
    }

    const scoreMatch = result.text.match(/verdict[^a-z]*(strong|adequate|needs work)/i);
    const score = scoreMatch
      ? scoreMatch[1].toLowerCase() === "strong"
        ? 85
        : scoreMatch[1].toLowerCase() === "adequate"
          ? 65
          : 40
      : null;

    const [updated] = await db
      .update(interviewAnswers)
      .set({ aiFeedback: result.text, aiScore: score, updatedAt: new Date() })
      .where(eq(interviewAnswers.id, id))
      .returning();

    return ok({ answer: updated, source: "ai" });
  } catch (err) {
    return errorResponse(err);
  }
}
