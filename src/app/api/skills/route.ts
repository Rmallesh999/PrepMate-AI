import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { skills, skillGoals } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, skillSchema } from "@/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select()
      .from(skills)
      .where(eq(skills.userId, user.id))
      .orderBy(asc(skills.isCore), asc(skills.name));

    const goals = await db.select().from(skillGoals).where(eq(skillGoals.userId, user.id));
    return ok({ skills: rows, goals });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = skillSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const d = parsed.data;
    const [row] = await db
      .insert(skills)
      .values({
        userId: user.id,
        name: d.name,
        category: d.category || "Programming",
        proficiency: d.proficiency ?? "Beginner",
        targetProficiency: d.targetProficiency ?? "Intermediate",
        notes: d.notes || null,
        goal: d.goal || null,
        isCore: d.isCore ?? false,
      })
      .returning();
    return ok({ skill: row }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
