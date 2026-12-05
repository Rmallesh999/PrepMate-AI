import type { ReactNode } from "react";
import { cn } from "@/lib/format";

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8", className)}>
      {children}
    </div>
  );
}

export function PageTitle({
  index,
  title,
  subtitle,
  actions,
}: {
  index: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hair)] pb-4">
      <div className="min-w-0">
        <p className="stamp-no">{index}</p>
        <h1 className="mt-2 text-[26px] leading-tight font-semibold tracking-tight sm:text-[30px]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  index,
  action,
  children,
  className,
}: {
  title: string;
  index?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border border-[var(--hair)] bg-[var(--card)]", className)}>
      <header className="flex items-center justify-between gap-3 border-b border-[var(--hair)] px-4 py-3">
        <div className="flex items-baseline gap-2.5">
          {index ? <span className="stamp-no">{index}</span> : null}
          <h2 className="text-[13.5px] font-semibold tracking-tight">{title}</h2>
        </div>
        {action}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}
