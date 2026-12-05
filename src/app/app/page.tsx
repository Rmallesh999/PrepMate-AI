"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Flame,
  Plus,
  RefreshCw,
  Timer,
  TrendingUp,
  X,
} from "lucide-react";
import { Page, PageTitle, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/inputs";
import { Badge, EmptyState, Skeleton, StatCell } from "@/components/ui/bits";
import { Bars, Donut, Legend, ProgressBar, TrendLine } from "@/components/ui/charts";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/toast";
import {
  useAccount,
  useAnalytics,
  useInvalidateAccount,
  useInterviewSessions,
  useLogStudy,
  useNotifications,
  useProblems,
  useTaskMutations,
  useTasks,
} from "@/hooks/queries";
import { api } from "@/lib/client";
import { isProfileIncomplete } from "@/schemas";
import { MOTIVATIONAL_LINES, TASK_SUBJECTS } from "@/lib/constants";
import {
  cn,
  formatDate,
  greetingFor,
  minutesToLabel,
  relativeDay,
  todayISO,
} from "@/lib/format";

function lineOfTheDay() {
  const now = new Date();
  const seed =
    now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate();
  return MOTIVATIONAL_LINES[seed % MOTIVATIONAL_LINES.length];
}

export default function DashboardPage() {
  const toast = useToast();
  const today = todayISO();

  const { data: account } = useAccount();
  const invalidateAccount = useInvalidateAccount();
  const { data: analytics, isLoading: loadingAnalytics } = useAnalytics(30);
  const todayTasks = useTasks({ view: "today", sort: "priority" });
  const upcoming = useTasks({ view: "upcoming", limit: 6 });
  const recentTasks = useTasks({ sort: "created", limit: 6 });
  const recentProblems = useProblems({ sort: "recent", limit: 6 });
  const interviews = useInterviewSessions();
  const notifs = useNotifications();

  const tasks = useTaskMutations();
  const logStudy = useLogStudy();

  const [quickTitle, setQuickTitle] = useState("");
  const [quickSubject, setQuickSubject] = useState("DSA");
  const [logOpen, setLogOpen] = useState(false);
  const [logForm, setLogForm] = useState({ subject: "React", minutes: 45 });
  const [dismissingReminder, setDismissingReminder] = useState(false);
  const [dismissedLocally, setDismissedLocally] = useState(false);

  const showProfileReminder = Boolean(
    account?.profile &&
      isProfileIncomplete(account.profile) &&
      !account.preferences?.profileReminderDismissed &&
      !dismissedLocally,
  );

  async function dismissProfileReminder() {
    setDismissedLocally(true);
    setDismissingReminder(true);
    try {
      await api("/api/account/preferences", {
        method: "PATCH",
        body: JSON.stringify({ profileReminderDismissed: true }),
      });
      await invalidateAccount();
    } catch {
      setDismissedLocally(false);
      toast.push("Could not dismiss the reminder.", "error");
    } finally {
      setDismissingReminder(false);
    }
  }

  const name = account?.profile?.fullName ?? account?.user?.email.split("@")[0] ?? "there";
  const goal = account?.profile?.targetRole ?? "Frontend Developer";

  const week = useMemo(() => {
    const days = analytics?.days ?? [];
    return days.slice(-7).map((d) => ({
      label: new Date(`${d.date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 2),
      value: Math.round((d.minutes / 60) * 10) / 10,
    }));
  }, [analytics]);

  const monthTrend = useMemo(() => {
    const days = analytics?.days ?? [];
    return days.reduce<Array<{ label: string; value: number; _sum: number }>>((acc, d) => {
      const nextSum = (acc[acc.length - 1]?._sum ?? 0) + d.minutes;
      return [
        ...acc,
        {
          label: new Date(`${d.date}T00:00:00`).getDate().toString(),
          value: Math.round((nextSum / 60) * 10) / 10,
          _sum: nextSum,
        },
      ];
    }, []);
  }, [analytics]);

  async function toggleTask(id: string, done: boolean) {
    try {
      await tasks.update.mutateAsync({ id, isCompleted: !done });
      toast.push(!done ? "Marked complete — study time logged." : "Completion undone.");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not update the task.", "error");
    }
  }

  async function quickAdd(e: FormEvent) {
    e.preventDefault();
    if (quickTitle.trim().length < 2) return;
    try {
      await tasks.create.mutateAsync({
        title: quickTitle.trim(),
        subject: quickSubject,
        dueDate: today,
        priority: "Medium",
        estMinutes: 45,
        category: "Practice",
      });
      setQuickTitle("");
      toast.push("Task added to today.");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not add the task.", "error");
    }
  }

  async function submitLog(e: FormEvent) {
    e.preventDefault();
    try {
      await logStudy.mutateAsync(logForm);
      setLogOpen(false);
      toast.push("Study session logged.");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not log the session.", "error");
    }
  }

  const totals = analytics?.totals;
  const todayList = todayTasks.data?.tasks ?? [];
  const upcomingList = upcoming.data?.tasks ?? [];

  const activity = useMemo(() => {
    const rows: Array<{ key: string; when: string; text: string; kind: string }> = [];
    for (const t of recentTasks.data?.tasks ?? []) {
      if (t.isCompleted && t.completedAt) {
        rows.push({
          key: `t-${t.id}`,
          when: t.completedAt.toISOString(),
          text: `Completed “${t.title}”`,
          kind: "task",
        });
      }
    }
    for (const p of recentProblems.data?.problems ?? []) {
      if (p.status === "Solved" && p.solvedOn) {
        rows.push({
          key: `p-${p.id}`,
          when: `${p.solvedOn}T12:00:00`,
          text: `Solved ${p.difficulty} · ${p.title} (${p.platform})`,
          kind: "dsa",
        });
      }
    }
    for (const s of interviews.data?.sessions ?? []) {
      rows.push({
        key: `i-${s.id}`,
        when: s.startedAt.toISOString(),
        text: `${s.status === "completed" ? "Completed" : "Started"} a ${s.topic} ${s.category} session`,
        kind: "interview",
      });
    }
    return rows
      .sort((a, b) => b.when.localeCompare(a.when))
      .slice(0, 6);
  }, [recentTasks.data, recentProblems.data, interviews.data]);

  return (
    <Page>
      <PageTitle
        index="01 / dashboard"
        title={
          <>
            {greetingFor()}, <span className="serif-em text-[var(--accent-deep)]">{name}</span>
          </>
        }
        subtitle={
          <>
            <span className="num">{formatDate(today, { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</span>{" "}
            · Target role: <span className="text-fg">{goal}</span> — {lineOfTheDay()}
          </>
        }
        actions={
          <>
            <Button onClick={() => setLogOpen(true)}>
              <Timer size={14} /> Log study session
            </Button>
            <Link
              href="/app/planner"
              className="inline-flex h-10 items-center rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white transition hover:bg-[var(--accent-deep)]"
            >
              Plan the day
            </Link>
          </>
        }
      />

      {showProfileReminder ? (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--hair)] bg-[var(--card)] px-4 py-3"
        >
          <p className="text-[13.5px] text-muted">
            Complete your profile to get more personalized learning recommendations.
          </p>
          <div className="flex items-center gap-2">
            <Link
              href="/app/settings"
              className="inline-flex h-8 items-center rounded-md border border-[var(--hair)] bg-[var(--wash)] px-3 text-[13px] font-medium text-[var(--accent-deep)] transition hover:border-[var(--accent)]"
            >
              Complete Profile
            </Link>
            <button
              type="button"
              onClick={dismissProfileReminder}
              disabled={dismissingReminder}
              aria-label="Dismiss profile completion reminder"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition hover:bg-[var(--wash)] hover:text-fg disabled:opacity-50"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ) : null}

      {/* stats */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[var(--hair)] overflow-hidden border border-[var(--hair)] bg-[var(--card)] sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {loadingAnalytics ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="px-4 py-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-3 h-7 w-16" />
            </div>
          ))
        ) : (
          <>
            <StatCell label="Tasks completed" value={String(totals?.tasksCompleted ?? 0)} sub={`${totals?.tasksRemaining ?? 0} remaining`} />
            <StatCell label="DSA solved" value={String(totals?.dsaSolved ?? 0)} sub={`${totals?.dsaTotal ?? 0} logged`} />
            <StatCell label="Study hours · 30d" value={(Math.round(((totals?.studyMinutes ?? 0) / 60) * 10) / 10).toString()} sub={minutesToLabel(totals?.studyMinutes ?? 0)} />
            <StatCell label="Study streak" value={`${analytics?.streak ?? 0}d`} sub={analytics?.streak ? "active" : "start today"} accent />
            <StatCell label="Preparation" value={`${analytics?.completion ?? 0}%`} sub="task completion" />
            <StatCell label="Interview answers" value={String(totals?.answeredInterviews ?? 0)} sub={`${totals?.interviewSessions ?? 0} sessions`} />
          </>
        )}
      </div>

      {/* main grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Weekly study activity" index="01" action={<span className="micro text-muted">hours</span>}>
              {week.length ? (
                <Bars data={week} format={(v) => `${v}h`} />
              ) : (
                <EmptyState
                  title="No study time yet"
                  body="Complete a task or log a session and this chart fills from your own records."
                  action={<Button size="sm" onClick={() => setLogOpen(true)}>Log a session</Button>}
                />
              )}
            </Panel>

            <Panel title="Monthly progress" index="02" action={<span className="micro text-muted">cumulative hours</span>}>
              {monthTrend.length ? (
                <TrendLine data={monthTrend} format={(v) => `${v}h`} />
              ) : (
                <EmptyState title="Nothing to plot" body="Thirty days of records will appear here as a cumulative trend." />
              )}
            </Panel>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Subject-wise progress" index="03">
              {(analytics?.subjects.length ?? 0) === 0 ? (
                <EmptyState
                  title="No tasks yet"
                  body="Add study tasks with a subject and progress is computed automatically."
                  action={<Link href="/app/planner"><Button size="sm" variant="primary">Open planner</Button></Link>}
                />
              ) : (
                <ul className="space-y-3.5">
                  {analytics!.subjects.slice(0, 7).map((s) => {
                    const pct = s.total ? Math.round((s.completed / s.total) * 100) : 0;
                    return (
                      <li key={s.subject}>
                        <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
                          <span className="truncate">{s.subject}</span>
                          <span className="num text-muted">
                            {s.completed}/{s.total} · {pct}%
                          </span>
                        </div>
                        <ProgressBar value={pct} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="DSA difficulty distribution" index="04">
              {(analytics?.totals.dsaTotal ?? 0) === 0 ? (
                <EmptyState
                  title="No problems logged"
                  body="Log the problems you attempt and the split is drawn from your rows."
                  action={<Link href="/app/dsa"><Button size="sm" variant="primary">Open tracker</Button></Link>}
                />
              ) : (
                <>
                  <Donut
                    data={(analytics?.difficulty ?? [])
                      .filter((d) => d.total > 0)
                      .map((d) => ({ name: `${d.difficulty} · ${d.solved} solved`, value: d.total }))}
                  />
                  <Legend
                    items={(analytics?.difficulty ?? []).map((d, i) => ({
                      name: d.difficulty,
                      value: `${d.solved}/${d.total}`,
                      color: ["var(--accent)", "#c2410c", "#15803d"][i],
                    }))}
                  />
                </>
              )}
            </Panel>
          </div>

          <Panel title="Learning goal completion" index="05">
            <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <div className="flex items-baseline gap-3">
                  <span className="num text-[34px] leading-none font-medium tracking-tight">
                    {analytics?.completion ?? 0}%
                  </span>
                  <span className="text-[13px] text-muted">
                    of {totals?.tasksTotal ?? 0} tasks finished
                  </span>
                </div>
                <div className="mt-3">
                  <ProgressBar value={analytics?.completion ?? 0} />
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">
                  Target role <span className="text-fg">{goal}</span> · {totals?.skills ?? 0} skills
                  tracked · {totals?.interviewSessions ?? 0} interview sessions recorded.
                </p>
              </div>
              <div className="flex gap-2">
                <Link href="/app/skills">
                  <Button size="sm">
                    <TrendingUp size={14} /> Skills
                  </Button>
                </Link>
                <Link href="/app/analytics">
                  <Button size="sm">
                    Analytics <ArrowUpRight size={14} />
                  </Button>
                </Link>
              </div>
            </div>
          </Panel>
        </div>

        {/* right rail */}
        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <Panel
            title="Today's goals"
            index="rail"
            action={
              <span className="num text-[12px] text-muted">
                {todayList.filter((t) => t.isCompleted).length}/{todayList.length}
              </span>
            }
          >
            <form onSubmit={quickAdd} className="mb-3 flex gap-2">
              <input
                className="field"
                placeholder="Add a task for today…"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                aria-label="Quick task title"
              />
              <select
                className="field w-28"
                value={quickSubject}
                onChange={(e) => setQuickSubject(e.target.value)}
                aria-label="Subject"
              >
                {TASK_SUBJECTS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <Button type="submit" variant="primary" size="sm" aria-label="Add task">
                <Plus size={14} />
              </Button>
            </form>

            {todayTasks.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : todayList.length === 0 ? (
              <EmptyState
                title="Nothing scheduled today"
                body="Add one realistic task above — 45 focused minutes beats a page of intentions."
              />
            ) : (
              <ul>
                {todayList.map((t, i) => (
                  <motion.li
                    key={t.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.024, 0.2), duration: 0.25 }}
                    className="ledger-row relative flex items-start gap-3 border-b border-[var(--hair)] py-2.5 last:border-0"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(t.id, t.isCompleted)}
                      aria-label={t.isCompleted ? `Mark ${t.title} incomplete` : `Mark ${t.title} complete`}
                      className={cn(
                        "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border transition",
                        t.isCompleted
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--hair)] hover:border-[var(--accent)]",
                      )}
                    >
                      {t.isCompleted ? <Check size={11} /> : null}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate text-[13.5px]",
                          t.isCompleted ? "text-muted line-through" : "font-medium",
                        )}
                      >
                        {t.title}
                      </p>
                      <p className="num mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-muted">
                        <span>{t.subject}</span>
                        <span>·</span>
                        <span>{t.priority}</span>
                        {t.startTime ? (
                          <>
                            <span>·</span>
                            <span>{t.startTime}</span>
                          </>
                        ) : null}
                        <span>·</span>
                        <span>{minutesToLabel(t.estMinutes)}</span>
                      </p>
                    </div>
                    {t.isCompleted ? <span className="stamp-mark" aria-hidden /> : null}
                  </motion.li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Upcoming schedule"
            index="rail"
            action={
              <Link href="/app/planner" className="text-[12px] text-[var(--accent-deep)] hover:underline">
                All tasks
              </Link>
            }
          >
            {upcomingList.length === 0 ? (
              <EmptyState title="Nothing ahead" body="Tasks with a future due date collect here." />
            ) : (
              <ul>
                {upcomingList.map((t) => (
                  <li
                    key={t.id}
                    className="ledger-row flex items-center justify-between gap-3 border-b border-[var(--hair)] py-2.5 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px]">{t.title}</p>
                      <p className="text-[11.5px] text-muted">
                        {t.subject} · {relativeDay(t.dueDate)}
                      </p>
                    </div>
                    <Badge tone={t.priority === "Critical" || t.priority === "High" ? "signal" : "neutral"}>
                      {t.priority}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Recent activity" index="rail">
            {activity.length === 0 ? (
              <EmptyState
                title="No activity yet"
                body="Completed tasks, solved problems and interview sessions appear here in order."
              />
            ) : (
              <ul>
                {activity.map((a) => (
                  <li
                    key={a.key}
                    className="ledger-row flex items-start gap-3 border-b border-[var(--hair)] py-2.5 last:border-0"
                  >
                    <span
                      className={cn(
                        "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                        a.kind === "task"
                          ? "bg-[var(--accent)]"
                          : a.kind === "dsa"
                            ? "bg-[var(--signal)]"
                            : "bg-[var(--done)]",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] leading-snug">{a.text}</p>
                      <p className="num text-[11px] text-muted">
                        {formatDate(a.when, { day: "2-digit", month: "short" })}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {(notifs.data?.unread ?? 0) > 0 ? (
              <Link
                href="/app/notifications"
                className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] text-[var(--accent-deep)] hover:underline"
              >
                <Flame size={13} /> {notifs.data!.unread} unread notifications
              </Link>
            ) : null}
          </Panel>
        </div>
      </div>

      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Log a study session" description="Stored as a study record and counted in your analytics.">
        <form onSubmit={submitLog} className="space-y-4">
          <Field label="Subject" htmlFor="log-subject">
            <Select
              id="log-subject"
              value={logForm.subject}
              onChange={(e) => setLogForm((f) => ({ ...f, subject: e.target.value }))}
            >
              {TASK_SUBJECTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </Field>
          <Field label="Minutes" htmlFor="log-minutes">
            <Input
              id="log-minutes"
              type="number"
              min={5}
              max={720}
              value={logForm.minutes}
              onChange={(e) => setLogForm((f) => ({ ...f, minutes: Number(e.target.value) }))}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setLogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={logStudy.isPending}>
              {logStudy.isPending ? "Saving…" : "Save session"}
            </Button>
          </div>
        </form>
      </Modal>

      <p className="mt-6 flex flex-wrap items-center gap-2 text-[12px] text-muted">
        <RefreshCw size={12} /> Charts refresh from the database on every visit ·{" "}
        <Link href="/app/analytics" className="text-[var(--accent-deep)] hover:underline">
          open full analytics
        </Link>
      </p>
    </Page>
  );
}
