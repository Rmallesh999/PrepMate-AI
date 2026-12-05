"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { forgotSchema } from "@/schemas";
import { api, ApiClientError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/inputs";
import { Spinner } from "@/components/ui/bits";

type Values = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = async (values: Values) => {
    setServerError(null);
    try {
      const res = await api<{ devToken: string | null }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setSent(true);
      setDevToken(res.devToken);
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Could not send the request.");
    }
  };

  return (
    <div>
      <p className="stamp-no">02 / recovery</p>
      <h1 className="mt-3 text-[30px] leading-tight font-semibold tracking-tight">
        Reset your <span className="serif-em text-[var(--accent-deep)]">password.</span>
      </h1>
      <p className="mt-2 text-sm text-muted">
        We issue a single-use token valid for one hour.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
        {serverError ? <FormError message={serverError} /> : null}

        {sent ? (
          <div className="rounded-md border border-[var(--hair)] bg-[var(--wash)] px-3 py-3 text-[13px] leading-relaxed">
            If that address exists, a reset link has been issued.
            {devToken ? (
              <>
                {" "}
                No email provider is configured on this deployment, so continue with{" "}
                <Link
                  href={`/reset-password?token=${devToken}`}
                  className="font-medium text-[var(--accent-deep)] underline"
                >
                  this reset link
                </Link>
                .
              </>
            ) : null}
          </div>
        ) : (
          <Field label="Email address" htmlFor="email" error={errors.email?.message}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="field"
              placeholder="you@college.edu"
              {...register("email")}
            />
          </Field>
        )}

        {!sent ? (
          <Button type="submit" variant="primary" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? <Spinner size={14} /> : null}
            {isSubmitting ? "Issuing link…" : "Send reset link"}
          </Button>
        ) : null}
      </form>

      <p className="mt-6 border-t border-[var(--hair)] pt-5 text-[13px] text-muted">
        <Link href="/login" className="font-medium text-[var(--accent-deep)] hover:underline">
          ← Back to sign in
        </Link>
      </p>
    </div>
  );
}
