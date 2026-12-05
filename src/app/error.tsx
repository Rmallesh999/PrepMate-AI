"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col items-start justify-center px-6 py-16">
      <p className="stamp-no">error / 500</p>
      <h1 className="mt-3 text-[28px] font-semibold tracking-tight">
        Something went <span className="serif-em text-[var(--accent-deep)]">wrong.</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        The page could not be rendered. Your data is unaffected — retry, or go back to the
        dashboard.
      </p>
      <div className="mt-6 flex gap-3">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
        <Link href="/app">
          <Button>Back to dashboard</Button>
        </Link>
      </div>
      {error.digest ? (
        <p className="num mt-6 text-[12px] text-muted">Reference: {error.digest}</p>
      ) : null}
    </div>
  );
}
