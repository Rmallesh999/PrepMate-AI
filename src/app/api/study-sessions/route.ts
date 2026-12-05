import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { studySessions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { todayISO } from "@/lib/format";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  subject: z.string().min(1).max(80),
  minutes: z.number().int().min(5).max(720),
  studiedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().max(400).optional().or(z.literal("")),
});

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const since = url.searchParams.get("since");
    const rows = await db
      .select()
      .from(studySessions)
      .where(
        since
          ? and(eq(studySessions.userId, user.id), gte(studySessions.studiedOn, since))
          : eq(studySessions.userId, user.id),
      )
      .orderBy(desc(studySessions.studiedOn))
      .limit(400);
    return ok({ sessions: rows });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return ok({ error: parsed.error.issues[0]?.message ?? "Invalid entry." }, { status: 400 });
    }
    const [row] = await db
      .insert(studySessions)
      .values({
        userId: user.id,
        subject: parsed.data.subject,
        minutes: parsed.data.minutes,
        studiedOn: parsed.data.studiedOn ?? todayISO(),
        notes: parsed.data.notes || null,
      })
      .returning();
    return ok({ session: row }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
