import { LoginForm } from "@/components/auth/login-form";
import { isGoogleOAuthConfigured } from "@/lib/google-oauth";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawError = params.error;
  const initialError = typeof rawError === "string" && rawError.trim() ? rawError.trim() : null;

  return <LoginForm googleEnabled={isGoogleOAuthConfigured()} initialError={initialError} />;
}
