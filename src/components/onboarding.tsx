"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea, FormError } from "@/components/ui/inputs";
import { Spinner } from "@/components/ui/bits";
import { useSkillMutations, useSkills, type Profile } from "@/hooks/queries";
import { api, ApiClientError } from "@/lib/client";
import { TARGET_ROLES, PROFICIENCY_LEVELS } from "@/lib/constants";
import { cn } from "@/lib/format";
import { useToast } from "@/components/toast";
import {
  onboardingProfileSchema,
  onboardingSchema,
  zodFieldErrors,
} from "@/schemas";

const STEPS = ["Profile", "Skills", "Rhythm"];
const STEP0_FIELDS = [
  "fullName",
  "college",
  "degree",
  "graduationYear",
  "targetRole",
  "secondaryRole",
  "summary",
] as const;

export function OnboardingForm({ email, profile }: { email: string; profile: Profile }) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: profile.fullName ?? "",
    college: profile.college ?? "",
    degree: profile.degree ?? "",
    graduationYear: String(profile.graduationYear ?? new Date().getFullYear() + 1),
    targetRole: profile.targetRole,
    secondaryRole: profile.secondaryRole ?? "",
    summary: profile.summary ?? "",
    dailyMinutes: String(profile.dailyMinutes ?? 90),
  });

  const skills = useSkills();
  const skillMutations = useSkillMutations();

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key] && !(key === "targetRole" && prev.secondaryRole)) return prev;
      const next = { ...prev };
      delete next[key];
      if (key === "targetRole") delete next.secondaryRole;
      return next;
    });
    if (error) setError(null);
  };

  function applyFieldErrors(errorsMap: Record<string, string>, fallbackMessage?: string) {
    setFieldErrors(errorsMap);
    const first = Object.values(errorsMap)[0] ?? fallbackMessage ?? "Please check the highlighted fields.";
    setError(first);
    if (STEP0_FIELDS.some((k) => k in errorsMap)) {
      setStep(0);
    }
  }

  async function persistProfile(nextStep?: number) {
    const parsed = onboardingProfileSchema.safeParse(form);
    if (!parsed.success) {
      applyFieldErrors(zodFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await api("/api/account", {
        method: "PATCH",
        body: JSON.stringify({ ...parsed.data, onboardingStep: 0 }),
      });
      if (nextStep !== undefined) setStep(nextStep);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) applyFieldErrors(err.fieldErrors, err.message);
        else setError(err.message);
      } else {
        setError("Could not save your profile.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function skipOptionalFields() {
    if (step >= 2) {
      await finish();
      return;
    }
    await persistProfile(2);
  }

  async function finish() {
    const parsed = onboardingSchema.safeParse(form);
    if (!parsed.success) {
      applyFieldErrors(zodFieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      await api("/api/account", {
        method: "PATCH",
        body: JSON.stringify({ ...parsed.data, onboarded: true }),
      });
      router.push("/app");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) applyFieldErrors(err.fieldErrors, err.message);
        else setError(err.message);
      } else {
        setError("Could not finish setup.");
      }
      setSaving(false);
    }
  }

  async function setSkillLevel(id: string, proficiency: string) {
    try {
      await skillMutations.update.mutateAsync({ id, proficiency });
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not update the skill.", "error");
    }
  }

  const parsedDaily = Number(form.dailyMinutes);
  const validDailyPreview =
    Number.isFinite(parsedDaily) && parsedDaily >= 30 && parsedDaily <= 600
      ? Math.round(parsedDaily)
      : 0;
  const sliderDailyValue = Number.isFinite(parsedDaily)
    ? Math.min(600, Math.max(30, parsedDaily))
    : 90;

  return (
    <div className="min-h-screen bg-bg text-fg">
      <div className="mx-auto max-w-3xl px-5 py-10 sm:py-16">
        <div className="flex items-center justify-between border-b border-[var(--hair)] pb-5">
          <div>
            <p className="stamp-no">onboarding / {String(step + 1).padStart(2, "0")}</p>
            <h1 className="mt-2 text-[26px] font-semibold tracking-tight">
              Set up your <span className="serif-em text-[var(--accent-deep)]">workspace.</span>
            </h1>
          </div>
          <span className="num text-[13px] text-muted">{email}</span>
        </div>

        {/* stepper */}
        <ol className="mt-6 grid grid-cols-3 gap-px overflow-hidden border border-[var(--hair)] bg-[var(--hair)]">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={cn(
                "flex items-center gap-2 bg-[var(--card)] px-3 py-2.5 text-[13px]",
                i === step ? "text-[var(--accent-deep)] font-medium" : "text-muted",
              )}
            >
              <span className="stamp-no">{String(i + 1).padStart(2, "0")}</span>
              {s}
              {i < step ? <Check size={13} className="ml-auto text-[var(--done)]" /> : null}
            </li>
          ))}
        </ol>

        <div className="mt-6 border border-[var(--hair)] bg-[var(--card)] p-5 sm:p-6">
          {error ? (
            <div className="mb-4">
              <FormError message={error} />
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {step === 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="fullName" error={fieldErrors.fullName}>
                    <Input
                      id="fullName"
                      required
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      value={form.fullName}
                      onChange={(e) => set("fullName", e.target.value)}
                      placeholder="Aditi Sharma"
                    />
                  </Field>
                  <Field label="College / university" htmlFor="college" error={fieldErrors.college}>
                    <Input
                      id="college"
                      required
                      aria-invalid={Boolean(fieldErrors.college)}
                      value={form.college}
                      onChange={(e) => set("college", e.target.value)}
                      placeholder="Institute of Technology"
                    />
                  </Field>
                  <Field label="Degree" htmlFor="degree" error={fieldErrors.degree}>
                    <Input
                      id="degree"
                      required
                      aria-invalid={Boolean(fieldErrors.degree)}
                      value={form.degree}
                      onChange={(e) => set("degree", e.target.value)}
                      placeholder="B.Tech, Computer Science"
                    />
                  </Field>
                  <Field
                    label="Graduation year"
                    htmlFor="gradYear"
                    hint="2020–2040"
                    error={fieldErrors.graduationYear}
                  >
                    <Input
                      id="gradYear"
                      type="number"
                      required
                      min={2020}
                      max={2040}
                      aria-invalid={Boolean(fieldErrors.graduationYear)}
                      value={form.graduationYear}
                      onChange={(e) => set("graduationYear", e.target.value)}
                    />
                  </Field>
                  <Field
                    label="Primary target role"
                    htmlFor="targetRole"
                    error={fieldErrors.targetRole}
                  >
                    <Select
                      id="targetRole"
                      required
                      aria-invalid={Boolean(fieldErrors.targetRole)}
                      value={form.targetRole}
                      onChange={(e) => set("targetRole", e.target.value)}
                    >
                      <option value="">Select a primary role</option>
                      {TARGET_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field
                    label="Secondary target role (optional)"
                    htmlFor="secondaryRole"
                    error={fieldErrors.secondaryRole}
                  >
                    <Select
                      id="secondaryRole"
                      aria-invalid={Boolean(fieldErrors.secondaryRole)}
                      value={form.secondaryRole}
                      onChange={(e) => set("secondaryRole", e.target.value)}
                    >
                      <option value="">None (optional)</option>
                      {TARGET_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <div className="sm:col-span-2">
                    <Field
                      label="Personal learning goal (optional)"
                      htmlFor="summary"
                      error={fieldErrors.summary}
                    >
                      <Textarea
                        id="summary"
                        rows={3}
                        aria-invalid={Boolean(fieldErrors.summary)}
                        value={form.summary}
                        onChange={(e) => set("summary", e.target.value)}
                        placeholder="Summer internship interviews in March; strongest in React, weakest in DSA."
                      />
                    </Field>
                  </div>
                </div>
              ) : null}

              {step === 1 ? (
                <div>
                  <p className="mb-4 text-[13.5px] leading-relaxed text-muted">
                    Nine skills were preloaded from your learning profile at{" "}
                    <span className="text-fg">Beginner</span> — the honest default when
                    proficiency is unknown. Adjust anything that does not fit.
                  </p>

                  {skills.isLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="h-10 animate-pulse rounded bg-[var(--wash)]" />
                      ))}
                    </div>
                  ) : (
                    <ul className="divide-y divide-[var(--hair)] border-y border-[var(--hair)]">
                      {(skills.data?.skills ?? []).map((s) => (
                        <li
                          key={s.id}
                          className="flex flex-wrap items-center gap-3 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-medium">{s.name}</p>
                            <p className="truncate text-[11.5px] text-muted">{s.category}</p>
                          </div>
                          <select
                            className="field w-40"
                            value={s.proficiency}
                            onChange={(e) => setSkillLevel(s.id, e.target.value)}
                            aria-label={`Proficiency for ${s.name}`}
                          >
                            {PROFICIENCY_LEVELS.map((l) => (
                              <option key={l}>{l}</option>
                            ))}
                          </select>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-[12.5px] text-muted">
                    You can add, rename and remove skills later from the Skills module.
                  </p>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="space-y-5">
                  <Field
                    label="Daily study availability"
                    htmlFor="dailyMinutes"
                    hint="30–600 minutes / day"
                    error={fieldErrors.dailyMinutes}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <input
                        id="daily"
                        type="range"
                        min={30}
                        max={600}
                        step={15}
                        value={sliderDailyValue}
                        onChange={(e) => set("dailyMinutes", e.target.value)}
                        aria-label="Daily study availability slider"
                        className="w-full flex-1 accent-[var(--accent)]"
                      />
                      <div className="flex items-center gap-2">
                        <Input
                          id="dailyMinutes"
                          type="number"
                          required
                          min={30}
                          max={600}
                          aria-invalid={Boolean(fieldErrors.dailyMinutes)}
                          value={form.dailyMinutes}
                          onChange={(e) => set("dailyMinutes", e.target.value)}
                          className="num w-24"
                        />
                        <span className="text-xs text-muted">min / day</span>
                      </div>
                    </div>
                  </Field>

                  <div className="rounded-md border border-[var(--hair)] bg-[var(--wash)] px-4 py-3.5 text-[13px] leading-relaxed">
                    At <span className="num font-medium">{validDailyPreview}</span> minutes a day
                    you bank about{" "}
                    <span className="num font-medium">
                      {Math.round((validDailyPreview * 7) / 60)}h
                    </span>{" "}
                    a week. The planner uses this to suggest task sizes, not to promise outcomes.
                  </div>

                  <ul className="space-y-2 text-[13px] text-muted">
                    <li className="flex gap-2">
                      <Check size={14} className="mt-0.5 text-[var(--done)]" />
                      Dashboard, planner, tracker and analytics start empty and fill with your
                      records.
                    </li>
                    <li className="flex gap-2">
                      <Check size={14} className="mt-0.5 text-[var(--done)]" />
                      The AI assistant stays idle until a provider key is added server-side.
                    </li>
                    <li className="flex gap-2">
                      <Check size={14} className="mt-0.5 text-[var(--done)]" />
                      You can change everything later from Settings.
                    </li>
                  </ul>
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>

          <div className="mt-7 flex items-center justify-between border-t border-[var(--hair)] pt-5">
            <Button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0 || saving}
            >
              <ArrowLeft size={14} /> Back
            </Button>

            {step < STEPS.length - 1 ? (
              <Button
                type="button"
                variant="primary"
                disabled={saving}
                onClick={() => persistProfile(step + 1)}
              >
                {saving ? <Spinner size={14} /> : null}
                Continue <ArrowRight size={14} />
              </Button>
            ) : (
              <Button type="button" variant="primary" disabled={saving} onClick={finish}>
                {saving ? <Spinner size={14} /> : null}
                Open my dashboard <ArrowRight size={14} />
              </Button>
            )}
          </div>

          <div className="mt-4 text-right">
            <button
              type="button"
              disabled={saving}
              className="text-[12.5px] text-muted underline-offset-2 hover:text-fg hover:underline disabled:opacity-50"
              onClick={skipOptionalFields}
            >
              Skip optional fields
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
