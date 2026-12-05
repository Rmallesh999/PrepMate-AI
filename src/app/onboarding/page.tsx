import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { OnboardingForm } from "@/components/onboarding";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.onboarded) redirect("/app");

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .limit(1);

  return (
    <OnboardingForm
      email={user.email}
      profile={
        profile ?? {
          userId: user.id,
          fullName: user.fullName,
          college: null,
          degree: null,
          graduationYear: null,
          targetRole: "Frontend Developer",
          secondaryRole: "AI/ML Developer",
          summary: null,
          dailyMinutes: 90,
          onboarded: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      }
    />
  );
}
