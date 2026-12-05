import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  buildGoogleAuthorizationUrl,
  createOAuthState,
  createPkcePair,
  getGoogleOAuthConfig,
  GOOGLE_STATE_COOKIE,
  GOOGLE_VERIFIER_COOKIE,
  resolveAppOrigin,
  resolveGoogleRedirectUri,
} from "@/lib/google-oauth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = resolveAppOrigin(req);

  if (!rateLimit(`google-start:${clientIp(req)}`, 20, 60_000)) {
    return NextResponse.redirect(
      new URL("/login?error=Too+many+sign-in+attempts.+Wait+a+minute+and+retry.", origin),
    );
  }

  const config = getGoogleOAuthConfig();
  if (!config) {
    return NextResponse.redirect(
      new URL(
        "/login?error=Google+sign-in+is+not+configured+on+this+deployment.",
        origin,
      ),
    );
  }

  const state = createOAuthState();
  const { verifier, challenge } = createPkcePair();
  const redirectUri = resolveGoogleRedirectUri(req);

  const cookieStore = await cookies();
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/google",
    maxAge: 600,
  };

  cookieStore.set(GOOGLE_STATE_COOKIE, state, cookieOpts);
  cookieStore.set(GOOGLE_VERIFIER_COOKIE, verifier, cookieOpts);

  const authUrl = buildGoogleAuthorizationUrl({
    clientId: config.clientId,
    redirectUri,
    state,
    codeChallenge: challenge,
  });

  return NextResponse.redirect(authUrl);
}
