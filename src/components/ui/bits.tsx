import type { ReactNode } from "react";
import { cn } from "@/lib/format";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "signal" | "done" | "outline";
  className?: string;
}) {
  const tones = {
    neutral: "bg-[color-mix(in_srgb,var(--muted)_12%,transparent)] text-muted",
    accent: "bg-[var(--wash)] text-[var(--accent-deep)]",
    signal: "bg-[color-mix(in_srgb,var(--signal)_12%,transparent)] text-[var(--signal)]",
    done: "bg-[color-mix(in_srgb,var(--done)_12%,transparent)] text-[var(--done)]",
    outline: "border border-[var(--hair)] text-muted",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function SectionHead({
  index,
  title,
  subtitle,
  action,
}: {
  index?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-[var(--hair)] pb-3">
      <div className="min-w-0">
        <div className="flex items-baseline gap-2.5">
          {index ? <span className="stamp-no">{index}</span> : null}
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        </div>
        {subtitle ? (
          <p className="mt-1 max-w-prose text-[13px] leading-relaxed text-muted">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  image,
}: {
  title: string;
  body: string;
  action?: ReactNode;
  image?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
      {image ? (
        <div className="h-32 w-32 overflow-hidden rounded-full border border-[var(--hair)] opacity-80">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="images/empty-page.jpg"
            alt=""
            className="h-full w-full object-cover grayscale-[35%]"
          />
        </div>
      ) : null}
      <div className="max-w-sm">
        <p className="text-[15px] font-semibold">{title}</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{body}</p>
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded bg-[color-mix(in_srgb,var(--muted)_14%,transparent)]",
        className,
      )}
    />
  );
}

export function Spinner({ size = 16 }: { size?: number }) {
  return (
    <span
      aria-label="Loading"
      role="status"
      style={{ width: size, height: size }}
      className="inline-block animate-spin rounded-full border-2 border-[var(--hair)] border-t-[var(--accent)]"
    />
  );
}

export function StatCell({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="px-4 py-3.5">
      <div className="micro text-muted">{label}</div>
      <div
        className={cn(
          "num mt-1.5 text-[26px] leading-none font-medium tracking-tight",
          accent ? "text-[var(--accent-deep)]" : "text-fg",
        )}
      >
        {value}
      </div>
      {sub ? <div className="mt-1.5 text-xs text-muted">{sub}</div> : null}
    </div>
  );
}
