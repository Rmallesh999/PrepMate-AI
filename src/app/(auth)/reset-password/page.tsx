"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { resetSchema } from "@/schemas";
import { api, ApiClientError } from "@/lib/client";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/inputs";
import { Spinner } from "@/components/ui/bits";

type Values = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") ?? "");
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(resetSchema),
    defaultValues: { token: "" },
  });

  const onSubmit = async (values: Values) => {
    setServerError(null);
    try {
      await api("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ ...values, token }),
      });
      router.push("/login");
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : "Could not reset the password.");
    }
  };

  return (
    <div>
      <p className="stamp-no">02 / recovery</p>
      <h1 className="mt-3 text-[30px] leading-tight font-semibold tracking-tight">
        Choose a new <span className="serif-em text-[var(--accent-deep)]">password.</span>
      </h1>

      {!token ? (
        <div className="mt-6 rounded-md border border-[var(--hair)] px-3 py-3 text-[13px] leading-relaxed text-muted">
          This page needs a reset token. Request a new link from{" "}
          <Link href="/forgot-password" className="text-[var(--accent-deep)] underline">
            forgot password
          </Link>
          .
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
        {serverError ? <FormError message={serverError} /> : null}

        <Field label="New password" htmlFor="password" hint="At least 8 characters" error={errors.password?.message}>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="field"
            placeholder="••••••••"
            {...register("password")}
          />
        </Field>

        <Button
          type="submit"
          variant="primary"
          className="w-full"
          size="lg"
          disabled={isSubmitting || !token}
        >
          {isSubmitting ? <Spinner size={14} /> : null}
          {isSubmitting ? "Updating…" : "Update password"}
        </Button>
      </form>

      <p className="mt-6 border-t border-[var(--hair)] pt-5 text-[13px] text-muted">
        <Link href="/login" className="font-medium text-[var(--accent-deep)] hover:underline">
          ← Back to sign in
        </Link>
      </p>
    </div>
  );
}
