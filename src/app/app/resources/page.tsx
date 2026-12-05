"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ExternalLink, Plus, Search, Trash2, Check } from "lucide-react";
import { Page, PageTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/bits";
import { Field, FormError, Input, Select, Textarea } from "@/components/ui/inputs";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/toast";
import { useResourceMutations, useResources, type Resource } from "@/hooks/queries";
import { RESOURCE_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/format";
import { resourceSchema } from "@/schemas";

const emptyDraft = {
  title: "",
  url: "",
  category: "Programming",
  subject: "",
  description: "",
};

export default function ResourcesPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [category, setCategory] = useState("all");
  const [draft, setDraft] = useState<typeof emptyDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 250);
    return () => window.clearTimeout(t);
  }, [q]);

  const query = useResources({ q: debounced || undefined, category });
  const mutations = useResourceMutations();
  const rows = query.data?.resources ?? [];

  function openCreate() {
    setEditingId(null);
    setDraft({ ...emptyDraft });
    setFormError(null);
  }

  function openEdit(r: Resource) {
    setEditingId(r.id);
    setDraft({
      title: r.title,
      url: r.url,
      category: r.category,
      subject: r.subject ?? "",
      description: r.description ?? "",
    });
    setFormError(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const parsed = resourceSchema.safeParse(draft);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    try {
      if (editingId) {
        await mutations.update.mutateAsync({ id: editingId, ...parsed.data });
        toast.push("Resource updated.");
      } else {
        await mutations.create.mutateAsync(parsed.data);
        toast.push("Resource saved.");
      }
      setDraft(null);
      setEditingId(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  const completed = rows.filter((r) => r.isCompleted).length;

  return (
    <Page>
      <PageTitle
        index="07 / resources"
        title={
          <>
            Learning <span className="serif-em text-[var(--accent-deep)]">resources.</span>
          </>
        }
        subtitle="Your own links, categorised and searchable. PrepMate stores what you save — it never invents resource URLs for you."
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus size={15} /> Save resource
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--hair)] pb-3">
        <div className="relative">
          <Search size={14} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" />
          <input
            className="field w-64 pl-8"
            placeholder="Search title, description, subject…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search resources"
          />
        </div>
        <select className="field w-56" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
          <option value="all">All categories</option>
          {RESOURCE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className="num ml-auto text-[12.5px] text-muted">
          {completed}/{rows.length} completed
        </span>
      </div>

      <div className="mt-4 border border-[var(--hair)] bg-[var(--card)]">
        {query.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title={debounced || category !== "all" ? "No resources match" : "No resources saved"}
            body={
              debounced || category !== "all"
                ? "Clear the search or pick another category."
                : "Save the article, course or documentation page you keep coming back to."
            }
            action={
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus size={14} /> Save resource
              </Button>
            }
          />
        ) : (
          <ul>
            {rows.map((r, i) => (
              <motion.li
                key={r.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.2) }}
                className="ledger-row group flex items-start gap-3 border-b border-[var(--hair)] px-4 py-3.5 last:border-0"
              >
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await mutations.update.mutateAsync({ id: r.id, isCompleted: !r.isCompleted });
                    } catch (err) {
                      toast.push(err instanceof Error ? err.message : "Could not update.", "error");
                    }
                  }}
                  aria-label={r.isCompleted ? "Mark as not completed" : "Mark as completed"}
                  className={cn(
                    "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-[3px] border text-[10px] transition",
                    r.isCompleted
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--hair)] hover:border-[var(--accent)]",
                  )}
                >
                  {r.isCompleted ? <Check size={11} /> : null}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "inline-flex items-center gap-1.5 text-[14px] font-medium hover:text-[var(--accent-deep)]",
                        r.isCompleted && "text-muted line-through",
                      )}
                    >
                      {r.title} <ExternalLink size={12} />
                    </a>
                    <Badge tone="outline">{r.category}</Badge>
                  </div>
                  {r.description ? (
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{r.description}</p>
                  ) : null}
                  <p className="num mt-1 truncate text-[11.5px] text-muted">
                    {r.subject ? `${r.subject} · ` : ""}
                    {r.url}
                  </p>
                </div>

                <div className="flex shrink-0 gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    aria-label={`Edit ${r.title}`}
                    className="rounded px-2 py-1 text-[12px] text-muted hover:bg-[var(--wash)] hover:text-fg"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(r.id)}
                    aria-label={`Delete ${r.title}`}
                    className="rounded p-1.5 text-muted hover:text-[var(--signal)]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={editingId ? "Edit resource" : "Save a resource"}
        description="Paste a link you actually use."
        wide
      >
        {draft ? (
          <form onSubmit={submit} className="space-y-4">
            {formError ? <FormError message={formError} /> : null}

            <Field label="Title" htmlFor="r-title">
              <Input
                id="r-title"
                autoFocus
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="React docs — Thinking in React"
              />
            </Field>

            <Field label="URL" htmlFor="r-url" hint="https://…">
              <Input
                id="r-url"
                type="url"
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                placeholder="https://react.dev/learn/thinking-in-react"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" htmlFor="r-cat">
                <Select id="r-cat" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                  {RESOURCE_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Subject (optional)" htmlFor="r-subject">
                <Input
                  id="r-subject"
                  value={draft.subject}
                  onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                  placeholder="React"
                />
              </Field>
            </div>

            <Field label="Description (optional)" htmlFor="r-desc">
              <Textarea
                id="r-desc"
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Why it is worth returning to…"
              />
            </Field>

            <div className="flex justify-end gap-2 border-t border-[var(--hair)] pt-4">
              <Button type="button" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={mutations.create.isPending || mutations.update.isPending}>
                {editingId ? "Save changes" : "Save resource"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal open={Boolean(deleteId)} onClose={() => setDeleteId(null)} title="Delete this resource?" description="The link and its notes are removed.">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setDeleteId(null)}>Keep it</Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (!deleteId) return;
              try {
                await mutations.remove.mutateAsync(deleteId);
                toast.push("Resource deleted.");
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
