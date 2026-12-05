import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { studyTasks, studySessions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, taskSchema } from "@/schemas";
import { todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function owned(id: string, userId: string) {
  return and(eq(studyTasks.id, id), eq(studyTasks.userId, userId));
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = taskSchema.partial().safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const existing = await db.select().from(studyTasks).where(owned(id, user.id)).limit(1);
    if (!existing[0]) return ok({ error: "Task not found." }, { status: 404 });

    const d = parsed.data;
    const wasCompleted = existing[0].isCompleted;
    const willComplete = d.isCompleted ?? wasCompleted;

    const [row] = await db
      .update(studyTasks)
      .set({
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.description !== undefined ? { description: d.description || null } : {}),
        ...(d.subject !== undefined ? { subject: d.subject || "General" } : {}),
        ...(d.category !== undefined ? { category: d.category || "Study" } : {}),
        ...(d.priority !== undefined ? { priority: d.priority } : {}),
        ...(d.dueDate !== undefined ? { dueDate: d.dueDate ?? null } : {}),
        ...(d.startTime !== undefined ? { startTime: d.startTime ?? null } : {}),
        ...(d.endTime !== undefined ? { endTime: d.endTime ?? null } : {}),
        ...(d.estMinutes !== undefined ? { estMinutes: d.estMinutes } : {}),
        ...(d.notes !== undefined ? { notes: d.notes || null } : {}),
        ...(d.isCompleted !== undefined
          ? {
              isCompleted: d.isCompleted,
              completedAt: d.isCompleted ? new Date() : null,
            }
          : {}),
        updatedAt: new Date(),
      })
      .where(owned(id, user.id))
      .returning();

    // Keep study-hour records honest: log time when a task is completed,
    // remove it again if the completion is undone.
    if (d.isCompleted !== undefined && d.isCompleted !== wasCompleted) {
      if (d.isCompleted) {
        await db.insert(studySessions).values({
          userId: user.id,
          subject: row?.subject ?? "General",
          minutes: row?.estMinutes ?? 45,
          studiedOn: todayISO(),
          notes: `task:${id}`,
        });
      } else {
        await db
          .delete(studySessions)
          .where(
            and(
              eq(studySessions.userId, user.id),
              eq(studySessions.notes, `task:${id}`),
              eq(studySessions.studiedOn, todayISO()),
            ),
          );
      }
    }

    return ok({ task: row });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db.delete(studyTasks).where(owned(id, user.id));
    await db
      .delete(studySessions)
      .where(and(eq(studySessions.userId, user.id), eq(studySessions.notes, `task:${id}`)));
    return ok({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
