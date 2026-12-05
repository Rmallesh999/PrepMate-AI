import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, userPreferences, users, sessions } from "@/db/schema";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/route";
import {
  firstError,
  onboardingProfileSchema,
  onboardingSchema,
  profileSchema,
  zodFieldErrors,
} from "@/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return ok({ user: null });

    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
    const [prefs] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, user.id))
      .limit(1);

    return ok({
      user: {
        id: user.id,
        email: user.email,
        emailVerified: user.emailVerified,
        fullName: user.fullName,
        onboarded: user.onboarded,
      },
      profile: profile ?? null,
      preferences:
        prefs ?? {
          userId: user.id,
          theme: "system",
          notifyUpcoming: true,
          notifyOverdue: true,
          notifyMilestones: true,
          notifyReminders: true,
          profileReminderDismissed: false,
          guidedTourStatus: "pending",
        },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return ok({ error: "Invalid request body." }, { status: 400 });
    }

    const raw = body as Record<string, unknown>;
    const completingOnboarding = !user.onboarded && raw.onboarded === true;
    const isOnboardingStep = !user.onboarded;

    if (completingOnboarding) {
      const parsed = onboardingSchema.safeParse(body);
      if (!parsed.success) {
        return ok(
          { error: firstError(parsed.error), fieldErrors: zodFieldErrors(parsed.error) },
          { status: 400 },
        );
      }

      const d = parsed.data;
      const profile = await db.transaction(async (tx) => {
        const now = new Date();
        // Save validated profile data first; mark onboarded only after saving succeeds.
        const [saved] = await tx
          .insert(profiles)
          .values({
            userId: user.id,
            fullName: d.fullName,
            college: d.college,
            degree: d.degree,
            graduationYear: d.graduationYear,
            targetRole: d.targetRole,
            secondaryRole: d.secondaryRole || null,
            summary: d.summary || null,
            dailyMinutes: d.dailyMinutes,
            onboarded: false,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: profiles.userId,
            set: {
              fullName: d.fullName,
              college: d.college,
              degree: d.degree,
              graduationYear: d.graduationYear,
              targetRole: d.targetRole,
              secondaryRole: d.secondaryRole || null,
              summary: d.summary || null,
              dailyMinutes: d.dailyMinutes,
              updatedAt: now,
            },
          })
          .returning();

        if (!saved) {
          throw new Error("Could not save profile data.");
        }

        const [completed] = await tx
          .update(profiles)
          .set({ onboarded: true, updatedAt: new Date() })
          .where(eq(profiles.userId, user.id))
          .returning();

        return completed;
      });

      return ok({ profile });
    }

    if (isOnboardingStep) {
      const hasDaily = "dailyMinutes" in raw && raw.dailyMinutes !== undefined;
      const parsed = hasDaily
        ? onboardingSchema.safeParse(body)
        : onboardingProfileSchema.safeParse(body);
      if (!parsed.success) {
        return ok(
          { error: firstError(parsed.error), fieldErrors: zodFieldErrors(parsed.error) },
          { status: 400 },
        );
      }

      const d = parsed.data;
      const [profile] = await db
        .insert(profiles)
        .values({
          userId: user.id,
          fullName: d.fullName,
          college: d.college,
          degree: d.degree,
          graduationYear: d.graduationYear,
          targetRole: d.targetRole,
          secondaryRole: d.secondaryRole || null,
          summary: d.summary || null,
          ...("dailyMinutes" in d && typeof d.dailyMinutes === "number"
            ? { dailyMinutes: d.dailyMinutes }
            : {}),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: profiles.userId,
          set: {
            fullName: d.fullName,
            college: d.college,
            degree: d.degree,
            graduationYear: d.graduationYear,
            targetRole: d.targetRole,
            secondaryRole: d.secondaryRole || null,
            summary: d.summary || null,
            ...("dailyMinutes" in d && typeof d.dailyMinutes === "number"
              ? { dailyMinutes: d.dailyMinutes }
              : {}),
            updatedAt: new Date(),
          },
        })
        .returning();

      return ok({ profile });
    }

    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return ok(
        { error: firstError(parsed.error), fieldErrors: zodFieldErrors(parsed.error) },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const [existingProfile] = await db
      .select({
        targetRole: profiles.targetRole,
        secondaryRole: profiles.secondaryRole,
      })
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1);

    const effectiveTarget =
      d.targetRole !== undefined ? d.targetRole : (existingProfile?.targetRole ?? "");
    const effectiveSecondary =
      d.secondaryRole !== undefined ? d.secondaryRole : (existingProfile?.secondaryRole ?? "");

    if (effectiveSecondary && effectiveSecondary === effectiveTarget) {
      return ok(
        {
          error: "Secondary target role must be different from primary target role.",
          fieldErrors: {
            secondaryRole: "Secondary target role must be different from primary target role.",
          },
        },
        { status: 400 },
      );
    }

    const patch: Partial<typeof profiles.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (d.fullName !== undefined) patch.fullName = d.fullName || null;
    if (d.college !== undefined) patch.college = d.college || null;
    if (d.degree !== undefined) patch.degree = d.degree || null;
    if (d.graduationYear !== undefined) patch.graduationYear = d.graduationYear;
    if (d.targetRole !== undefined) patch.targetRole = d.targetRole;
    if (d.secondaryRole !== undefined) patch.secondaryRole = d.secondaryRole || null;
    if (d.summary !== undefined) patch.summary = d.summary || null;
    if (d.dailyMinutes !== undefined) patch.dailyMinutes = d.dailyMinutes;
    if (d.onboarded !== undefined) patch.onboarded = d.onboarded;

    await db.update(profiles).set(patch).where(eq(profiles.userId, user.id));

    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
    return ok({ profile });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();
    // Cascade removes every owned row (skills, tasks, messages, sessions …).
    await db.delete(users).where(eq(users.id, user.id));
    await db.delete(sessions).where(eq(sessions.userId, user.id)).catch(() => undefined);
    const { destroySession } = await import("@/lib/auth");
    await destroySession();
    return ok({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
