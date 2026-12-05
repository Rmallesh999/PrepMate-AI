"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BellRing, CheckCheck, RefreshCw, Trash2 } from "lucide-react";
import { Page, PageTitle, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/bits";
import { useToast } from "@/components/toast";
import {
  useAccount,
  useNotificationMutations,
  useNotifications,
} from "@/hooks/queries";
import { api } from "@/lib/client";
import { cn, formatDate } from "@/lib/format";

const KIND_TONE: Record<string, "signal" | "accent" | "done" | "neutral"> = {
  overdue: "signal",
  upcoming: "accent",
  milestone: "done",
};

export default function NotificationsPage() {
  const toast = useToast();
  const query = useNotifications();
  const mutations = useNotificationMutations();
  const account = useAccount();
  const [savingPrefs, setSavingPrefs] = useState(false);

  const rows = query.data?.notifications ?? [];
  const prefs = account.data?.preferences;

  async function togglePref(key: "notifyUpcoming" | "notifyOverdue" | "notifyMilestones" | "notifyReminders") {
    if (!prefs) return;
    setSavingPrefs(true);
    try {
      await api("/api/account/preferences", {
        method: "PATCH",
        body: JSON.stringify({ [key]: !prefs[key] }),
      });
      await account.refetch();
      toast.push("Preference saved.");
    } catch {
      toast.push("Could not save the preference.", "error");
    } finally {
      setSavingPrefs(false);
    }
  }

  return (
    <Page>
      <PageTitle
        index="09 / notifications"
        title={
          <>
            Notifications & <span className="serif-em text-[var(--accent-deep)]">reminders.</span>
          </>
        }
        subtitle="Generated from your real records — overdue and upcoming tasks, milestones and study reminders. In-app only: no email or browser push is claimed."
        actions={
          <>
            <Button
              onClick={async () => {
                const res = await mutations.refresh.mutateAsync();
                toast.push(
                  res.created ? `${res.created} new notification${res.created === 1 ? "" : "s"}.` : "Nothing new to report.",
                );
              }}
              disabled={mutations.refresh.isPending}
            >
              <RefreshCw size={14} className={mutations.refresh.isPending ? "animate-spin" : ""} />
              Generate from my data
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                await mutations.markAll.mutateAsync();
                toast.push("All marked as read.");
              }}
              disabled={(query.data?.unread ?? 0) === 0}
            >
              <CheckCheck size={14} /> Mark all read
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <div className="border border-[var(--hair)] bg-[var(--card)]">
          <div className="flex items-center justify-between border-b border-[var(--hair)] px-4 py-2.5">
            <span className="micro text-muted">
              {rows.length} notification{rows.length === 1 ? "" : "s"}
            </span>
            <span className="num text-[12px] text-muted">
              {query.data?.unread ?? 0} unread
            </span>
          </div>

          {query.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              title="No notifications"
              body="Generate them from your tasks, DSA records and study sessions — they only ever reflect data you created."
              action={
                <Button
                  size="sm"
                  variant="primary"
                  onClick={async () => {
                    const res = await mutations.refresh.mutateAsync();
                    toast.push(res.created ? `${res.created} created.` : "Nothing to report yet.");
                  }}
                >
                  <BellRing size={14} /> Generate
                </Button>
              }
            />
          ) : (
            <ul>
              {rows.map((n, i) => (
                <motion.li
                  key={n.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.02, 0.2) }}
                  className={cn(
                    "ledger-row flex items-start gap-3 border-b border-[var(--hair)] px-4 py-3.5 last:border-0",
                    !n.isRead && "bg-[color-mix(in_srgb,var(--wash)_35%,transparent)]",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                      n.kind === "overdue"
                        ? "bg-[var(--signal)]"
                        : n.kind === "milestone"
                          ? "bg-[var(--done)]"
                          : "bg-[var(--accent)]",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <p className={cn("text-[14px]", !n.isRead ? "font-medium" : "text-muted")}>
                        {n.title}
                      </p>
                      <Badge tone={KIND_TONE[n.kind] ?? "neutral"}>{n.kind}</Badge>
                    </div>
                    {n.body ? <p className="mt-1 text-[12.5px] text-muted">{n.body}</p> : null}
                    <p className="num mt-1.5 text-[11.5px] text-muted">
                      {formatDate(n.createdAt.toISOString(), {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1">
                    {!n.isRead ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await mutations.markRead.mutateAsync(n.id);
                        }}
                      >
                        Mark read
                      </Button>
                    ) : null}
                    <button
                      type="button"
                      onClick={async () => {
                        await mutations.remove.mutateAsync(n.id);
                      }}
                      aria-label="Delete notification"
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

        <div className="space-y-6">
          <Panel title="Notification preferences" index="01">
            {!prefs ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <ul className="space-y-3">
                {(
                  [
                    ["notifyUpcoming", "Upcoming tasks", "Due today and tomorrow"],
                    ["notifyOverdue", "Overdue tasks", "Past the due date and still open"],
                    ["notifyMilestones", "Study milestones", "Log totals and solved-problem rounds"],
                    ["notifyReminders", "Practice reminders", "Nudges when your own rhythm slips"],
                  ] as const
                ).map(([key, label, hint]) => (
                  <li key={key} className="flex items-start justify-between gap-3 border-b border-[var(--hair)] pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-[13.5px] font-medium">{label}</p>
                      <p className="text-[12px] text-muted">{hint}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs[key]}
                      aria-label={label}
                      disabled={savingPrefs}
                      onClick={() => togglePref(key)}
                      className={cn(
                        "relative h-5 w-10 shrink-0 rounded-full border transition",
                        prefs[key]
                          ? "border-[var(--accent)] bg-[var(--accent)]"
                          : "border-[var(--hair)] bg-[color-mix(in_srgb,var(--muted)_18%,transparent)]",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all",
                          prefs[key] ? "left-5" : "left-0.5",
                        )}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              These control in-app notifications only. Email and browser push would need an
              email provider and notification permission, which are not configured here.
            </p>
          </Panel>
        </div>
      </div>
    </Page>
  );
}
