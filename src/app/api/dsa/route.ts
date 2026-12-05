import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { dsaProblems } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { firstError, dsaSchema } from "@/schemas";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim();
    const difficulty = url.searchParams.get("difficulty");
    const topic = url.searchParams.get("topic");
    const status = url.searchParams.get("status");
    const platform = url.searchParams.get("platform");
    const sort = url.searchParams.get("sort") ?? "recent";
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 500), 1000);

    const conds = [eq(dsaProblems.userId, user.id)];
    if (q) conds.push(or(ilike(dsaProblems.title, `%${q}%`), ilike(dsaProblems.topic, `%${q}%`))!);
    if (difficulty && difficulty !== "all") conds.push(eq(dsaProblems.difficulty, difficulty));
    if (topic && topic !== "all") conds.push(eq(dsaProblems.topic, topic));
    if (status && status !== "all") conds.push(eq(dsaProblems.status, status));
    if (platform && platform !== "all") conds.push(eq(dsaProblems.platform, platform));

    const order =
      sort === "title"
        ? [asc(dsaProblems.title)]
        : sort === "difficulty"
          ? [desc(sql`case ${dsaProblems.difficulty} when 'Hard' then 3 when 'Medium' then 2 else 1 end`), asc(dsaProblems.title)]
          : [desc(dsaProblems.createdAt)];

    const rows = await db
      .select()
      .from(dsaProblems)
      .where(and(...conds))
      .orderBy(...order)
      .limit(limit);

    return ok({ problems: rows });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = dsaSchema.safeParse(body);
    if (!parsed.success) return ok({ error: firstError(parsed.error) }, { status: 400 });

    const d = parsed.data;
    const [row] = await db
      .insert(dsaProblems)
      .values({
        userId: user.id,
        title: d.title,
        platform: d.platform || "LeetCode",
        url: d.url || null,
        difficulty: d.difficulty ?? "Medium",
        topic: d.topic || "Arrays",
        status: d.status ?? "Attempted",
        attemptedOn: d.attemptedOn ?? null,
        solvedOn: d.solvedOn ?? null,
        timeTakenMinutes: d.timeTakenMinutes ?? null,
        notes: d.notes || null,
        approach: d.approach || null,
      })
      .returning();

    return ok({ problem: row }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
