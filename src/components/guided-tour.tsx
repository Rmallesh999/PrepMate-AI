"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarRange,
  Check,
  Code2,
  LayoutDashboard,
  MessageSquareText,
  MessagesSquare,
  PieChart,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";
import { useInvalidateAccount } from "@/hooks/queries";
import { cn } from "@/lib/format";

export type GuidedTourStep = {
  index: string;
  href: string;
  title: string;
  description: string;
  icon: typeof LayoutDashboard;
};

export const GUIDED_TOUR_STEPS: GuidedTourStep[] = [
  {
    index: "01",
    href: "/app",
    title: "Dashboard",
    description:
      "Your overview of placement preparation — monitor study hours, daily tasks, DSA progress, and your active streak in one place.",
    icon: LayoutDashboard,
  },
  {
    index: "02",
    href: "/app/planner",
    title: "Study Planner",
    description:
      "Create and organize study plans by subject, priority, and due date across Today, Upcoming, Calendar, and Week views.",
    icon: CalendarRange,
  },
  {
    index: "03",
    href: "/app/dsa",
    title: "DSA Tracker",
    description:
      "Log coding problems across LeetCode, CodeChef, Codeforces, and more with difficulty, topics, and solution notes.",
    icon: Code2,
  },
  {
    index: "04",
    href: "/app/assistant",
    title: "AI Assistant",
    description:
      "Get AI-powered learning help with seven teaching modes, from beginner explanations to interview-ready answers.",
    icon: MessageSquareText,
  },
  {
    index: "05",
    href: "/app/interview",
    title: "Interview Practice",
    description:
      "Practice technical and HR interview questions, save your written responses, and review past sessions anytime.",
    icon: MessagesSquare,
  },
  {
    index: "06",
    href: "/app/skills",
    title: "Skills Tracker",
    description:
      "Track core skills, update your current and target proficiency levels, and spot preparation gaps early.",
    icon: Target,
  },
  {
    index: "07",
    href: "/app/analytics",
    title: "Analytics",
    description:
      "Understand your learning progress across 7-, 30-, and 90-day windows for study hours, tasks, DSA, and interviews.",
    icon: PieChart,
  },
];

type AnchorPos = { top: number; left: number; arrowTop: number } | null;

export function GuidedTour({
  initialStatus,
  sidebarCollapsed,
  onActiveHrefChange,
}: {
  initialStatus: string;
  sidebarCollapsed: boolean;
  onActiveHrefChange: (href: string | null) => void;
}) {
  const router = useRouter();
  const invalidateAccount = useInvalidateAccount();
  const [status, setStatus] = useState(initialStatus);
  const [stepIndex, setStepIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [anchor, setAnchor] = useState<AnchorPos>(null);

  const isOpen = status === "pending";
  const current = GUIDED_TOUR_STEPS[stepIndex] ?? GUIDED_TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === GUIDED_TOUR_STEPS.length - 1;
  const progressPct = ((stepIndex + 1) / GUIDED_TOUR_STEPS.length) * 100;

  useEffect(() => {
    onActiveHrefChange(isOpen ? current.href : null);
    return () => onActiveHrefChange(null);
  }, [isOpen, current.href, onActiveHrefChange]);

  const measureAnchor = useCallback(() => {
    if (!isOpen || typeof window === "undefined") return;
    if (window.innerWidth < 1024) {
      setAnchor(null);
      return;
    }

    const candidates = document.querySelectorAll<HTMLElement>(
      `[data-tour-href="${current.href}"]`,
    );
    let targetEl: HTMLElement | null = null;
    candidates.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) targetEl = el;
    });

    if (!targetEl) {
      setAnchor(null);
      return;
    }

    const rect = (targetEl as HTMLElement).getBoundingClientRect();
    const cardHeight = 250;
    const targetMidY = rect.top + rect.height / 2;
    const top = Math.min(
      Math.max(16, targetMidY - 72),
      Math.max(16, window.innerHeight - cardHeight - 16),
    );
    const arrowTop = Math.min(Math.max(20, targetMidY - top - 6), cardHeight - 28);

    setAnchor({
      top,
      left: rect.right + 14,
      arrowTop,
    });
  }, [isOpen, current.href]);

  useEffect(() => {
    if (!isOpen) return;
    const raf = window.requestAnimationFrame(measureAnchor);
    const timer = window.setTimeout(measureAnchor, 220);
    window.addEventListener("resize", measureAnchor);
    window.addEventListener("scroll", measureAnchor, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", measureAnchor);
      window.removeEventListener("scroll", measureAnchor, true);
    };
  }, [isOpen, measureAnchor, sidebarCollapsed]);

  const finishWithStatus = useCallback(
    async (outcome: "completed" | "skipped") => {
      if (saving) return;
      setSaving(true);
      setStatus(outcome);
      onActiveHrefChange(null);
      try {
        await api("/api/account/preferences", {
          method: "PATCH",
          body: JSON.stringify({ guidedTourStatus: outcome }),
        });
        await invalidateAccount();
        router.refresh();
      } catch {
        setStatus("pending");
      } finally {
        setSaving(false);
      }
    },
    [saving, onActiveHrefChange, invalidateAccount, router],
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        void finishWithStatus("skipped");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, finishWithStatus]);

  const StepIcon = current.icon;

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.aside
          key="guided-tour"
          role="dialog"
          aria-modal="false"
          aria-label="PrepMate AI Guided Tour"
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          style={
            anchor
              ? { top: anchor.top, left: anchor.left }
              : undefined
          }
          className={cn(
            "fixed z-40 rounded-lg border border-[var(--hair)] bg-[var(--card)] p-4 shadow-[var(--shadow-soft)]",
            anchor
              ? "w-[340px]"
              : "inset-x-4 bottom-4 mx-auto max-w-md lg:bottom-6 lg:left-auto lg:right-6 lg:w-[340px]",
          )}
        >
          {anchor ? (
            <span
              aria-hidden="true"
              style={{ top: anchor.arrowTop }}
              className="absolute -left-[6px] h-3 w-3 rotate-45 border-b border-l border-[var(--hair)] bg-[var(--card)]"
            />
          ) : null}

          {/* header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--wash)] text-[var(--accent-deep)]">
                <Sparkles size={13} />
              </span>
              <span className="micro text-[var(--accent-deep)]">
                Quick tour · Step {stepIndex + 1} of {GUIDED_TOUR_STEPS.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void finishWithStatus("skipped")}
              disabled={saving}
              aria-label="Skip tour"
              className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[12px] text-muted transition hover:bg-[var(--wash)] hover:text-fg disabled:opacity-50"
            >
              Skip Tour
              <X size={13} />
            </button>
          </div>

          {/* progress bar */}
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[var(--hair)]">
            <motion.div
              className="h-full rounded-full bg-[var(--accent)]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          {/* step content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={current.href}
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4"
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--hair)] bg-[var(--bg)] text-[var(--accent-deep)]">
                  <StepIcon size={15} />
                </span>
                <div className="min-w-0">
                  <span className="stamp-no">{current.index}</span>
                  <h2 className="text-[15px] font-semibold tracking-tight text-fg">
                    {current.title}
                  </h2>
                </div>
              </div>
              <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                {current.description}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* step dots + controls */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--hair)] pt-3">
            <div className="flex items-center gap-1" aria-hidden="true">
              {GUIDED_TOUR_STEPS.map((s, idx) => (
                <span
                  key={s.href}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-200",
                    idx === stepIndex
                      ? "w-4 bg-[var(--accent)]"
                      : idx < stepIndex
                        ? "w-1.5 bg-[var(--accent)] opacity-45"
                        : "w-1.5 bg-[var(--hair)]",
                  )}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isFirst || saving}
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft size={13} /> Previous
              </Button>
              {isLast ? (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={saving}
                  onClick={() => void finishWithStatus("completed")}
                >
                  <Check size={13} /> Finish Tour
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={saving}
                  onClick={() =>
                    setStepIndex((i) => Math.min(GUIDED_TOUR_STEPS.length - 1, i + 1))
                  }
                >
                  Next <ArrowRight size={13} />
                </Button>
              )}
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
