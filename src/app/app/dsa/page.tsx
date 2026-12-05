"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Page, PageTitle, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/bits";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/inputs";
import { Modal } from "@/components/ui/modal";
import { Bars, Donut, Legend, ProgressBar } from "@/components/ui/charts";
import { useToast } from "@/components/toast";
import { useAnalytics, useProblemMutations, useProblems, type Problem } from "@/hooks/queries";
import { DIFFICULTIES, DSA_STATUSES, DSA_TOPICS, PLATFORMS } from "@/lib/constants";
import { addDaysISO, cn, formatDate, minutesToLabel, todayISO } from "@/lib/format";
import { dsaSchema } from "@/schemas";

const emptyDraft = {
  title: "",
  platform: "LeetCode",
  url: "",
  difficulty: "Medium",
  topic: "Arrays",
  status: "Attempted",
  attemptedOn: todayISO(),
  solvedOn: "",
  timeTakenMinutes: 30,
  notes: "",
  approach: "",
};

export default function DsaPage() {
  const toast = useToast();
  const today = todayISO();

  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [topic, setTopic] = useState("all");
  const [status, setStatus] = useState("all");
  const [platform, setPlatform] = useState("all");
  const [sort, setSort] = useState("recent");
  const [draft, setDraft] = useState<typeof emptyDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q]);

  const query = useProblems({
    q: debounced || undefined,
    difficulty,
    topic,
    status,
    platform,
    sort,
  });
  const analytics = useAnalytics(30);
  const mutations = useProblemMutations();

  const rows = query.data?.problems ?? [];

  const streak = useMemo(() => {
    const dates = new Set(
      (query.data?.problems ?? [])
        .filter((p) => p.status === "Solved" && p.solvedOn)
        .map((p) => p.solvedOn as string),
    );
    let count = 0;
    let cursor = dates.has(today) ? today : addDaysISO(today, -1);
    while (dates.has(cursor)) {
      count += 1;
      cursor = addDaysISO(cursor, -1);
    }
    return count;
  }, [query.data, today]);

  const totals = useMemo(() => {
    const list = query.data?.problems ?? [];
    return {
      total: list.length,
      solved: list.filter((p) => p.status === "Solved").length,
      attempted: list.filter((p) => p.status === "Attempted").length,
      review: list.filter((p) => p.status === "Review").length,
      minutes: list.reduce((s, p) => s + (p.timeTakenMinutes ?? 0), 0),
    };
  }, [query.data]);

  const weekly = useMemo(() => {
    const list = analytics.data?.days ?? [];
    return list.slice(-7).map((d) => ({
      label: new Date(`${d.date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 2),
      value: d.dsaSolved,
    }));
  }, [analytics.data]);

  function openCreate() {
    setEditingId(null);
    setDraft({ ...emptyDraft });
    setFormError(null);
  }

  function openEdit(p: Problem) {
    setEditingId(p.id);
    setDraft({
      title: p.title,
      platform: p.platform,
      url: p.url ?? "",
      difficulty: p.difficulty,
      topic: p.topic,
      status: p.status,
      attemptedOn: p.attemptedOn ?? "",
      solvedOn: p.solvedOn ?? "",
      timeTakenMinutes: p.timeTakenMinutes ?? 30,
      notes: p.notes ?? "",
      approach: p.approach ?? "",
    });
    setFormError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const parsed = dsaSchema.safeParse({
      ...draft,
      url: draft.url.trim(),
      attemptedOn: draft.attemptedOn || undefined,
      solvedOn: draft.solvedOn || undefined,
      timeTakenMinutes: draft.timeTakenMinutes ? Number(draft.timeTakenMinutes) : null,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    try {
      if (editingId) {
        await mutations.update.mutateAsync({ id: editingId, ...parsed.data });
        toast.push("Problem updated.");
      } else {
        await mutations.create.mutateAsync(parsed.data);
        toast.push("Problem logged.");
      }
      setDraft(null);
      setEditingId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  async function cycleStatus(p: Problem) {
    const next =
      p.status === "Attempted" ? "Solved" : p.status === "Solved" ? "Review" : "Attempted";
    try {
      await mutations.update.mutateAsync({
        id: p.id,
        status: next,
        solvedOn: next === "Solved" ? p.solvedOn ?? today : p.solvedOn,
      });
      toast.push(`Marked ${next.toLowerCase()}.`);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not update.", "error");
    }
  }

  const difficultyStats = analytics.data?.difficulty ?? [];

  return (
    <Page>
      <PageTitle
        index="03 / dsa tracker"
        title={
          <>
            DSA <span className="serif-em text-[var(--accent-deep)]">tracker.</span>
          </>
        }
        subtitle="Log every problem you attempt with platform, topic, difficulty and your approach. Manual logging only — no platform sync is claimed."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus size={15} /> Log problem
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-px overflow-hidden border border-[var(--hair)] bg-[var(--hair)] sm:grid-cols-3 lg:grid-cols-6">
        {[
          ["Logged", String(totals.total), "all records"],
          ["Solved", String(totals.solved), `${totals.total ? Math.round((totals.solved / totals.total) * 100) : 0}% of logged`],
          ["Attempted", String(totals.attempted), "not yet solved"],
          ["Review queue", String(totals.review), "worth revisiting"],
          ["Time invested", minutesToLabel(totals.minutes), "self-reported"],
          ["Solving streak", `${streak}d`, streak ? "consecutive days" : "start today"],
        ].map(([label, value, sub], i) => (
          <div key={label} className="bg-[var(--card)] px-4 py-3.5">
            <div className="micro text-muted">{label}</div>
            <div
              className={cn(
                "num mt-1.5 text-[24px] leading-none font-medium tracking-tight",
                i === 5 && streak > 0 && "text-[var(--accent-deep)]",
              )}
            >
              {value}
            </div>
            <div className="mt-1.5 text-[11.5px] text-muted">{sub}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div>
          {/* filters */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hair)] pb-3">
            <div className="relative">
              <Search size={14} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
              <input
                className="field w-52 pl-8"
                placeholder="Search problems…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search problems"
              />
            </div>
            <select className="field w-32" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Difficulty">
              <option value="all">All difficulties</option>
              {DIFFICULTIES.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <select className="field w-40" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic">
              <option value="all">All topics</option>
              {DSA_TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select className="field w-32" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
              <option value="all">All statuses</option>
              {DSA_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select className="field w-36" value={platform} onChange={(e) => setPlatform(e.target.value)} aria-label="Platform">
              <option value="all">All platforms</option>
              {PLATFORMS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select className="field w-32" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              <option value="recent">Newest</option>
              <option value="title">Title</option>
              <option value="difficulty">Difficulty</option>
            </select>
          </div>

          <div className="mt-4 border border-[var(--hair)] bg-[var(--card)]">
            <div className="flex items-center justify-between border-b border-[var(--hair)] px-4 py-2.5">
              <span className="micro text-muted">
                {rows.length} problem{rows.length === 1 ? "" : "s"}
              </span>
              <span className="micro text-muted">click status to cycle</span>
            </div>

            {query.isLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <EmptyState
                title="No problems logged yet"
                body="Record the next problem you solve — title, platform, topic and your approach compound over the semester."
                action={
                  <Button variant="primary" size="sm" onClick={openCreate}>
                    <Plus size={14} /> Log a problem
                  </Button>
                }
              />
            ) : (
              <ul>
                <AnimatePresence initial={false}>
                  {rows.map((p, i) => (
                    <motion.li
                      key={p.id}
                      layout
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(i * 0.015, 0.15) }}
                      className="ledger-row group relative flex items-start gap-3 border-b border-[var(--hair)] px-4 py-3 last:border-0"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <p className="text-[14px] font-medium">{p.title}</p>
                          <Badge tone={p.difficulty === "Hard" ? "signal" : p.difficulty === "Easy" ? "done" : "neutral"}>
                            {p.difficulty}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => cycleStatus(p)}
                            title="Cycle status"
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[11px] font-medium transition",
                              p.status === "Solved"
                                ? "bg-[color-mix(in_srgb,var(--done)_14%,transparent)] text-[var(--done)]"
                                : p.status === "Review"
                                  ? "bg-[var(--wash)] text-[var(--accent-deep)]"
                                  : "bg-[color-mix(in_srgb,var(--muted)_12%,transparent)] text-muted",
                            )}
                          >
                            {p.status}
                          </button>
                        </div>
                        <p className="num mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                          <span className="text-[var(--accent-deep)]">{p.topic}</span>
                          <span>{p.platform}</span>
                          {p.attemptedOn ? <span>attempted {formatDate(p.attemptedOn)}</span> : null}
                          {p.solvedOn ? <span>solved {formatDate(p.solvedOn)}</span> : null}
                          {p.timeTakenMinutes ? <span>{minutesToLabel(p.timeTakenMinutes)}</span> : null}
                          {p.url ? (
                            <a
                              href={p.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[var(--accent-deep)] hover:underline"
                            >
                              open <ExternalLink size={10} />
                            </a>
                          ) : null}
                        </p>
                        {p.approach ? (
                          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted">
                            <span className="text-fg">Approach: </span>
                            {p.approach}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          aria-label={`Edit ${p.title}`}
                          className="rounded p-1.5 text-muted hover:bg-[var(--wash)] hover:text-fg"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(p.id)}
                          aria-label={`Delete ${p.title}`}
                          className="rounded p-1.5 text-muted hover:bg-[color-mix(in_srgb,var(--signal)_10%,transparent)] hover:text-[var(--signal)]"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {p.status === "Solved" ? <span className="stamp-mark" aria-hidden /> : null}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <Panel title="Difficulty split" index="rail">
            {totals.total === 0 ? (
              <EmptyState title="Nothing to split" body="The distribution fills as you log problems." />
            ) : (
              <>
                <Donut data={difficultyStats.filter((d) => d.total > 0).map((d) => ({ name: d.difficulty, value: d.total }))} />
                <Legend
                  items={difficultyStats.map((d, i) => ({
                    name: d.difficulty,
                    value: `${d.solved}/${d.total}`,
                    color: ["var(--accent)", "#c2410c", "#15803d"][i],
                  }))}
                />
              </>
            )}
          </Panel>

          <Panel title="Solved this week" index="rail">
            {weekly.some((w) => w.value > 0) ? (
              <Bars data={weekly} />
            ) : (
              <EmptyState title="No solves in 7 days" body="Log a solved problem and the week fills in." />
            )}
          </Panel>

          <Panel title="Topic coverage" index="rail">
            {(analytics.data?.topics.length ?? 0) === 0 ? (
              <EmptyState title="No topics yet" body="Topic coverage is computed from your logged problems." />
            ) : (
              <ul className="space-y-3">
                {analytics.data!.topics.slice(0, 8).map((t) => {
                  const pct = t.total ? Math.round((t.solved / t.total) * 100) : 0;
                  return (
                    <li key={t.topic}>
                      <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
                        <span className="truncate">{t.topic}</span>
                        <span className="num text-muted">{t.solved}/{t.total}</span>
                      </div>
                      <ProgressBar value={pct} />
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={editingId ? "Edit problem" : "Log a problem"}
        description="Everything except the title is optional."
        wide
      >
        {draft ? (
          <form onSubmit={submit} className="space-y-4">
            {formError ? <FormError message={formError} /> : null}

            <Field label="Problem title" htmlFor="p-title">
              <Input
                id="p-title"
                autoFocus
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Search in rotated sorted array"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Platform" htmlFor="p-platform">
                <Select id="p-platform" value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })}>
                  {PLATFORMS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Difficulty" htmlFor="p-diff">
                <Select id="p-diff" value={draft.difficulty} onChange={(e) => setDraft({ ...draft, difficulty: e.target.value })}>
                  {DIFFICULTIES.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Topic" htmlFor="p-topic">
                <Select id="p-topic" value={draft.topic} onChange={(e) => setDraft({ ...draft, topic: e.target.value })}>
                  {DSA_TOPICS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Status" htmlFor="p-status">
                <Select id="p-status" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
                  {DSA_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Attempted" htmlFor="p-att">
                <Input id="p-att" type="date" value={draft.attemptedOn} onChange={(e) => setDraft({ ...draft, attemptedOn: e.target.value })} />
              </Field>
              <Field label="Solved" htmlFor="p-solved">
                <Input id="p-solved" type="date" value={draft.solvedOn} onChange={(e) => setDraft({ ...draft, solvedOn: e.target.value })} />
              </Field>
              <Field label="Minutes" htmlFor="p-min">
                <Input
                  id="p-min"
                  type="number"
                  min={1}
                  max={2400}
                  value={draft.timeTakenMinutes ?? ""}
                  onChange={(e) => setDraft({ ...draft, timeTakenMinutes: Number(e.target.value) })}
                />
              </Field>
            </div>

            <Field label="Problem URL (optional)" htmlFor="p-url">
              <Input
                id="p-url"
                type="url"
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                placeholder="https://…"
              />
            </Field>

            <Field label="Solution approach" htmlFor="p-approach">
              <Textarea
                id="p-approach"
                rows={3}
                value={draft.approach}
                onChange={(e) => setDraft({ ...draft, approach: e.target.value })}
                placeholder="Two pointers with a shrinking window; edge case when all elements are equal."
              />
            </Field>

            <Field label="Notes" htmlFor="p-notes">
              <Textarea id="p-notes" rows={2} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            </Field>

            <div className="flex justify-end gap-2 border-t border-[var(--hair)] pt-4">
              <Button type="button" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={mutations.create.isPending || mutations.update.isPending}>
                {editingId ? "Save changes" : "Log problem"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal open={Boolean(deleteId)} onClose={() => setDeleteId(null)} title="Delete this problem?" description="The record is removed permanently.">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setDeleteId(null)}>Keep it</Button>
          <Button
            variant="danger"
            disabled={mutations.remove.isPending}
            onClick={async () => {
              if (!deleteId) return;
              try {
                await mutations.remove.mutateAsync(deleteId);
                toast.push("Problem deleted.");
              } finally {
                setDeleteId(null);
              }
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </Page>
  );
}
