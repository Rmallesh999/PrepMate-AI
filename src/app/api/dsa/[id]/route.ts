import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { dsaProblems } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, dsaSchema } from "@/schemas";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const parsed = dsaSchema.partial().safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const d = parsed.data;
    const [row] = await db
      .update(dsaProblems)
      .set({
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.platform !== undefined ? { platform: d.platform || "LeetCode" } : {}),
        ...(d.url !== undefined ? { url: d.url || null } : {}),
        ...(d.difficulty !== undefined ? { difficulty: d.difficulty } : {}),
        ...(d.topic !== undefined ? { topic: d.topic || "Arrays" } : {}),
        ...(d.status !== undefined ? { status: d.status } : {}),
        ...(d.attemptedOn !== undefined ? { attemptedOn: d.attemptedOn ?? null } : {}),
        ...(d.solvedOn !== undefined ? { solvedOn: d.solvedOn ?? null } : {}),
        ...(d.timeTakenMinutes !== undefined ? { timeTakenMinutes: d.timeTakenMinutes } : {}),
        ...(d.notes !== undefined ? { notes: d.notes || null } : {}),
        ...(d.approach !== undefined ? { approach: d.approach || null } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(dsaProblems.id, id), eq(dsaProblems.userId, user.id)))
      .returning();

    if (!row) return ok({ error: "Problem not found." }, { status: 404 });
    return ok({ problem: row });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await db
      .delete(dsaProblems)
      .where(and(eq(dsaProblems.id, id), eq(dsaProblems.userId, user.id)));
    return ok({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
