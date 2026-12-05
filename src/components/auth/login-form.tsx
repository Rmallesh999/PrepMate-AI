"use client";

import { useState } from "react";
import type { InputHTMLAttributes } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { loginSchema } from "@/schemas";
import { api, ApiClientError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/inputs";
import { Spinner } from "@/components/ui/bits";
import { GoogleAuthSection } from "@/components/auth/google-auth-button";

type Values = z.infer<typeof loginSchema>;

export function LoginForm({
  googleEnabled,
  initialError,
}: {
  googleEnabled: boolean;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(initialError ?? null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: Values) => {
    setServerError(null);
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify(values) });
      router.push("/app");
      router.refresh();
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Could not sign in.");
    }
  };

  return (
    <div>
      <p className="stamp-no">01 / account</p>
      <h1 className="mt-3 text-[30px] leading-tight font-semibold tracking-tight">
        Welcome back. <span className="serif-em text-[var(--accent-deep)]">Sign in.</span>
      </h1>
      <p className="mt-2 text-sm text-muted">
        Sign in with your verified Google account or your email and password.
      </p>

      <GoogleAuthSection enabled={googleEnabled} />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError ? <FormError message={serverError} /> : null}

        <Field label="Email address" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@college.edu"
            {...register("email")}
          />
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            {...register("password")}
          />
        </Field>

        <div className="flex items-center justify-between pt-1">
          <Link
            href="/forgot-password"
            className="text-[13px] text-muted hover:text-[var(--accent-deep)]"
          >
            Forgot password?
          </Link>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? <Spinner size={14} /> : null}
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </div>
      </form>

      <p className="mt-7 border-t border-[var(--hair)] pt-5 text-[13px] text-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-[var(--accent-deep)] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className="field" />;
}
