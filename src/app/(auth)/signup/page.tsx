import { SignupForm } from "@/components/auth/signup-form";
import { isGoogleOAuthConfigured } from "@/lib/google-oauth";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return <SignupForm googleEnabled={isGoogleOAuthConfigured()} />;
}
