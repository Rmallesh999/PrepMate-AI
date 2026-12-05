import type { ReactNode } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Mark } from "@/components/mark";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (user) redirect("/app");

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden border-r border-[var(--hair)] bg-[var(--card)] lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-[0.5]" />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Mark />
            <span className="text-[15px] font-semibold tracking-tight">PrepMate AI</span>
          </Link>
        </div>

        <div className="relative max-w-md">
          <p className="micro text-muted">Placement preparation, in one workspace</p>
          <h2 className="mt-4 text-[34px] leading-[1.1] font-semibold tracking-tight">
            Prepare smarter.{" "}
            <span className="serif-em text-[var(--accent-deep)]">Practice better.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Study planning, DSA tracking, interview practice and an AI assistant that knows
            your skill profile — everything on one ruled sheet instead of six tabs.
          </p>
          <ul className="mt-8 space-y-3 border-t border-[var(--hair)] pt-6">
            {[
              ["01", "Plan the day, not the semester"],
              ["02", "Log every problem you solve"],
              ["03", "Practise answers out loud, then review"],
            ].map(([n, t]) => (
              <li key={n} className="flex items-baseline gap-3 text-sm">
                <span className="stamp-no">{n}</span>
                <span className="text-muted">{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative text-xs text-muted">
          © {new Date().getFullYear()} PrepMate AI · Your data stays in your account
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Mark />
              <span className="text-[15px] font-semibold tracking-tight">PrepMate AI</span>
            </Link>
            <Link href="/" className="text-[13px] text-muted hover:text-fg">
              ← Home
            </Link>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
