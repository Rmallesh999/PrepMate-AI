import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, skills, userPreferences, users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { DEFAULT_SKILLS } from "@/lib/constants";
import {
  exchangeAndVerifyGoogleCode,
  getGoogleOAuthConfig,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  GoogleAuthError,
  resolveAppOrigin,
  resolveGoogleRedirectUri,
  safeEqualStrings,
} from "@/lib/google-oauth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function redirectWithError(origin: string, message: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", message);
  return NextResponse.redirect(url);
}

export async function GET(req: Request) {
  const origin = resolveAppOrigin(req);

  if (!rateLimit(`google-cb:${clientIp(req)}`, 20, 60_000)) {
    return redirectWithError(origin, "Too many sign-in attempts. Wait a minute and retry.");
  }

  const config = getGoogleOAuthConfig();
  if (!config) {
    return redirectWithError(origin, "Google sign-in is not configured on this deployment.");
  }

  const reqUrl = new URL(req.url);
  const oauthError = reqUrl.searchParams.get("error");
  const code = reqUrl.searchParams.get("code");
  const state = reqUrl.searchParams.get("state");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
  const codeVerifier = cookieStore.get(GOOGLE_VERIFIER_COOKIE)?.value;

  // Always clear short-lived OAuth cookies immediately.
  cookieStore.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/auth/google" });
  cookieStore.delete({ name: GOOGLE_VERIFIER_COOKIE, path: "/api/auth/google" });

  if (oauthError) {
    return redirectWithError(
      origin,
      oauthError === "access_denied"
        ? "Google sign-in was cancelled."
        : "Google authentication could not be completed.",
    );
  }

  if (!code || !state || !expectedState || !codeVerifier || !safeEqualStrings(state, expectedState)) {
    return redirectWithError(origin, "Invalid or expired Google sign-in session. Please try again.");
  }

  try {
    const redirectUri = resolveGoogleRedirectUri(req);
    const googleUser = await exchangeAndVerifyGoogleCode({
      code,
      codeVerifier,
      redirectUri,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
    });

    const result = await db.transaction(async (tx) => {
      const bySub = await tx
        .select({
          id: users.id,
          email: users.email,
          googleSub: users.googleSub,
        })
        .from(users)
        .where(eq(users.googleSub, googleUser.sub))
        .limit(1);

      let userId = bySub[0]?.id;

      if (!userId) {
        const byEmail = await tx
          .select({
            id: users.id,
            googleSub: users.googleSub,
          })
          .from(users)
          .where(eq(users.email, googleUser.email))
          .limit(1);

        if (byEmail[0]) {
          if (byEmail[0].googleSub && byEmail[0].googleSub !== googleUser.sub) {
            throw new GoogleAuthError(
              "This email is already associated with a different Google account.",
            );
          }
          userId = byEmail[0].id;
        }
      }

      if (userId) {
        await tx
          .update(users)
          .set({
            googleSub: googleUser.sub,
            emailVerified: true,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));

        await tx.insert(userPreferences).values({ userId }).onConflictDoNothing();
        await tx.insert(profiles).values({ userId }).onConflictDoNothing();

        const [existingProfile] = await tx
          .select({
            fullName: profiles.fullName,
            onboarded: profiles.onboarded,
          })
          .from(profiles)
          .where(eq(profiles.userId, userId))
          .limit(1);

        if (googleUser.name && !existingProfile?.fullName) {
          await tx
            .update(profiles)
            .set({ fullName: googleUser.name.slice(0, 120), updatedAt: new Date() })
            .where(eq(profiles.userId, userId));
        }

        return {
          userId,
          onboarded: existingProfile?.onboarded ?? false,
        };
      }

      const [created] = await tx
        .insert(users)
        .values({
          email: googleUser.email,
          // Unusable OAuth sentinel: password sign-in stays disabled unless the user sets one via reset-password.
          passwordHash: `oauth$google$${randomBytes(32).toString("hex")}`,
          googleSub: googleUser.sub,
          emailVerified: true,
        })
        .returning({ id: users.id });

      if (!created) {
        throw new GoogleAuthError("Could not create your PrepMate AI account.");
      }

      await tx.insert(userPreferences).values({ userId: created.id }).onConflictDoNothing();
      await tx
        .insert(profiles)
        .values({
          userId: created.id,
          fullName: googleUser.name ? googleUser.name.slice(0, 120) : null,
        })
        .onConflictDoNothing();

      await tx.insert(skills).values(
        DEFAULT_SKILLS.map((s) => ({
          userId: created.id,
          name: s.name,
          category: s.category,
          goal: s.goal,
          proficiency: "Beginner",
          targetProficiency: "Intermediate",
          isCore: true,
        })),
      );

      return {
        userId: created.id,
        onboarded: false,
      };
    });

    await createSession(result.userId, req.headers.get("user-agent"));

    return NextResponse.redirect(
      new URL(result.onboarded ? "/app" : "/onboarding", origin),
    );
  } catch (err) {
    if (err instanceof GoogleAuthError) {
      return redirectWithError(origin, err.message);
    }
    console.error("Google OAuth callback failed:", err);
    return redirectWithError(origin, "Could not sign in with Google. Please try again.");
  }
}
