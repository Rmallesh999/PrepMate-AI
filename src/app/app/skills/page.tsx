"use client";

import { useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Plus, Sparkles, Target, Trash2, Pencil } from "lucide-react";
import { Page, PageTitle, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/bits";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/inputs";
import { Modal } from "@/components/ui/modal";
import { Donut, Legend, ProgressBar } from "@/components/ui/charts";
import { useToast } from "@/components/toast";
import { useAnalytics, useSkillMutations, useSkills, type Skill } from "@/hooks/queries";
import { PROFICIENCY_LEVELS, TARGET_ROLES } from "@/lib/constants";
import { cn, formatDate } from "@/lib/format";
import { skillGoalSchema, skillSchema } from "@/schemas";

const LEVEL_ORDER: Record<string, number> = { Beginner: 1, Intermediate: 2, Advanced: 3 };

const emptyDraft = {
  name: "",
  category: "Programming",
  proficiency: "Beginner",
  targetProficiency: "Intermediate",
  goal: "",
  notes: "",
};

export default function SkillsPage() {
  const toast = useToast();
  const skills = useSkills();
  const mutations = useSkillMutations();
  const analytics = useAnalytics(30);

  const [draft, setDraft] = useState<typeof emptyDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [goalFor, setGoalFor] = useState<Skill | null>(null);
  const [goalText, setGoalText] = useState("");
  const [goalDue, setGoalDue] = useState("");

  const rows = skills.data?.skills ?? [];
  const goals = skills.data?.goals ?? [];

  const levelData = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of rows) map.set(s.proficiency, (map.get(s.proficiency) ?? 0) + 1);
    return ["Beginner", "Intermediate", "Advanced"].map((l) => ({
      level: l,
      count: map.get(l) ?? 0,
    }));
  }, [rows]);

  const gaps = useMemo(
    () =>
      rows
        .filter((s) => LEVEL_ORDER[s.proficiency] < LEVEL_ORDER[s.targetProficiency])
        .sort(
          (a, b) =>
            LEVEL_ORDER[a.targetProficiency] - LEVEL_ORDER[a.proficiency] -
            (LEVEL_ORDER[b.targetProficiency] - LEVEL_ORDER[b.proficiency]),
        ),
    [rows],
  );

  const recommendations = useMemo(() => {
    const list: Array<{ title: string; body: string }> = [];
    const weakTopics = (analytics.data?.topics ?? [])
      .filter((t) => t.solved < 3)
      .slice(0, 3)
      .map((t) => t.topic);
    const solvedCount = analytics.data?.totals.dsaSolved ?? 0;
    const answered = analytics.data?.totals.answeredInterviews ?? 0;

    if (gaps.length) {
      list.push({
        title: `Close the gap on ${gaps[0].name}`,
        body: `It sits at ${gaps[0].proficiency} with a target of ${gaps[0].targetProficiency}. Block one session this week against its written goal.`,
      });
    }
    if (solvedCount < 25) {
      list.push({
        title: "Build DSA volume steadily",
        body: `You have logged ${solvedCount} solved problems. Aim for a repeatable daily slot rather than a weekend catch-up — the tracker shows your weekly rhythm.`,
      });
    }
    if (weakTopics.length) {
      list.push({
        title: `Revise ${weakTopics.join(", ")}`,
        body: "Topics with fewer than three solved problems are your thinnest coverage right now.",
      });
    }
    if (answered < 10) {
      list.push({
        title: "Practise answers out loud",
        body: `You have saved ${answered} interview answers. Ten well-reviewed answers beat thirty unread ones.`,
      });
    }
    if (!list.length) {
      list.push({
        title: "Keep the review cadence",
        body: "Your records show consistent activity — hold the weekly review and adjust targets as they are met.",
      });
    }
    return list;
  }, [gaps, analytics.data]);

  function openCreate() {
    setEditingId(null);
    setDraft({ ...emptyDraft });
    setFormError(null);
  }

  function openEdit(s: Skill) {
    setEditingId(s.id);
    setDraft({
      name: s.name,
      category: s.category,
      proficiency: s.proficiency,
      targetProficiency: s.targetProficiency,
      goal: s.goal ?? "",
      notes: s.notes ?? "",
    });
    setFormError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const parsed = skillSchema.safeParse(draft);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    try {
      if (editingId) {
        await mutations.update.mutateAsync({ id: editingId, ...parsed.data });
        toast.push("Skill updated.");
      } else {
        await mutations.create.mutateAsync(parsed.data);
        toast.push("Skill added.");
      }
      setDraft(null);
      setEditingId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  async function setLevel(id: string, proficiency: string) {
    try {
      await mutations.update.mutateAsync({ id, proficiency });
      toast.push("Proficiency updated.");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not update.", "error");
    }
  }

  async function submitGoal(e: FormEvent) {
    e.preventDefault();
    if (!goalFor) return;
    const parsed = skillGoalSchema.safeParse({
      skillId: goalFor.id,
      title: goalText,
      dueDate: goalDue || undefined,
    });
    if (!parsed.success) {
      toast.push(parsed.error.issues[0]?.message ?? "Check the goal.", "error");
      return;
    }
    try {
      await mutations.createGoal.mutateAsync(parsed.data);
      toast.push("Goal added.");
      setGoalText("");
      setGoalDue("");
      await skills.refetch();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not add the goal.", "error");
    }
  }

  return (
    <Page>
      <PageTitle
        index="06 / skills"
        title={
          <>
            Skills <span className="serif-em text-[var(--accent-deep)]">matrix.</span>
          </>
        }
        subtitle="Nine core skills preloaded at Beginner — the honest default when proficiency is unknown. Set targets, write goals, and read where the gaps are."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus size={15} /> Add skill
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="border border-[var(--hair)] bg-[var(--card)]">
          <div className="flex items-center justify-between border-b border-[var(--hair)] px-4 py-2.5">
            <span className="micro text-muted">{rows.length} skills tracked</span>
            <span className="micro text-muted">current → target</span>
          </div>

          {skills.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              title="No skills yet"
              body="Add the technologies you are working on and set a target level for each."
              action={
                <Button variant="primary" size="sm" onClick={openCreate}>
                  <Plus size={14} /> Add skill
                </Button>
              }
            />
          ) : (
            <ul>
              {rows.map((s, i) => {
                const skillGoals = goals.filter((g) => g.skillId === s.id);
                return (
                  <motion.li
                    key={s.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.02, 0.2), duration: 0.25 }}
                    className="group border-b border-[var(--hair)] px-4 py-3.5 last:border-0"
                  >
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[14.5px] font-medium">{s.name}</p>
                          <Badge tone="outline">{s.category}</Badge>
                          {s.isCore ? <Badge tone="accent">core</Badge> : null}
                        </div>
                        {s.goal ? (
                          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                            <Target size={11} className="mr-1 inline align-[-1px] text-[var(--accent)]" />
                            {s.goal}
                          </p>
                        ) : null}
                        {s.notes ? (
                          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{s.notes}</p>
                        ) : null}

                        {skillGoals.length > 0 ? (
                          <ul className="mt-2 space-y-1">
                            {skillGoals.map((g) => (
                              <li key={g.id} className="flex items-center gap-2 text-[12.5px]">
                                <input
                                  type="checkbox"
                                  checked={g.completed}
                                  onChange={async () => {
                                    await mutations.updateGoal.mutateAsync({ id: g.id, completed: !g.completed });
                                    await skills.refetch();
                                  }}
                                  aria-label={`Toggle ${g.title}`}
                                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                                />
                                <span className={cn(g.completed && "text-muted line-through")}>{g.title}</span>
                                {g.dueDate ? (
                                  <span className="num text-[11px] text-muted">due {formatDate(g.dueDate)}</span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await mutations.removeGoal.mutateAsync(g.id);
                                    await skills.refetch();
                                  }}
                                  aria-label="Delete goal"
                                  className="ml-auto text-muted hover:text-[var(--signal)]"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          className="field w-36"
                          value={s.proficiency}
                          onChange={(e) => setLevel(s.id, e.target.value)}
                          aria-label={`Proficiency for ${s.name}`}
                        >
                          {PROFICIENCY_LEVELS.map((l) => (
                            <option key={l}>{l}</option>
                          ))}
                        </select>
                        <span className="text-muted">→</span>
                        <select
                          className="field w-36"
                          value={s.targetProficiency}
                          onChange={async (e) => {
                            try {
                              await mutations.update.mutateAsync({
                                id: s.id,
                                targetProficiency: e.target.value,
                              });
                              toast.push("Target level updated.");
                            } catch {
                              toast.push("Could not update target.", "error");
                            }
                          }}
                          aria-label={`Target level for ${s.name}`}
                        >
                          {PROFICIENCY_LEVELS.map((l) => (
                            <option key={l}>{l}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setGoalFor(s)}
                          className="rounded p-1.5 text-muted hover:bg-[var(--wash)] hover:text-fg"
                          aria-label={`Add goal for ${s.name}`}
                        >
                          <Target size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="rounded p-1.5 text-muted hover:bg-[var(--wash)] hover:text-fg"
                          aria-label={`Edit ${s.name}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(s.id)}
                          className="rounded p-1.5 text-muted hover:text-[var(--signal)]"
                          aria-label={`Delete ${s.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Proficiency distribution" index="01">
            {rows.length === 0 ? (
              <EmptyState title="Nothing to chart" body="Add skills to see the distribution." />
            ) : (
              <>
                <Donut
                  data={levelData.filter((l) => l.count > 0).map((l) => ({ name: l.level, value: l.count }))}
                  height={160}
                />
                <Legend
                  items={levelData.map((l, i) => ({
                    name: l.level,
                    value: String(l.count),
                    color: ["#9b98a9", "var(--accent)", "#15803d"][i],
                  }))}
                />
              </>
            )}
          </Panel>

          <Panel title="Gaps to close" index="02">
            {gaps.length === 0 ? (
              <EmptyState title="No gaps recorded" body="Every skill is at or above its target level." />
            ) : (
              <ul className="space-y-3">
                {gaps.slice(0, 6).map((g) => {
                  const pct = Math.round((LEVEL_ORDER[g.proficiency] / LEVEL_ORDER[g.targetProficiency]) * 100);
                  return (
                    <li key={g.id}>
                      <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
                        <span className="truncate">{g.name}</span>
                        <span className="num text-muted">
                          {g.proficiency} → {g.targetProficiency}
                        </span>
                      </div>
                      <ProgressBar value={pct} />
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Recommendations" index="03">
            <div className="mb-3 flex items-center gap-2 text-[12.5px] text-muted">
              <Sparkles size={13} className="text-[var(--accent)]" />
              Derived from your skills, DSA records and interview history.
            </div>
            <ul className="space-y-3">
              {recommendations.map((r) => (
                <li key={r.title} className="border-b border-[var(--hair)] pb-3 last:border-0 last:pb-0">
                  <p className="text-[13.5px] font-medium">{r.title}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{r.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              Suggestions are planning aids based on your own records. They do not guarantee an
              interview, a job or any placement outcome.
            </p>
          </Panel>
        </div>
      </div>

      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={editingId ? "Edit skill" : "Add a skill"}
        description="Proficiency defaults to Beginner — change it only when you know better."
      >
        {draft ? (
          <form onSubmit={submit} className="space-y-4">
            {formError ? <FormError message={formError} /> : null}

            <Field label="Skill name" htmlFor="s-name">
              <Input
                id="s-name"
                autoFocus
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="React.js"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Category" htmlFor="s-cat">
                <Select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} id="s-cat">
                  {["Programming", "Frontend", "Databases", "AI and ML", "Computer Science", "Interview Preparation"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Current" htmlFor="s-prof">
                <Select
                  id="s-prof"
                  value={draft.proficiency}
                  onChange={(e) => setDraft({ ...draft, proficiency: e.target.value })}
                >
                  {PROFICIENCY_LEVELS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Target" htmlFor="s-target">
                <Select
                  id="s-target"
                  value={draft.targetProficiency}
                  onChange={(e) => setDraft({ ...draft, targetProficiency: e.target.value })}
                >
                  {PROFICIENCY_LEVELS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field label="Learning goal" htmlFor="s-goal">
              <Textarea
                id="s-goal"
                rows={2}
                value={draft.goal}
                onChange={(e) => setDraft({ ...draft, goal: e.target.value })}
                placeholder="Hooks, context, routing and performance optimisation"
              />
            </Field>

            <Field label="Notes" htmlFor="s-notes">
              <Textarea
                id="s-notes"
                rows={2}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Where you are stuck, resources in progress…"
              />
            </Field>

            <div className="flex justify-end gap-2 border-t border-[var(--hair)] pt-4">
              <Button type="button" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={mutations.create.isPending || mutations.update.isPending}>
                {editingId ? "Save changes" : "Add skill"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(goalFor)}
        onClose={() => setGoalFor(null)}
        title={`New goal for ${goalFor?.name ?? ""}`}
        description="A concrete milestone with an optional due date."
      >
        <form onSubmit={submitGoal} className="space-y-4">
          <Field label="Goal" htmlFor="g-title">
            <Input
              id="g-title"
              autoFocus
              value={goalText}
              onChange={(e) => setGoalText(e.target.value)}
              placeholder="Finish the trees module and solve 10 tree problems"
            />
          </Field>
          <Field label="Due date (optional)" htmlFor="g-due">
            <Input id="g-due" type="date" value={goalDue} onChange={(e) => setGoalDue(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={() => setGoalFor(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add goal
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(deleteId)} onClose={() => setDeleteId(null)} title="Delete this skill?" description="Its goals are removed too.">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setDeleteId(null)}>Keep it</Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (!deleteId) return;
              try {
                await mutations.remove.mutateAsync(deleteId);
                toast.push("Skill deleted.");
              } finally {
                setDeleteId(null);
              }
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>

      <p className="mt-6 text-[12px] text-muted">
        Target roles offered: {TARGET_ROLES.join(" · ")} — change yours from Settings.
      </p>
    </Page>
  );
}
