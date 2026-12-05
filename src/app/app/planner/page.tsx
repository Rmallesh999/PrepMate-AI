"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Page, PageTitle, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/bits";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/inputs";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/charts";
import { useToast } from "@/components/toast";
import { useTaskMutations, useTasks, type Task } from "@/hooks/queries";
import {
  PRIORITIES,
  TASK_CATEGORIES,
  TASK_SUBJECTS,
} from "@/lib/constants";
import { addDaysISO, cn, formatDate, minutesToLabel, relativeDay, todayISO } from "@/lib/format";
import { taskSchema } from "@/schemas";

const VIEWS = [
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "all", label: "All tasks" },
  { id: "completed", label: "Completed" },
  { id: "calendar", label: "Calendar" },
  { id: "week", label: "Week" },
] as const;

type ViewId = (typeof VIEWS)[number]["id"];

const emptyDraft = {
  title: "",
  description: "",
  subject: "DSA",
  category: "Study",
  priority: "Medium",
  dueDate: todayISO(),
  startTime: "",
  endTime: "",
  estMinutes: 45,
  notes: "",
};

export default function PlannerPage() {
  const toast = useToast();
  const today = todayISO();

  const [view, setView] = useState<ViewId>("today");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [subject, setSubject] = useState("all");
  const [priority, setPriority] = useState("all");
  const [sort, setSort] = useState("due");
  const [draft, setDraft] = useState<typeof emptyDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [monthOffset, setMonthOffset] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q]);

  const listView: ViewId = view === "calendar" || view === "week" ? "all" : view;
  const query = useTasks({
    view: listView,
    q: debouncedQ || undefined,
    subject,
    priority,
    sort,
  });
  const allTasks = useTasks({ limit: 1000 });
  const mutations = useTaskMutations();

  const tasks = query.data?.tasks ?? [];
  const all = allTasks.data?.tasks ?? [];

  const stats = useMemo(() => {
    const completed = all.filter((t) => t.isCompleted);
    const dueToday = all.filter((t) => t.dueDate === today);
    const completedToday = completed.filter(
      (t) => t.completedAt && t.completedAt.toISOString().slice(0, 10) === today,
    );
    const weekDates = Array.from({ length: 7 }, (_, i) => addDaysISO(today, -6 + i));
    const activeDates = new Set(
      completed
        .map((t) => t.completedAt?.toISOString().slice(0, 10))
        .filter((d): d is string => Boolean(d)),
    );
    const consistentDays = weekDates.filter((d) => activeDates.has(d)).length;
    const minutes = completed.reduce((sum, t) => sum + t.estMinutes, 0);
    return {
      completion: all.length ? Math.round((completed.length / all.length) * 100) : 0,
      minutes,
      completedToday: completedToday.length,
      dueToday: dueToday.length,
      consistency: Math.round((consistentDays / 7) * 100),
    };
  }, [all, today]);

  function openCreate() {
    setEditingId(null);
    setDraft({ ...emptyDraft, dueDate: view === "upcoming" ? today : emptyDraft.dueDate });
    setFormError(null);
  }

  function openEdit(task: Task) {
    setEditingId(task.id);
    setDraft({
      title: task.title,
      description: task.description ?? "",
      subject: task.subject,
      category: task.category,
      priority: task.priority,
      dueDate: task.dueDate ?? "",
      startTime: task.startTime ?? "",
      endTime: task.endTime ?? "",
      estMinutes: task.estMinutes,
      notes: task.notes ?? "",
    });
    setFormError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const parsed = taskSchema.safeParse({
      ...draft,
      dueDate: draft.dueDate || undefined,
      startTime: draft.startTime || undefined,
      endTime: draft.endTime || undefined,
      estMinutes: Number(draft.estMinutes),
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    try {
      if (editingId) {
        await mutations.update.mutateAsync({ id: editingId, ...parsed.data });
        toast.push("Task updated.");
      } else {
        await mutations.create.mutateAsync(parsed.data);
        toast.push("Task created.");
      }
      setDraft(null);
      setEditingId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save the task.");
    }
  }

  async function toggle(task: Task) {
    try {
      await mutations.update.mutateAsync({ id: task.id, isCompleted: !task.isCompleted });
      if (!task.isCompleted) toast.push("Done — study time added to today.");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not update.", "error");
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    try {
      await mutations.remove.mutateAsync(deleteId);
      toast.push("Task deleted.");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not delete.", "error");
    } finally {
      setDeleteId(null);
    }
  }

  const filtered = tasks;

  return (
    <Page>
      <PageTitle
        index="02 / study planner"
        title={
          <>
            Study <span className="serif-em text-[var(--accent-deep)]">planner.</span>
          </>
        }
        subtitle="Create, schedule and complete study tasks. Every change is written to your account."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus size={15} /> New task
          </Button>
        }
      />

      {/* analytics strip */}
      <div className="grid grid-cols-2 gap-px overflow-hidden border border-[var(--hair)] bg-[var(--hair)] lg:grid-cols-4">
        {[
          ["Completion", `${stats.completion}%`, `${all.filter((t) => t.isCompleted).length} of ${all.length} tasks`],
          ["Total study time", minutesToLabel(stats.minutes), "sum of completed estimates"],
          ["Daily productivity", `${stats.completedToday}/${stats.dueToday}`, "finished vs due today"],
          ["Weekly consistency", `${stats.consistency}%`, "days with at least one completion"],
        ].map(([label, value, sub]) => (
          <div key={label} className="bg-[var(--card)] px-4 py-3.5">
            <div className="micro text-muted">{label}</div>
            <div className="num mt-1.5 text-[22px] leading-none font-medium tracking-tight">{value}</div>
            <div className="mt-1.5 text-[11.5px] text-muted">{sub}</div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <ProgressBar value={stats.completion} />
      </div>

      {/* controls */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-[var(--hair)] pb-3">
        <div className="flex flex-wrap gap-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-[13px] transition",
                view === v.id
                  ? "bg-[var(--wash)] font-medium text-[var(--accent-deep)]"
                  : "text-muted hover:bg-[color-mix(in_srgb,var(--wash)_55%,transparent)] hover:text-fg",
              )}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
            <input
              className="field w-52 pl-8"
              placeholder="Search tasks…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search tasks"
            />
          </div>
          <select className="field w-36" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Filter by subject">
            <option value="all">All subjects</option>
            {TASK_SUBJECTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select className="field w-32" value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Filter by priority">
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <select className="field w-32" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort tasks">
            <option value="due">By due date</option>
            <option value="priority">By priority</option>
            <option value="created">Newest</option>
          </select>
        </div>
      </div>

      {/* body */}
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div>
          {view === "calendar" ? (
            <CalendarView tasks={all} monthOffset={monthOffset} onMonth={setMonthOffset} onOpen={openEdit} />
          ) : view === "week" ? (
            <WeekView tasks={all} onOpen={openEdit} />
          ) : (
            <div className="border border-[var(--hair)] bg-[var(--card)]">
              <div className="flex items-center justify-between border-b border-[var(--hair)] px-4 py-2.5">
                <span className="micro text-muted">
                  {VIEWS.find((v) => v.id === view)?.label} · {filtered.length} task{filtered.length === 1 ? "" : "s"}
                </span>
                <span className="micro text-muted">priority / time / duration</span>
              </div>

              {query.isLoading ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState
                  title="No tasks match this view"
                  body={
                    debouncedQ || subject !== "all" || priority !== "all"
                      ? "Try clearing the search or filters."
                      : "Add your first task and it will show up here with its priority, time and duration."
                  }
                  action={
                    <Button variant="primary" size="sm" onClick={openCreate}>
                      <Plus size={14} /> New task
                    </Button>
                  }
                />
              ) : (
                <ul>
                  <AnimatePresence initial={false}>
                    {filtered.map((t, i) => (
                      <motion.li
                        key={t.id}
                        layout
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, delay: Math.min(i * 0.015, 0.15) }}
                        className="ledger-row group relative flex items-start gap-3 border-b border-[var(--hair)] px-4 py-3 last:border-0"
                      >
                        <button
                          type="button"
                          onClick={() => toggle(t)}
                          aria-label={t.isCompleted ? `Mark ${t.title} incomplete` : `Mark ${t.title} complete`}
                          className={cn(
                            "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border transition",
                            t.isCompleted
                              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                              : "border-[var(--hair)] hover:border-[var(--accent)]",
                          )}
                        >
                          {t.isCompleted ? "✓" : ""}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <p className={cn("text-[14px]", t.isCompleted ? "text-muted line-through" : "font-medium")}>
                              {t.title}
                            </p>
                            <Badge tone={t.priority === "Critical" || t.priority === "High" ? "signal" : "neutral"}>
                              {t.priority}
                            </Badge>
                          </div>
                          {t.description ? (
                            <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted">
                              {t.description}
                            </p>
                          ) : null}
                          <p className="num mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                            <span className="text-[var(--accent-deep)]">{t.subject}</span>
                            <span>{t.category}</span>
                            <span className="flex items-center gap-1">
                              <CalendarDays size={11} /> {relativeDay(t.dueDate)}
                            </span>
                            {t.startTime ? (
                              <span className="flex items-center gap-1">
                                <Clock size={11} /> {t.startTime}
                                {t.endTime ? `–${t.endTime}` : ""}
                              </span>
                            ) : null}
                            <span>{minutesToLabel(t.estMinutes)}</span>
                          </p>
                        </div>

                        <div className="flex shrink-0 gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            aria-label={`Edit ${t.title}`}
                            className="rounded p-1.5 text-muted hover:bg-[var(--wash)] hover:text-fg"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(t.id)}
                            aria-label={`Delete ${t.title}`}
                            className="rounded p-1.5 text-muted hover:bg-[color-mix(in_srgb,var(--signal)_10%,transparent)] hover:text-[var(--signal)]"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {t.isCompleted ? <span className="stamp-mark" aria-hidden /> : null}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Quick add" index="rail">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const input = (e.currentTarget.elements.namedItem("title") as HTMLInputElement).value;
                if (input.trim().length < 2) return;
                try {
                  await mutations.create.mutateAsync({
                    title: input.trim(),
                    subject: "DSA",
                    dueDate: today,
                    estMinutes: 45,
                    priority: "Medium",
                  });
                  toast.push("Task added for today.");
                  (e.currentTarget as HTMLFormElement).reset();
                } catch (err) {
                  toast.push(err instanceof Error ? err.message : "Could not add task.", "error");
                }
              }}
              className="space-y-2"
            >
              <input name="title" className="field" placeholder="e.g. Solve 3 binary search problems" aria-label="Task title" />
              <Button type="submit" variant="primary" className="w-full">
                <Plus size={14} /> Add to today
              </Button>
            </form>
          </Panel>

          <Panel title="Up next" index="rail">
            {all.filter((t) => !t.isCompleted && t.dueDate && t.dueDate >= today).length === 0 ? (
              <EmptyState title="No deadlines ahead" body="Undone tasks with a future due date appear here." />
            ) : (
              <ul>
                {all
                  .filter((t) => !t.isCompleted && t.dueDate && t.dueDate >= today)
                  .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
                  .slice(0, 6)
                  .map((t) => (
                    <li key={t.id} className="ledger-row flex items-center justify-between gap-3 border-b border-[var(--hair)] py-2.5 last:border-0">
                      <div className="min-w-0">
                        <p className="truncate text-[13px]">{t.title}</p>
                        <p className="text-[11.5px] text-muted">
                          {relativeDay(t.dueDate)} · {t.subject}
                        </p>
                      </div>
                      <Badge>{minutesToLabel(t.estMinutes)}</Badge>
                    </li>
                  ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* create / edit */}
      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={editingId ? "Edit task" : "New study task"}
        description="Title, subject, priority, timing and notes."
        wide
      >
        {draft ? (
          <form onSubmit={submit} className="space-y-4">
            {formError ? <FormError message={formError} /> : null}

            <Field label="Title" htmlFor="t-title">
              <Input
                id="t-title"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Revise dynamic programming transitions"
                autoFocus
              />
            </Field>

            <Field label="Description (optional)" htmlFor="t-desc">
              <Textarea
                id="t-desc"
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="What exactly will you cover?"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Subject" htmlFor="t-subject">
                <Select id="t-subject" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })}>
                  {TASK_SUBJECTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Category" htmlFor="t-category">
                <Select id="t-category" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                  {TASK_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Priority" htmlFor="t-priority">
                <Select id="t-priority" value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value })}>
                  {PRIORITIES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Due date" htmlFor="t-due">
                <Input
                  id="t-due"
                  type="date"
                  value={draft.dueDate}
                  onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })}
                />
              </Field>
              <Field label="Start" htmlFor="t-start">
                <Input
                  id="t-start"
                  type="time"
                  value={draft.startTime}
                  onChange={(e) => setDraft({ ...draft, startTime: e.target.value })}
                />
              </Field>
              <Field label="End" htmlFor="t-end">
                <Input
                  id="t-end"
                  type="time"
                  value={draft.endTime}
                  onChange={(e) => setDraft({ ...draft, endTime: e.target.value })}
                />
              </Field>
              <Field label="Minutes" htmlFor="t-min">
                <Input
                  id="t-min"
                  type="number"
                  min={5}
                  max={1440}
                  step={5}
                  value={draft.estMinutes}
                  onChange={(e) => setDraft({ ...draft, estMinutes: Number(e.target.value) })}
                />
              </Field>
            </div>

            <Field label="Notes (optional)" htmlFor="t-notes">
              <Textarea
                id="t-notes"
                rows={2}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </Field>

            <div className="flex justify-end gap-2 border-t border-[var(--hair)] pt-4">
              <Button type="button" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={mutations.create.isPending || mutations.update.isPending}>
                {editingId ? "Save changes" : "Create task"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        title="Delete this task?"
        description="The task and any study time logged for it are removed."
      >
        <div className="flex justify-end gap-2">
          <Button onClick={() => setDeleteId(null)}>Keep it</Button>
          <Button variant="danger" onClick={confirmDelete} disabled={mutations.remove.isPending}>
            Delete
          </Button>
        </div>
      </Modal>
    </Page>
  );
}

/* ------------------------------ calendar ---------------------------- */

function CalendarView({
  tasks,
  monthOffset,
  onMonth,
  onOpen,
}: {
  tasks: Task[];
  monthOffset: number;
  onMonth: (v: number) => void;
  onOpen: (t: Task) => void;
}) {
  const base = new Date();
  const cursor = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = todayISO();

  const cells: Array<{ day: number | null; iso: string | null }> = [];
  for (let i = 0; i < firstDay; i++) cells.push({ day: null, iso: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, iso });
  }

  return (
    <div className="border border-[var(--hair)] bg-[var(--card)]">
      <div className="flex items-center justify-between border-b border-[var(--hair)] px-4 py-2.5">
        <span className="text-[13.5px] font-medium">
          {cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
        </span>
        <div className="flex gap-1">
          <button type="button" onClick={() => onMonth(monthOffset - 1)} aria-label="Previous month" className="rounded p-1.5 text-muted hover:bg-[var(--wash)]">
            <ChevronLeft size={15} />
          </button>
          <button type="button" onClick={() => onMonth(0)} className="rounded px-2 text-[12px] text-muted hover:bg-[var(--wash)]">
            Today
          </button>
          <button type="button" onClick={() => onMonth(monthOffset + 1)} aria-label="Next month" className="rounded p-1.5 text-muted hover:bg-[var(--wash)]">
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-[var(--hair)]">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="micro px-2 py-2 text-center text-muted">
            {d.slice(0, 3)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-[var(--hair)]">
        {cells.map((c, i) => {
          const dayTasks = c.iso ? tasks.filter((t) => t.dueDate === c.iso) : [];
          return (
            <div
              key={i}
              className={cn(
                "min-h-24 bg-[var(--card)] p-1.5",
                c.iso === today && "bg-[color-mix(in_srgb,var(--wash)_60%,var(--card))]",
              )}
            >
              {c.day ? (
                <>
                  <span className={cn("num text-[11.5px] text-muted", c.iso === today && "font-semibold text-[var(--accent-deep)]")}>
                    {c.day}
                  </span>
                  <ul className="mt-1 space-y-1">
                    {dayTasks.slice(0, 3).map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() => onOpen(t)}
                          className={cn(
                            "w-full truncate rounded-[3px] px-1 py-0.5 text-left text-[11px] transition",
                            t.isCompleted
                              ? "bg-[color-mix(in_srgb,var(--done)_14%,transparent)] text-[var(--done)] line-through"
                              : "bg-[var(--wash)] text-[var(--accent-deep)] hover:opacity-80",
                          )}
                          title={t.title}
                        >
                          {t.title}
                        </button>
                      </li>
                    ))}
                    {dayTasks.length > 3 ? (
                      <li className="num text-[10.5px] text-muted">+{dayTasks.length - 3} more</li>
                    ) : null}
                  </ul>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------- week ------------------------------ */

function WeekView({ tasks, onOpen }: { tasks: Task[]; onOpen: (t: Task) => void }) {
  const today = todayISO();
  const monday = addDaysISO(today, -((new Date(`${today}T00:00:00`).getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(monday, i));

  return (
    <div className="border border-[var(--hair)] bg-[var(--card)]">
      <div className="border-b border-[var(--hair)] px-4 py-2.5">
        <span className="micro text-muted">Weekly schedule · {formatDate(monday)} — {formatDate(days[6])}</span>
      </div>
      <div className="grid gap-px bg-[var(--hair)] sm:grid-cols-2 lg:grid-cols-7">
        {days.map((iso) => {
          const dayTasks = tasks.filter((t) => t.dueDate === iso);
          return (
            <div key={iso} className={cn("min-h-40 bg-[var(--card)] p-2.5", iso === today && "bg-[color-mix(in_srgb,var(--wash)_55%,var(--card))]")}>
              <div className="flex items-baseline justify-between">
                <span className="text-[12.5px] font-medium">
                  {new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" })}
                </span>
                <span className="num text-[11px] text-muted">{formatDate(iso, { day: "2-digit" })}</span>
              </div>
              <ul className="mt-2 space-y-1.5">
                {dayTasks.length === 0 ? (
                  <li className="text-[11.5px] text-muted">—</li>
                ) : (
                  dayTasks.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(t)}
                        className={cn(
                          "w-full rounded-[3px] border border-[var(--hair)] px-1.5 py-1 text-left text-[11.5px] leading-snug transition hover:border-[var(--accent)]",
                          t.isCompleted && "text-muted line-through",
                        )}
                      >
                        {t.startTime ? <span className="num block text-[10.5px] text-muted">{t.startTime}</span> : null}
                        {t.title}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
