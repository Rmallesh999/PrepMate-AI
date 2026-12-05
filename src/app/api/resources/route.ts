import { and, asc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { learningResources } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, resourceSchema } from "@/schemas";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim();
    const category = url.searchParams.get("category");

    const conds = [eq(learningResources.userId, user.id)];
    if (q)
      conds.push(
        or(
          ilike(learningResources.title, `%${q}%`),
          ilike(learningResources.description, `%${q}%`),
          ilike(learningResources.subject, `%${q}%`),
        )!,
      );
    if (category && category !== "all") conds.push(eq(learningResources.category, category));

    const rows = await db
      .select()
      .from(learningResources)
      .where(and(...conds))
      .orderBy(asc(learningResources.title))
      .limit(500);

    return ok({ resources: rows });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = resourceSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const d = parsed.data;
    const [row] = await db
      .insert(learningResources)
      .values({
        userId: user.id,
        title: d.title,
        url: d.url,
        category: d.category || "Programming",
        subject: d.subject || null,
        description: d.description || null,
        isCompleted: d.isCompleted ?? false,
      })
      .returning();
    return ok({ resource: row }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
