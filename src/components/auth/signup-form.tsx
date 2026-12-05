"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signupSchema } from "@/schemas";
import { api, ApiClientError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/inputs";
import { Spinner } from "@/components/ui/bits";
import { GoogleAuthSection } from "@/components/auth/google-auth-button";

type Values = z.infer<typeof signupSchema>;

export function SignupForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(signupSchema) });

  const onSubmit = async (values: Values) => {
    setServerError(null);
    try {
      const res = await api<{ verificationToken: string | null }>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify(values),
      });
      if (res.verificationToken) {
        setNotice("Account created. Confirm your email address to continue.");
        router.push(`/verify-email?token=${res.verificationToken}`);
        return;
      }
      router.push("/onboarding");
      router.refresh();
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Could not create the account.");
    }
  };

  return (
    <div>
      <p className="stamp-no">01 / account</p>
      <h1 className="mt-3 text-[30px] leading-tight font-semibold tracking-tight">
        Start your <span className="serif-em text-[var(--accent-deep)]">prep workspace.</span>
      </h1>
      <p className="mt-2 text-sm text-muted">
        Nine core skills are preloaded from your learning profile. You can edit all of them.
      </p>

      <GoogleAuthSection enabled={googleEnabled} />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError ? <FormError message={serverError} /> : null}
        {notice ? (
          <div className="rounded-md border border-[var(--hair)] bg-[var(--wash)] px-3 py-2.5 text-[13px] leading-relaxed">
            {notice}
          </div>
        ) : null}

        <Field label="Full name (optional)" htmlFor="fullName" error={errors.fullName?.message}>
          <input id="fullName" className="field" placeholder="Aditi Sharma" {...register("fullName")} />
        </Field>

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

        <Field
          label="Password"
          htmlFor="password"
          hint="At least 8 characters"
          error={errors.password?.message}
        >
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="field"
            placeholder="••••••••"
            {...register("password")}
          />
        </Field>

        <Button type="submit" variant="primary" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Spinner size={14} /> : null}
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 border-t border-[var(--hair)] pt-5 text-[13px] text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-[var(--accent-deep)] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
