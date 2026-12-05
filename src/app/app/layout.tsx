import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.onboarded) redirect("/onboarding");

  return (
    <AppShell
      user={{
        fullName: user.fullName,
        email: user.email,
        targetRole: user.targetRole,
        guidedTourStatus: user.guidedTourStatus,
      }}
    >
      {children}
    </AppShell>
  );
}
