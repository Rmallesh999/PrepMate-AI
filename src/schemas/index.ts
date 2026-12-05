import { z } from "zod";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date (YYYY-MM-DD)")
  .optional();

const timeLike = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time (HH:MM)")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const signupSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200, "Password is too long"),
  fullName: z.string().min(2, "Enter your full name").max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const forgotSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export const resetSchema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const verifySchema = z.object({
  token: z.string().min(10, "Invalid verification token"),
});

const requiredText = (emptyMsg: string, shortMsg: string, max: number, longMsg: string) =>
  z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length > 0, emptyMsg)
    .refine((v) => v.length >= 2, shortMsg)
    .refine((v) => v.length <= max, longMsg);

const graduationYearField = z.preprocess(
  (val) => {
    if (val === null || val === undefined) return Number.NaN;
    if (typeof val === "string") {
      const trimmed = val.trim();
      return trimmed === "" ? Number.NaN : Number(trimmed);
    }
    return val;
  },
  z
    .number({ error: "Enter a valid graduation year." })
    .refine((n) => Number.isFinite(n), "Enter a valid graduation year.")
    .refine((n) => Number.isInteger(n), "Graduation year must be a whole number.")
    .refine((n) => n >= 2020 && n <= 2040, "Graduation year must be between 2020 and 2040."),
);

const dailyMinutesField = z.preprocess(
  (val) => {
    if (val === null || val === undefined) return Number.NaN;
    if (typeof val === "string") {
      const trimmed = val.trim();
      return trimmed === "" ? Number.NaN : Number(trimmed);
    }
    return val;
  },
  z
    .number({ error: "Enter your daily study availability." })
    .refine((n) => Number.isFinite(n), "Enter your daily study availability.")
    .refine((n) => Number.isInteger(n), "Daily study availability must be a whole number.")
    .refine(
      (n) => n >= 30 && n <= 600,
      "Daily study availability must be between 30 and 600 minutes.",
    ),
);

export const profileSchema = z
  .object({
    fullName: requiredText(
      "Enter your full name.",
      "Full name must be at least 2 characters.",
      120,
      "Full name must be 120 characters or fewer.",
    ).optional(),
    college: requiredText(
      "Enter your college or university.",
      "College name must be at least 2 characters.",
      160,
      "College name must be 160 characters or fewer.",
    ).optional(),
    degree: requiredText(
      "Enter your degree.",
      "Degree must be at least 2 characters.",
      120,
      "Degree must be 120 characters or fewer.",
    ).optional(),
    graduationYear: graduationYearField.optional(),
    targetRole: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => v.length > 0, "Select a primary target role.")
      .refine((v) => v.length <= 120, "Primary target role is too long.")
      .optional(),
    secondaryRole: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => v.length <= 120, "Secondary target role is too long.")
      .optional(),
    summary: z
      .string()
      .transform((v) => v.trim())
      .refine((v) => v.length <= 600, "Personal learning goal must be 600 characters or fewer.")
      .optional(),
    dailyMinutes: dailyMinutesField.optional(),
    onboarded: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.secondaryRole && data.targetRole && data.secondaryRole === data.targetRole) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["secondaryRole"],
        message: "Secondary target role must be different from primary target role.",
      });
    }
  });

const onboardingProfileFields = {
  fullName: requiredText(
    "Enter your full name.",
    "Full name must be at least 2 characters.",
    120,
    "Full name must be 120 characters or fewer.",
  ),
  college: requiredText(
    "Enter your college or university.",
    "College name must be at least 2 characters.",
    160,
    "College name must be 160 characters or fewer.",
  ),
  degree: requiredText(
    "Enter your degree.",
    "Degree must be at least 2 characters.",
    120,
    "Degree must be 120 characters or fewer.",
  ),
  graduationYear: graduationYearField,
  targetRole: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length > 0, "Select a primary target role.")
    .refine((v) => v.length <= 120, "Primary target role is too long."),
  secondaryRole: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length <= 120, "Secondary target role is too long.")
    .optional()
    .default(""),
  summary: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length <= 600, "Personal learning goal must be 600 characters or fewer.")
    .optional()
    .default(""),
};

function validateDifferentSecondaryRole(
  data: { targetRole: string; secondaryRole?: string },
  ctx: z.RefinementCtx,
) {
  if (data.secondaryRole && data.secondaryRole === data.targetRole) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["secondaryRole"],
      message: "Secondary target role must be different from primary target role.",
    });
  }
}

export const onboardingProfileSchema = z
  .object(onboardingProfileFields)
  .superRefine(validateDifferentSecondaryRole);

export const onboardingSchema = z
  .object({
    ...onboardingProfileFields,
    dailyMinutes: dailyMinutesField,
    onboarded: z.literal(true).optional(),
  })
  .superRefine(validateDifferentSecondaryRole);

export function isProfileIncomplete(
  profile:
    | {
        fullName?: string | null;
        college?: string | null;
        degree?: string | null;
        graduationYear?: number | null;
        targetRole?: string | null;
        dailyMinutes?: number | null;
      }
    | null
    | undefined,
): boolean {
  if (!profile) return true;
  if (!profile.fullName || profile.fullName.trim().length < 2) return true;
  if (!profile.college || profile.college.trim().length < 2) return true;
  if (!profile.degree || profile.degree.trim().length < 2) return true;
  if (
    typeof profile.graduationYear !== "number" ||
    profile.graduationYear < 2020 ||
    profile.graduationYear > 2040
  ) {
    return true;
  }
  if (!profile.targetRole || profile.targetRole.trim().length === 0) return true;
  if (
    typeof profile.dailyMinutes !== "number" ||
    profile.dailyMinutes < 30 ||
    profile.dailyMinutes > 600
  ) {
    return true;
  }
  return false;
}

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const map: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
}

export const preferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  notifyUpcoming: z.boolean().optional(),
  notifyOverdue: z.boolean().optional(),
  notifyMilestones: z.boolean().optional(),
  notifyReminders: z.boolean().optional(),
  profileReminderDismissed: z.boolean().optional(),
  guidedTourStatus: z.enum(["completed", "skipped"]).optional(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(200),
});

export const taskSchema = z.object({
  title: z.string().min(2, "Give the task a title").max(200),
  description: z.string().max(1200).optional().or(z.literal("")),
  subject: z.string().max(80).optional(),
  category: z.string().max(60).optional(),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).optional(),
  dueDate: isoDate,
  startTime: timeLike,
  endTime: timeLike,
  estMinutes: z.number().int().min(5).max(1440).optional(),
  notes: z.string().max(2000).optional().or(z.literal("")),
  isCompleted: z.boolean().optional(),
});

export const dsaSchema = z.object({
  title: z.string().min(2, "Give the problem a title").max(200),
  platform: z.string().max(60).optional(),
  url: z
    .string()
    .url("Enter a valid URL")
    .optional()
    .or(z.literal("")),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).optional(),
  topic: z.string().max(80).optional(),
  status: z.enum(["Attempted", "Solved", "Review"]).optional(),
  attemptedOn: isoDate,
  solvedOn: isoDate,
  timeTakenMinutes: z.number().int().min(1).max(2400).nullable().optional(),
  notes: z.string().max(2000).optional().or(z.literal("")),
  approach: z.string().max(3000).optional().or(z.literal("")),
});

export const skillSchema = z.object({
  name: z.string().min(2, "Give the skill a name").max(80),
  category: z.string().max(60).optional(),
  proficiency: z.enum(["Beginner", "Intermediate", "Advanced"]).optional(),
  targetProficiency: z.enum(["Beginner", "Intermediate", "Advanced"]).optional(),
  notes: z.string().max(2000).optional().or(z.literal("")),
  goal: z.string().max(400).optional().or(z.literal("")),
  isCore: z.boolean().optional(),
});

export const skillGoalSchema = z.object({
  skillId: z.string().uuid(),
  title: z.string().min(3).max(200),
  targetLevel: z.enum(["Beginner", "Intermediate", "Advanced"]).optional(),
  dueDate: isoDate,
  completed: z.boolean().optional(),
});

export const resourceSchema = z.object({
  title: z.string().min(2, "Give the resource a title").max(200),
  url: z.string().url("Enter a valid URL"),
  category: z.string().max(60).optional(),
  subject: z.string().max(80).optional().or(z.literal("")),
  description: z.string().max(600).optional().or(z.literal("")),
  isCompleted: z.boolean().optional(),
});

export const chatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1, "Type a message").max(4000),
  mode: z.string().max(40).optional(),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]).optional(),
  title: z.string().max(120).optional(),
});

export const interviewStartSchema = z.object({
  category: z.enum(["technical", "hr"]),
  topic: z.string().min(2).max(80),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).optional(),
});

export const interviewAnswerSchema = z.object({
  question: z.string().min(3, "A question is required").max(600),
  answer: z.string().max(6000).optional().or(z.literal("")),
});

export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message ?? "Check the highlighted fields.";
}
