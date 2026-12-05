"use client";

export function GoogleAuthSection({ enabled }: { enabled: boolean }) {
  return (
    <div className="mt-6">
      {enabled ? (
        <a
          href="/api/auth/google"
          className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[var(--hair)] bg-[var(--card)] px-4 text-sm font-medium text-fg transition-all duration-150 hover:border-[var(--accent)] hover:text-[var(--accent-deep)] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <GoogleMark />
          Continue with Google
        </a>
      ) : (
        <div>
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex h-10 w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-md border border-[var(--hair)] bg-[var(--card)] px-4 text-sm font-medium text-fg opacity-50"
          >
            <GoogleMark />
            Continue with Google
          </button>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Google sign-in is disabled until{" "}
            <code className="font-mono text-[11px]">GOOGLE_CLIENT_ID</code> and{" "}
            <code className="font-mono text-[11px]">GOOGLE_CLIENT_SECRET</code> are set in{" "}
            <code className="font-mono text-[11px]">.env</code>.
          </p>
        </div>
      )}

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--hair)]" />
        <span className="micro text-muted">or</span>
        <div className="h-px flex-1 bg-[var(--hair)]" />
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.94H1.3v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.31A7.18 7.18 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.3 6.6l4 3.09c.94-2.84 3.58-4.94 6.7-4.94Z"
      />
    </svg>
  );
}
