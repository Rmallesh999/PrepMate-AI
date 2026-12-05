import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { aiConversations, aiMessages, profiles, skills } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, chatSchema } from "@/schemas";
import { completeChat, aiConfigStatus, type ChatMessage } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";
import { TEACHING_MODES, type TeachingModeId } from "@/lib/constants";

export const dynamic = "force-dynamic";

const MODE_INSTRUCTIONS: Record<TeachingModeId, string> = {
  beginner: "Explain in plain language a first-year student can follow. Avoid jargon; if you must use a term, define it immediately.",
  step: "Break the answer into numbered steps, each one doing exactly one thing.",
  interview: "Give a spoken-style interview answer: direct, structured, 60-90 seconds when read aloud.",
  code: "Walk through the code line by line, explaining intent, control flow and complexity.",
  debug: "Act as a debugging partner: ask for or infer the smallest reproducible case, then locate the root cause and show the fix.",
  practice: "Generate practice questions the student can attempt, with a one-line hint each — do not reveal full solutions unless asked.",
  revision: "Produce a fast revision sheet: key points, common traps, and a 3-line summary.",
};

function buildSystemPrompt(mode: string, level: string, context: string): string {
  const modeLine =
    MODE_INSTRUCTIONS[mode as TeachingModeId] ?? MODE_INSTRUCTIONS.beginner;
  const modeLabel =
    TEACHING_MODES.find((m) => m.id === mode)?.label ?? "Beginner explanation";

  return `You are PrepMate AI, a placement preparation assistant for engineering students.

Teaching mode: ${modeLabel} — ${modeLine}
Student level: ${level}

Rules:
- Cover: C++, Python, JavaScript, TypeScript, React, SQL, DBMS, data structures, algorithms, operating systems, computer networks, OOP, generative AI and AI engineering.
- Pitch every explanation at the stated level; ${level === "Beginner" ? "assume no prior exposure" : "assume solid fundamentals"}.
- Never claim to have executed code or run tests — you cannot run anything here.
- If you are unsure, say so explicitly instead of inventing references, APIs or benchmarks.
- Use markdown. Put code in fenced blocks with the language tag.
- Keep answers focused; prefer a short example over a long lecture.

Student profile: ${context || "No profile details supplied."}`;
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!rateLimit(`chat:${user.id}`, 20, 60_000)) {
      return ok({ error: "You are sending messages too quickly. Wait a minute." }, { status: 429 });
    }

    const body = await req.json().catch(() => null);
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const data = parsed.data;
    const status = aiConfigStatus();

    // Persist the user's message even when no provider is configured, so the
    // conversation history stays honest and complete.
    // Never trust a client-supplied conversation id: it must belong to this user.
    let conversationId = data.conversationId;
    if (conversationId) {
      const owned = await db
        .select({ id: aiConversations.id })
        .from(aiConversations)
        .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.userId, user.id)))
        .limit(1);
      if (!owned[0]) conversationId = undefined;
    }

    if (!conversationId) {
      const title =
        data.title || data.message.trim().slice(0, 60) || "New conversation";
      const [created] = await db
        .insert(aiConversations)
        .values({
          userId: user.id,
          title,
          mode: data.mode || "beginner",
          level: data.level || "Beginner",
        })
        .returning();
      conversationId = created?.id;
    }

    if (!conversationId) {
      return ok({ error: "Could not open a conversation." }, { status: 500 });
    }

    await db.insert(aiMessages).values({
      conversationId,
      userId: user.id,
      role: "user",
      content: data.message,
    });

    if (!status.configured) {
      return ok({
        conversationId,
        configured: false,
        code: "not_configured",
        message: status.message,
      });
    }

    const history = await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.conversationId, conversationId))
      .orderBy(desc(aiMessages.createdAt))
      .limit(20);

    const context = await buildStudentContext(user.id);

    const messages: ChatMessage[] = [
      {
        role: "system",
        content: buildSystemPrompt(data.mode || "beginner", data.level || "Beginner", context),
      },
      ...history
        .reverse()
        .slice(-12)
        .map((m) => ({
          role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
          content: m.content,
        })),
    ];

    const result = await completeChat(messages, { temperature: 0.5, maxTokens: 1800 });

    if (!result.ok) {
      return ok(
        { conversationId, configured: true, code: result.code, error: result.message },
        { status: result.code === "rate_limited" ? 429 : 502 },
      );
    }

    const [saved] = await db
      .insert(aiMessages)
      .values({
        conversationId,
        userId: user.id,
        role: "assistant",
        content: result.text,
      })
      .returning();

    await db
      .update(aiConversations)
      .set({ updatedAt: new Date() })
      .where(eq(aiConversations.id, conversationId));

    return ok({ conversationId, configured: true, message: saved });
  } catch (err) {
    return errorResponse(err);
  }
}

async function buildStudentContext(userId: string): Promise<string> {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);
  const skillRows = await db
    .select({ name: skills.name, proficiency: skills.proficiency })
    .from(skills)
    .where(eq(skills.userId, userId))
    .limit(30);

  const parts: string[] = [];
  if (profile?.targetRole) parts.push(`Target role: ${profile.targetRole}`);
  if (profile?.degree) parts.push(`Degree: ${profile.degree}`);
  if (skillRows.length)
    parts.push(
      `Skills: ${skillRows.map((s) => `${s.name} (${s.proficiency})`).join(", ")}`,
    );
  return parts.join(" · ");
}
