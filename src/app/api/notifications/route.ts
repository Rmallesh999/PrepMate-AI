import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications, studyTasks, dsaProblems, studySessions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { todayISO, addDaysISO, minutesToLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(100);

    const unread = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));

    return ok({ notifications: rows, unread: unread[0]?.count ?? 0 });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const action = url.searchParams.get("action");

    if (action === "read-all") {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));
      return ok({ ok: true });
    }

    if (action === "read") {
      const body = await req.json().catch(() => null);
      const id = body?.id as string | undefined;
      if (!id) return ok({ error: "Notification id required." }, { status: 400 });
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.id, id), eq(notifications.userId, user.id)));
      return ok({ ok: true });
    }

    // Generate notifications from real records only.
    const today = todayISO();
    const upcoming = addDaysISO(today, 1);
    const generated: Array<(typeof notifications.$inferInsert)> = [];

    const overdue = await db
      .select()
      .from(studyTasks)
      .where(
        and(
          eq(studyTasks.userId, user.id),
          eq(studyTasks.isCompleted, false),
          sql`${studyTasks.dueDate} < ${today}`,
        ),
      )
      .limit(20);

    for (const t of overdue) {
      generated.push({
        userId: user.id,
        kind: "overdue",
        title: `Overdue: ${t.title}`,
        body: `Due ${t.dueDate} · ${t.subject} · ${t.priority} priority`,
        link: "/app/planner",
      });
    }

    const dueSoon = await db
      .select()
      .from(studyTasks)
      .where(
        and(
          eq(studyTasks.userId, user.id),
          eq(studyTasks.isCompleted, false),
          or(eq(studyTasks.dueDate, today), eq(studyTasks.dueDate, upcoming))!,
        ),
      )
      .limit(20);

    for (const t of dueSoon) {
      generated.push({
        userId: user.id,
        kind: "upcoming",
        title:
          t.dueDate === today ? `Due today: ${t.title}` : `Coming up: ${t.title}`,
        body: `${t.subject} · ${minutesToLabel(t.estMinutes)} planned`,
        link: "/app/planner",
      });
    }

    const solved = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(dsaProblems)
      .where(and(eq(dsaProblems.userId, user.id), eq(dsaProblems.status, "Solved")));

    const solvedCount = solved[0]?.count ?? 0;
    if (solvedCount > 0 && solvedCount % 10 === 0) {
      generated.push({
        userId: user.id,
        kind: "milestone",
        title: `${solvedCount} DSA problems solved`,
        body: "A round milestone — review two old approaches to lock it in.",
        link: "/app/dsa",
      });
    }

    const todayMinutes = await db
      .select({ total: sql<number>`coalesce(sum(${studySessions.minutes}), 0)::int` })
      .from(studySessions)
      .where(and(eq(studySessions.userId, user.id), eq(studySessions.studiedOn, today)));

    const minutes = todayMinutes[0]?.total ?? 0;
    if (minutes >= 120) {
      generated.push({
        userId: user.id,
        kind: "milestone",
        title: `${minutesToLabel(minutes)} studied today`,
        body: "That is a full session — note down one thing you learned.",
        link: "/app/analytics",
      });
    }

    // Deduplicate against unread notifications with the same title.
    let created = 0;
    for (const n of generated) {
      const existing = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, user.id),
            eq(notifications.title, n.title),
            eq(notifications.isRead, false),
          ),
        )
        .limit(1);
      if (!existing[0]) {
        await db.insert(notifications).values(n);
        created += 1;
      }
    }

    return ok({ created, considered: generated.length });
  } catch (err) {
    return errorResponse(err);
  }
}
