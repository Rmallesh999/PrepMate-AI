import Link from "next/link";
import { Mark } from "@/components/mark";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col items-start justify-center px-6 py-16">
      <Mark />
      <p className="stamp-no mt-6">error / 404</p>
      <h1 className="mt-3 text-[28px] font-semibold tracking-tight">
        This page is <span className="serif-em text-[var(--accent-deep)]">not on the sheet.</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        The address does not match any route in PrepMate AI.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white transition hover:bg-[var(--accent-deep)]"
        >
          Back home
        </Link>
        <Link
          href="/app"
          className="inline-flex h-10 items-center rounded-md border border-[var(--hair)] bg-[var(--card)] px-4 text-sm font-medium transition hover:border-[var(--accent)]"
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}
