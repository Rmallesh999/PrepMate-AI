import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { skills, skillGoals } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, skillSchema } from "@/schemas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = skillSchema.partial().safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const d = parsed.data;
    const [row] = await db
      .update(skills)
      .set({
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.category !== undefined ? { category: d.category || "Programming" } : {}),
        ...(d.proficiency !== undefined ? { proficiency: d.proficiency } : {}),
        ...(d.targetProficiency !== undefined ? { targetProficiency: d.targetProficiency } : {}),
        ...(d.notes !== undefined ? { notes: d.notes || null } : {}),
        ...(d.goal !== undefined ? { goal: d.goal || null } : {}),
        ...(d.isCore !== undefined ? { isCore: d.isCore } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(skills.id, id), eq(skills.userId, user.id)))
      .returning();

    if (!row) return ok({ error: "Skill not found." }, { status: 404 });
    return ok({ skill: row });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db.delete(skills).where(and(eq(skills.id, id), eq(skills.userId, user.id)));
    return ok({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
