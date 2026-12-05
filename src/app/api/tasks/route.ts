import { and, asc, desc, eq, gte, lte, or, ilike, sql } from "drizzle-orm";
import { db } from "@/db";
import { studyTasks } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, taskSchema } from "@/schemas";
import { todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const view = url.searchParams.get("view") ?? "all";
    const q = url.searchParams.get("q")?.trim();
    const subject = url.searchParams.get("subject");
    const priority = url.searchParams.get("priority");
    const sort = url.searchParams.get("sort") ?? "due";
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 500), 1000);

    const today = todayISO();
    const conds = [eq(studyTasks.userId, user.id)];

    if (view === "today") conds.push(eq(studyTasks.dueDate, today));
    if (view === "upcoming")
      conds.push(gte(studyTasks.dueDate, today), eq(studyTasks.isCompleted, false));
    if (view === "completed") conds.push(eq(studyTasks.isCompleted, true));
    if (view === "active") conds.push(eq(studyTasks.isCompleted, false));
    if (q) conds.push(or(ilike(studyTasks.title, `%${q}%`), ilike(studyTasks.description, `%${q}%`))!);
    if (subject && subject !== "all") conds.push(eq(studyTasks.subject, subject));
    if (priority && priority !== "all") conds.push(eq(studyTasks.priority, priority));

    const order =
      sort === "priority"
        ? [desc(sql`case ${studyTasks.priority} when 'Critical' then 4 when 'High' then 3 when 'Medium' then 2 else 1 end`), asc(studyTasks.dueDate)]
        : sort === "created"
          ? [desc(studyTasks.createdAt)]
          : [asc(studyTasks.dueDate), asc(studyTasks.startTime)];

    const rows = await db
      .select()
      .from(studyTasks)
      .where(and(...conds))
      .orderBy(...order)
      .limit(limit);

    return ok({ tasks: rows });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = taskSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const [row] = await db
      .insert(studyTasks)
      .values({
        userId: user.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        subject: parsed.data.subject || "General",
        category: parsed.data.category || "Study",
        priority: parsed.data.priority ?? "Medium",
        dueDate: parsed.data.dueDate ?? null,
        startTime: parsed.data.startTime ?? null,
        endTime: parsed.data.endTime ?? null,
        estMinutes: parsed.data.estMinutes ?? 45,
        notes: parsed.data.notes || null,
      })
      .returning();

    return ok({ task: row }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
