"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiClientError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/inputs";
import { Spinner } from "@/components/ui/bits";

/**
 * Email verification. Without an SMTP provider configured the token is shown by
 * the signup response during development; paste it here (or follow the link the
 * provider sends in production).
 */
export default function VerifyEmailPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("token");
    if (t) setToken(t);
  }, []);

  async function verify(value?: string) {
    const useToken = value ?? token;
    if (!useToken) {
      setError("Paste the verification token from your signup or email.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/api/auth/verify", { method: "POST", body: JSON.stringify({ token: useToken }) });
      setDone(true);
      window.setTimeout(() => {
        router.push("/login");
        router.refresh();
      }, 900);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="stamp-no">01 / verification</p>
      <h1 className="mt-3 text-[30px] leading-tight font-semibold tracking-tight">
        Verify your <span className="serif-em text-[var(--accent-deep)]">email.</span>
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Enter the token from your verification email. In local development the signup
        response returns it directly.
      </p>

      <div className="mt-7 space-y-4">
        {error ? <FormError message={error} /> : null}
        {done ? (
          <div className="rounded-md border border-[var(--hair)] bg-[color-mix(in_srgb,var(--done)_10%,transparent)] px-3 py-3 text-[13px] text-[var(--done)]">
            Verified — redirecting you to sign in.
          </div>
        ) : null}

        <Field label="Verification token" htmlFor="token">
          <Input
            id="token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="paste the token"
            className="num"
          />
        </Field>

        <Button
          variant="primary"
          className="w-full"
          size="lg"
          disabled={busy || done}
          onClick={() => verify()}
        >
          {busy ? <Spinner size={14} /> : null}
          {busy ? "Verifying…" : "Verify email"}
        </Button>
      </div>

      <p className="mt-6 border-t border-[var(--hair)] pt-5 text-[13px] text-muted">
        <Link href="/login" className="font-medium text-[var(--accent-deep)] hover:underline">
          ← Back to sign in
        </Link>
      </p>
    </div>
  );
}
