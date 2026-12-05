import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const GOOGLE_STATE_COOKIE = "pm_google_state";
export const GOOGLE_VERIFIER_COOKIE = "pm_google_verifier";

export type GoogleOAuthConfig = {
  clientId: string;
  clientSecret: string;
};

export type VerifiedGoogleUser = {
  sub: string;
  email: string;
  emailVerified: true;
  name: string | null;
};

export class GoogleAuthError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export function getGoogleOAuthConfig(): GoogleOAuthConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function isGoogleOAuthConfigured(): boolean {
  return getGoogleOAuthConfig() !== null;
}

/**
 * Resolves the public origin for both local development and reverse-proxied
 * production deployments (e.g. Vercel, Nginx, Cloudflare).
 */
export function resolveAppOrigin(req: Request): string {
  const configuredAppUrl = process.env.APP_URL?.trim();
  if (configuredAppUrl) {
    try {
      return new URL(configuredAppUrl).origin;
    } catch {
      // Fall back to request headers if APP_URL is malformed.
    }
  }

  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost) {
    const isLocalHost =
      forwardedHost.startsWith("localhost") || forwardedHost.startsWith("127.0.0.1");
    const forwardedProto =
      req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
      (isLocalHost ? "http" : "https");
    return `${forwardedProto}://${forwardedHost}`;
  }

  return new URL(req.url).origin;
}

export function resolveGoogleRedirectUri(req: Request): string {
  const explicit = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (explicit) return explicit;
  return `${resolveAppOrigin(req)}/api/auth/google/callback`;
}

export function createOAuthState(): string {
  return randomBytes(32).toString("base64url");
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function buildGoogleAuthorizationUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

type GoogleTokenResponse = {
  access_token?: string;
  id_token?: string;
  error?: string;
};

type GoogleTokenInfo = {
  aud?: string;
  iss?: string;
  exp?: string;
  sub?: string;
  email?: string;
  email_verified?: boolean | string;
};

type GoogleUserInfo = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
};

/**
 * Exchanges the authorization code with Google on the backend, validates the
 * ID token signature/audience via Google's tokeninfo endpoint, fetches userinfo
 * using the access token, and requires Google's `email_verified` claim to be true.
 */
export async function exchangeAndVerifyGoogleCode(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
}): Promise<VerifiedGoogleUser> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.code,
      client_id: params.clientId,
      client_secret: params.clientSecret,
      redirect_uri: params.redirectUri,
      grant_type: "authorization_code",
      code_verifier: params.codeVerifier,
    }),
    cache: "no-store",
  });

  const tokenData = (await tokenRes.json().catch(() => null)) as GoogleTokenResponse | null;
  if (!tokenRes.ok || !tokenData?.access_token || !tokenData?.id_token) {
    throw new GoogleAuthError("Could not complete Google authentication. Please try again.");
  }

  // Verify the ID token cryptographically through Google's tokeninfo endpoint.
  const tokenInfoUrl = new URL("https://oauth2.googleapis.com/tokeninfo");
  tokenInfoUrl.searchParams.set("id_token", tokenData.id_token);

  const [tokenInfoRes, userInfoRes] = await Promise.all([
    fetch(tokenInfoUrl.toString(), { cache: "no-store" }),
    fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      cache: "no-store",
    }),
  ]);

  if (!tokenInfoRes.ok || !userInfoRes.ok) {
    throw new GoogleAuthError("Could not verify your Google account identity.");
  }

  const tokenInfo = (await tokenInfoRes.json().catch(() => null)) as GoogleTokenInfo | null;
  const userInfo = (await userInfoRes.json().catch(() => null)) as GoogleUserInfo | null;

  if (!tokenInfo || !userInfo) {
    throw new GoogleAuthError("Google returned an invalid identity response.");
  }

  const validIssuer =
    tokenInfo.iss === "https://accounts.google.com" || tokenInfo.iss === "accounts.google.com";
  const expiresMs = Number(tokenInfo.exp) * 1000;
  if (
    tokenInfo.aud !== params.clientId ||
    !validIssuer ||
    !Number.isFinite(expiresMs) ||
    expiresMs <= Date.now()
  ) {
    throw new GoogleAuthError("Google authentication token verification failed.");
  }

  const sub = typeof userInfo.sub === "string" ? userInfo.sub.trim() : "";
  const email = typeof userInfo.email === "string" ? userInfo.email.trim().toLowerCase() : "";

  if (!sub || !email || tokenInfo.sub !== sub) {
    throw new GoogleAuthError("Google account profile information is incomplete.");
  }

  // Strictly require Google's verified email claim; reject unverified accounts.
  const tokenEmailVerified =
    tokenInfo.email_verified === true || tokenInfo.email_verified === "true";
  if (userInfo.email_verified !== true || !tokenEmailVerified) {
    throw new GoogleAuthError(
      "Your Google account email is not verified. Verify it with Google and try again.",
    );
  }

  return {
    sub,
    email,
    emailVerified: true,
    name: typeof userInfo.name === "string" && userInfo.name.trim() ? userInfo.name.trim() : null,
  };
}
