import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "@/db";
import { users, skills, profiles } from "@/db/schema";
import { bootstrapAccount, createSession, hashPassword } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { DEFAULT_SKILLS } from "@/lib/constants";
import { firstError, signupSchema } from "@/schemas";


export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit(`signup:${clientIp(req)}`, 10, 60_000)) {
    return Response.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: firstError(parsed.error) }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) {
    return Response.json(
      { error: "An account with this email already exists. Try signing in instead." },
      { status: 409 },
    );
  }

  const verificationToken = randomBytes(24).toString("hex");
  const [user] = await db
    .insert(users)
    .values({
      email,
      passwordHash: hashPassword(parsed.data.password),
      verificationToken,
      emailVerified: process.env.REQUIRE_EMAIL_VERIFICATION === "true" ? false : true,
    })
    .returning({ id: users.id });

  if (!user) {
    return Response.json({ error: "Could not create the account." }, { status: 500 });
  }

  await bootstrapAccount(user.id);

  await db.insert(skills).values(
    DEFAULT_SKILLS.map((s) => ({
      userId: user.id,
      name: s.name,
      category: s.category,
      goal: s.goal,
      proficiency: "Beginner",
      targetProficiency: "Intermediate",
      isCore: true,
    })),
  );

  if (parsed.data.fullName) {
    await db
      .update(profiles)
      .set({ fullName: parsed.data.fullName, updatedAt: new Date() })
      .where(eq(profiles.userId, user.id));
  }

  await createSession(user.id, req.headers.get("user-agent"));

  // No email transport is implemented in this build, so when verification is
  // required the token is returned for the client to submit on /verify-email
  // instead of being silently dropped.
  return Response.json({
    ok: true,
    verificationToken:
      process.env.REQUIRE_EMAIL_VERIFICATION === "true" ? verificationToken : null,
  });
}
