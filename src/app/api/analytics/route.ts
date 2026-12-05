import { and, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  studyTasks,
  studySessions,
  dsaProblems,
  skills,
  interviewSessions,
  interviewAnswers,
} from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import { todayISO, addDaysISO } from "@/lib/format";

export const dynamic = "force-dynamic";

function emptyDay(date: string) {
  return { date, minutes: 0, tasksCompleted: 0, dsaSolved: 0 };
}

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const range = Math.min(Math.max(Number(url.searchParams.get("range") ?? 30), 7), 365);
    const today = todayISO();
    const since = addDaysISO(today, -(range - 1));

    const [sessions, tasks, problems, skillRows, ivSessions, ivAnswers] = await Promise.all([
      db
        .select()
        .from(studySessions)
        .where(and(eq(studySessions.userId, user.id), gte(studySessions.studiedOn, since))),
      db.select().from(studyTasks).where(eq(studyTasks.userId, user.id)),
      db.select().from(dsaProblems).where(eq(dsaProblems.userId, user.id)),
      db.select().from(skills).where(eq(skills.userId, user.id)),
      db.select().from(interviewSessions).where(eq(interviewSessions.userId, user.id)),
      db.select().from(interviewAnswers).where(eq(interviewAnswers.userId, user.id)),
    ]);

    const payload = buildPayload({
      range,
      today,
      since,
      sessions,
      tasks,
      problems,
      skills: skillRows,
      interviewSessions: ivSessions,
      interviewAnswers: ivAnswers,
    });

    return ok(payload);
  } catch (err) {
    return errorResponse(err);
  }
}

function buildPayload(input: {
  range: number;
  today: string;
  since: string;
  sessions: Array<typeof studySessions.$inferSelect>;
  tasks: Array<typeof studyTasks.$inferSelect>;
  problems: Array<typeof dsaProblems.$inferSelect>;
  skills: Array<typeof skills.$inferSelect>;
  interviewSessions: Array<typeof interviewSessions.$inferSelect>;
  interviewAnswers: Array<typeof interviewAnswers.$inferSelect>;
}) {
  const { today, since, range } = input;

  const days: Array<ReturnType<typeof emptyDay>> = [];
  for (let i = 0; i < range; i++) days.push(emptyDay(addDaysISO(since, i)));
  const byDate = new Map(days.map((d) => [d.date, d]));

  for (const s of input.sessions) {
    const bucket = byDate.get(s.studiedOn);
    if (bucket) bucket.minutes += s.minutes;
  }
  for (const t of input.tasks) {
    if (!t.isCompleted || !t.completedAt) continue;
    const key = t.completedAt.toISOString().slice(0, 10);
    const bucket = byDate.get(key);
    if (bucket) bucket.tasksCompleted += 1;
  }
  for (const p of input.problems) {
    if (p.status !== "Solved" || !p.solvedOn) continue;
    const bucket = byDate.get(p.solvedOn);
    if (bucket) bucket.dsaSolved += 1;
  }

  const activeDays = new Set<string>();
  for (const d of days) {
    if (d.minutes > 0 || d.tasksCompleted > 0 || d.dsaSolved > 0) activeDays.add(d.date);
  }

  // streak counts consecutive active days ending today (or yesterday)
  let streak = 0;
  let cursor = activeDays.has(today) ? today : addDaysISO(today, -1);
  while (activeDays.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }

  const tasksCompleted = input.tasks.filter((t) => t.isCompleted).length;
  const dsaSolved = input.problems.filter((p) => p.status === "Solved").length;

  const subjectMap = new Map<string, { subject: string; total: number; completed: number }>();
  for (const t of input.tasks) {
    const row = subjectMap.get(t.subject) ?? { subject: t.subject, total: 0, completed: 0 };
    row.total += 1;
    if (t.isCompleted) row.completed += 1;
    subjectMap.set(t.subject, row);
  }

  const diffMap = new Map<string, { difficulty: string; total: number; solved: number }>();
  for (const p of input.problems) {
    const row = diffMap.get(p.difficulty) ?? { difficulty: p.difficulty, total: 0, solved: 0 };
    row.total += 1;
    if (p.status === "Solved") row.solved += 1;
    diffMap.set(p.difficulty, row);
  }

  const topicMap = new Map<string, { topic: string; total: number; solved: number }>();
  for (const p of input.problems) {
    const row = topicMap.get(p.topic) ?? { topic: p.topic, total: 0, solved: 0 };
    row.total += 1;
    if (p.status === "Solved") row.solved += 1;
    topicMap.set(p.topic, row);
  }

  const levelMap = new Map<string, number>();
  for (const s of input.skills) levelMap.set(s.proficiency, (levelMap.get(s.proficiency) ?? 0) + 1);

  const weekMap = new Map<string, { week: string; minutes: number; tasks: number }>();
  for (const d of days) {
    const date = new Date(`${d.date}T00:00:00`);
    const offset = (date.getDay() + 6) % 7; // Monday-start weeks
    const monday = addDaysISO(d.date, -offset);
    const row = weekMap.get(monday) ?? { week: monday, minutes: 0, tasks: 0 };
    row.minutes += d.minutes;
    row.tasks += d.tasksCompleted;
    weekMap.set(monday, row);
  }

  return {
    range,
    days,
    streak,
    totals: {
      studyMinutes: input.sessions.reduce((sum, s) => sum + s.minutes, 0),
      tasksCompleted,
      tasksTotal: input.tasks.length,
      tasksRemaining: input.tasks.length - tasksCompleted,
      dsaSolved,
      dsaTotal: input.problems.length,
      skills: input.skills.length,
      interviewSessions: input.interviewSessions.length,
      interviewAnswers: input.interviewAnswers.length,
      answeredInterviews: input.interviewAnswers.filter((a) => a.answer).length,
    },
    completion:
      input.tasks.length === 0
        ? 0
        : Math.round((tasksCompleted / input.tasks.length) * 100),
    subjects: [...subjectMap.values()].sort((a, b) => b.total - a.total),
    difficulty: ["Easy", "Medium", "Hard"].map(
      (d) => diffMap.get(d) ?? { difficulty: d, total: 0, solved: 0 },
    ),
    topics: [...topicMap.values()].sort((a, b) => b.solved - a.solved),
    skillLevels: [...levelMap.entries()].map(([level, count]) => ({ level, count })),
    weeks: [...weekMap.values()].sort((a, b) => a.week.localeCompare(b.week)),
  };
}
