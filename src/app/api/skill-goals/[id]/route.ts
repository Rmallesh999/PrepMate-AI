import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { skillGoals } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, skillGoalSchema } from "@/schemas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = skillGoalSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const [row] = await db
      .insert(skillGoals)
      .values({
        userId: user.id,
        skillId: parsed.data.skillId,
        title: parsed.data.title,
        targetLevel: parsed.data.targetLevel ?? "Intermediate",
        dueDate: parsed.data.dueDate ?? null,
        completed: parsed.data.completed ?? false,
      })
      .returning();
    return ok({ goal: row }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = skillGoalSchema.partial().safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const d = parsed.data;
    const [row] = await db
      .update(skillGoals)
      .set({
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.targetLevel !== undefined ? { targetLevel: d.targetLevel } : {}),
        ...(d.dueDate !== undefined ? { dueDate: d.dueDate ?? null } : {}),
        ...(d.completed !== undefined ? { completed: d.completed } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(skillGoals.id, id), eq(skillGoals.userId, user.id)))
      .returning();

    if (!row) return ok({ error: "Goal not found." }, { status: 404 });
    return ok({ goal: row });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db
      .delete(skillGoals)
      .where(and(eq(skillGoals.id, id), eq(skillGoals.userId, user.id)));
    return ok({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
