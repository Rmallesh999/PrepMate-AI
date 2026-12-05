"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Download, LogOut, Save, ShieldCheck, Trash2 } from "lucide-react";
import { Page, PageTitle, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge, Spinner } from "@/components/ui/bits";
import { Field, FieldError, FormError, Input, Select, Textarea } from "@/components/ui/inputs";
import { useToast } from "@/components/toast";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAccount } from "@/hooks/queries";
import { api, ApiClientError } from "@/lib/client";
import { TARGET_ROLES } from "@/lib/constants";
import { cn } from "@/lib/format";
import { isProfileIncomplete, passwordSchema, profileSchema, zodFieldErrors } from "@/schemas";

type ProfileFormState = {
  fullName: string;
  college: string;
  degree: string;
  graduationYear: string;
  targetRole: string;
  secondaryRole: string;
  summary: string;
  dailyMinutes: string;
};

function toProfileFormState(p: {
  fullName: string | null;
  college: string | null;
  degree: string | null;
  graduationYear: number | null;
  targetRole: string;
  secondaryRole: string | null;
  summary: string | null;
  dailyMinutes: number;
}): ProfileFormState {
  return {
    fullName: p.fullName ?? "",
    college: p.college ?? "",
    degree: p.degree ?? "",
    graduationYear: p.graduationYear !== null && p.graduationYear !== undefined ? String(p.graduationYear) : "",
    targetRole: p.targetRole,
    secondaryRole: p.secondaryRole ?? "",
    summary: p.summary ?? "",
    dailyMinutes: String(p.dailyMinutes),
  };
}

export default function SettingsPage() {
  const toast = useToast();
  const account = useAccount();

  const [draft, setDraft] = useState<Partial<ProfileFormState>>({});
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileFieldErrors, setProfileFieldErrors] = useState<Record<string, string>>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [pwError, setPwError] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const savedProfile = useMemo<ProfileFormState | null>(() => {
    const p = account.data?.profile;
    return p ? toProfileFormState(p) : null;
  }, [account.data?.profile]);

  const profile: ProfileFormState = {
    ...(savedProfile ?? {
      fullName: "",
      college: "",
      degree: "",
      graduationYear: "",
      targetRole: "Frontend Developer",
      secondaryRole: "",
      summary: "",
      dailyMinutes: "90",
    }),
    ...draft,
  };

  function updateProfileField<K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setProfileFieldErrors((prev) => {
      if (!prev[key] && !(key === "targetRole" && prev.secondaryRole)) return prev;
      const next = { ...prev };
      delete next[key];
      if (key === "targetRole") delete next.secondaryRole;
      return next;
    });
    if (profileError) setProfileError(null);
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileFieldErrors({});

    const baseline = savedProfile;
    const changed: Record<string, unknown> = {};

    if (!baseline || profile.fullName.trim() !== baseline.fullName.trim()) {
      changed.fullName = profile.fullName;
    }
    if (!baseline || profile.college.trim() !== baseline.college.trim()) {
      changed.college = profile.college;
    }
    if (!baseline || profile.degree.trim() !== baseline.degree.trim()) {
      changed.degree = profile.degree;
    }
    if (!baseline || profile.graduationYear.trim() !== baseline.graduationYear.trim()) {
      changed.graduationYear = profile.graduationYear;
    }
    if (!baseline || profile.targetRole.trim() !== baseline.targetRole.trim()) {
      changed.targetRole = profile.targetRole;
    }
    if (!baseline || profile.secondaryRole.trim() !== baseline.secondaryRole.trim()) {
      changed.secondaryRole = profile.secondaryRole;
    }
    if (!baseline || profile.summary.trim() !== baseline.summary.trim()) {
      changed.summary = profile.summary;
    }
    if (!baseline || profile.dailyMinutes.trim() !== baseline.dailyMinutes.trim()) {
      changed.dailyMinutes = profile.dailyMinutes;
    }

    if (Object.keys(changed).length === 0) {
      toast.push("No profile changes to save.");
      return;
    }

    const parsed = profileSchema.safeParse(changed);
    if (!parsed.success) {
      const map = zodFieldErrors(parsed.error);
      setProfileFieldErrors(map);
      setProfileError(Object.values(map)[0] ?? "Check the highlighted fields.");
      return;
    }

    const effectiveTarget =
      parsed.data.targetRole !== undefined
        ? parsed.data.targetRole
        : (baseline?.targetRole ?? profile.targetRole).trim();
    const effectiveSecondary =
      parsed.data.secondaryRole !== undefined
        ? parsed.data.secondaryRole
        : (baseline?.secondaryRole ?? profile.secondaryRole).trim();

    if (effectiveSecondary && effectiveSecondary === effectiveTarget) {
      const msg = "Secondary target role must be different from primary target role.";
      setProfileFieldErrors({ secondaryRole: msg });
      setProfileError(msg);
      return;
    }

    setSavingProfile(true);
    try {
      await api("/api/account", { method: "PATCH", body: JSON.stringify(parsed.data) });
      await account.refetch();
      setDraft({});
      toast.push("Profile saved.");
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) setProfileFieldErrors(err.fieldErrors);
        setProfileError(err.message);
      } else {
        setProfileError("Could not save the profile.");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwError(null);
    const parsed = passwordSchema.safeParse(pw);
    if (!parsed.success) {
      setPwError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    setSavingPw(true);
    try {
      await api("/api/account/preferences", {
        method: "PATCH",
        body: JSON.stringify(parsed.data),
      });
      toast.push("Password updated. Please sign in again.");
      window.location.href = "/login";
    } catch (err) {
      setPwError(err instanceof ApiClientError ? err.message : "Could not update the password.");
      setSavingPw(false);
    }
  }

  async function exportData() {
    setExporting(true);
    try {
      const [acct, tasksRes, dsa, skills, resources, notifications] = await Promise.all([
        api<unknown>("/api/account"),
        api<unknown>("/api/tasks?view=all&limit=1000"),
        api<unknown>("/api/dsa?limit=1000"),
        api<unknown>("/api/skills"),
        api<unknown>("/api/resources"),
        api<unknown>("/api/notifications"),
      ]);
      const blob = new Blob(
        [JSON.stringify({ exportedAt: new Date().toISOString(), acct, tasks: tasksRes, dsa, skills, resources, notifications }, null, 2)],
        { type: "application/json" },
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `prepmate-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.push("Export downloaded.");
    } catch {
      toast.push("Could not build the export.", "error");
    } finally {
      setExporting(false);
    }
  }

  async function deleteAccount() {
    try {
      await api("/api/account", { method: "DELETE" });
      window.location.href = "/";
    } catch {
      toast.push("Could not delete the account.", "error");
    }
  }

  const prefs = account.data?.preferences;

  return (
    <Page>
      <PageTitle
        index="10 / settings"
        title={
          <>
            Profile & <span className="serif-em text-[var(--accent-deep)]">settings.</span>
          </>
        }
        subtitle="Your personal details, appearance, notification preferences, password and data controls."
        actions={
          <span className="flex items-center gap-2">
            <Badge tone={account.data?.user?.emailVerified ? "done" : "signal"}>
              {account.data?.user?.emailVerified ? "email verified" : "email unverified"}
            </Badge>
            <ThemeToggle />
          </span>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Profile" index="01" action={<span className="num text-[12px] text-muted">{account.data?.user?.email}</span>}>
          <form onSubmit={saveProfile} className="space-y-4" noValidate>
            {account.data?.profile && isProfileIncomplete(account.data.profile) ? (
              <div className="rounded-md border border-[var(--hair)] bg-[var(--wash)] px-3 py-2.5 text-[12.5px] leading-relaxed text-muted">
                Complete your missing profile details below to get more personalized learning
                recommendations.
              </div>
            ) : null}
            {profileError ? <FormError message={profileError} /> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="pf-name" error={profileFieldErrors.fullName}>
                <Input
                  id="pf-name"
                  value={profile.fullName}
                  onChange={(e) => updateProfileField("fullName", e.target.value)}
                  placeholder="Aditi Sharma"
                />
              </Field>
              <Field label="College" htmlFor="pf-college" error={profileFieldErrors.college}>
                <Input
                  id="pf-college"
                  value={profile.college}
                  onChange={(e) => updateProfileField("college", e.target.value)}
                  placeholder="Institute of Technology"
                />
              </Field>
              <Field label="Degree" htmlFor="pf-degree" error={profileFieldErrors.degree}>
                <Input
                  id="pf-degree"
                  value={profile.degree}
                  onChange={(e) => updateProfileField("degree", e.target.value)}
                  placeholder="B.Tech, Computer Science"
                />
              </Field>
              <Field
                label="Graduation year"
                htmlFor="pf-year"
                hint="2020–2040"
                error={profileFieldErrors.graduationYear}
              >
                <Input
                  id="pf-year"
                  type="number"
                  min={2020}
                  max={2040}
                  value={profile.graduationYear}
                  onChange={(e) => updateProfileField("graduationYear", e.target.value)}
                  placeholder="2027"
                />
              </Field>
              <Field
                label="Primary target role"
                htmlFor="pf-role"
                error={profileFieldErrors.targetRole}
              >
                <Select
                  id="pf-role"
                  value={profile.targetRole}
                  onChange={(e) => updateProfileField("targetRole", e.target.value)}
                >
                  {TARGET_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Secondary target role (optional)"
                htmlFor="pf-role2"
                error={profileFieldErrors.secondaryRole}
              >
                <Select
                  id="pf-role2"
                  value={profile.secondaryRole}
                  onChange={(e) => updateProfileField("secondaryRole", e.target.value)}
                >
                  <option value="">None (optional)</option>
                  {TARGET_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field
              label="Personal learning goal (optional)"
              htmlFor="pf-summary"
              error={profileFieldErrors.summary}
            >
              <Textarea
                id="pf-summary"
                rows={3}
                value={profile.summary}
                onChange={(e) => updateProfileField("summary", e.target.value)}
                placeholder="Land a frontend internship; sharpen DSA before March."
              />
            </Field>

            <Field
              label="Daily study availability"
              htmlFor="pf-min-num"
              hint="30–600 min / day"
              error={profileFieldErrors.dailyMinutes}
            >
              <div className="flex items-center gap-3">
                <input
                  id="pf-min"
                  type="range"
                  min={30}
                  max={600}
                  step={15}
                  value={
                    Number.isFinite(Number(profile.dailyMinutes))
                      ? Math.min(600, Math.max(30, Number(profile.dailyMinutes)))
                      : 90
                  }
                  onChange={(e) => updateProfileField("dailyMinutes", e.target.value)}
                  aria-label="Daily study availability slider"
                  className="w-full flex-1 accent-[var(--accent)]"
                />
                <Input
                  id="pf-min-num"
                  type="number"
                  min={30}
                  max={600}
                  value={profile.dailyMinutes}
                  onChange={(e) => updateProfileField("dailyMinutes", e.target.value)}
                  className="num w-24"
                />
              </div>
            </Field>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={savingProfile}>
                {savingProfile ? <Spinner size={14} /> : <Save size={14} />} Save profile
              </Button>
            </div>
          </form>
        </Panel>

        <div className="space-y-6">
          <Panel title="Appearance" index="02">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[13.5px] font-medium">Colour theme</p>
                <p className="text-[12.5px] text-muted">
                  Stored in this browser and applied on the next visit.
                </p>
              </div>
              <ThemeToggle />
            </div>
          </Panel>

          <Panel title="Notifications" index="03">
            {!prefs ? (
              <Spinner />
            ) : (
              <ul className="space-y-3">
                {(
                  [
                    ["notifyUpcoming", "Upcoming tasks"],
                    ["notifyOverdue", "Overdue tasks"],
                    ["notifyMilestones", "Study milestones"],
                    ["notifyReminders", "Practice reminders"],
                  ] as const
                ).map(([key, label]) => (
                  <li key={key} className="flex items-center justify-between gap-3 border-b border-[var(--hair)] pb-3 last:border-0 last:pb-0">
                    <span className="text-[13.5px]">{label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs[key]}
                      aria-label={label}
                      onClick={async () => {
                        try {
                          await api("/api/account/preferences", {
                            method: "PATCH",
                            body: JSON.stringify({ [key]: !prefs[key] }),
                          });
                          await account.refetch();
                          toast.push("Preference saved.");
                        } catch {
                          toast.push("Could not save the preference.", "error");
                        }
                      }}
                      className={cn(
                        "relative h-5 w-10 rounded-full border transition",
                        prefs[key]
                          ? "border-[var(--accent)] bg-[var(--accent)]"
                          : "border-[var(--hair)] bg-[color-mix(in_srgb,var(--muted)_18%,transparent)]",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all",
                          prefs[key] ? "left-5" : "left-0.5",
                        )}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              In-app notifications only — no email or browser push is configured.
            </p>
          </Panel>
        </div>

        <Panel title="Password" index="04">
          <form onSubmit={changePassword} className="space-y-4">
            {pwError ? <FormError message={pwError} /> : null}
            <Field label="Current password" htmlFor="pw-current">
              <Input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
              />
            </Field>
            <Field label="New password" htmlFor="pw-new" hint="At least 8 characters">
              <Input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
              />
              {pw.newPassword && pw.newPassword.length < 8 ? (
                <FieldError message="Too short — use at least 8 characters." />
              ) : null}
            </Field>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={savingPw}>
                {savingPw ? <Spinner size={14} /> : <ShieldCheck size={14} />} Update password
              </Button>
            </div>
            <p className="text-[11.5px] leading-relaxed text-muted">
              Passwords are hashed with scrypt on the server. Updating your password signs you
              out on every device.
            </p>
          </form>
        </Panel>

        <Panel title="Data & privacy" index="05">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hair)] pb-4">
              <div>
                <p className="text-[13.5px] font-medium">Export your data</p>
                <p className="text-[12.5px] text-muted">
                  Download profile, tasks, problems, skills, resources and notifications as JSON.
                </p>
              </div>
              <Button onClick={exportData} disabled={exporting}>
                {exporting ? <Spinner size={14} /> : <Download size={14} />} Export
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-medium text-[var(--signal)]">Delete account</p>
                <p className="max-w-sm text-[12.5px] text-muted">
                  Removes your user row and, by cascade, every record you created. This cannot be
                  undone.
                </p>
              </div>
              <Button variant="danger" onClick={() => setConfirmDelete((v) => !v)}>
                <Trash2 size={14} /> {confirmDelete ? "Cancel" : "Delete"}
              </Button>
            </div>

            {confirmDelete ? (
              <div className="rounded-md border border-[var(--hair)] bg-[color-mix(in_srgb,var(--signal)_7%,transparent)] p-4">
                <p className="text-[13px] font-medium">Confirm permanent deletion</p>
                <div className="mt-3 flex gap-2">
                  <Button variant="danger" onClick={deleteAccount}>
                    Yes, delete everything
                  </Button>
                  <Button onClick={() => setConfirmDelete(false)}>Keep my account</Button>
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-3 border-t border-[var(--hair)] pt-4">
              <div>
                <p className="text-[13.5px] font-medium">Session</p>
                <p className="text-[12.5px] text-muted">Sign out on this device.</p>
              </div>
              <Button
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  window.location.href = "/";
                }}
              >
                <LogOut size={14} /> Sign out
              </Button>
            </div>
          </div>
        </Panel>
      </div>

      <p className="mt-6 text-[12px] text-muted">
        Every setting here is stored against your user id and scoped by ownership checks on
        the server.
      </p>
    </Page>
  );
}
