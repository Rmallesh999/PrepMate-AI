import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    googleSub: text("google_sub"),
    emailVerified: boolean("email_verified").notNull().default(false),
    verificationToken: text("verification_token"),
    resetToken: text("reset_token"),
    resetExpires: timestamp("reset_expires", { withTimezone: true }),
    magicToken: text("magic_token"),
    magicExpires: timestamp("magic_expires", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("users_email_idx").on(t.email),
    uniqueIndex("users_google_sub_idx").on(t.googleSub),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("sessions_token_idx").on(t.tokenHash),
    index("sessions_user_idx").on(t.userId),
  ],
);

/* ------------------------------------------------------------------ */
/* Profile & preferences                                               */
/* ------------------------------------------------------------------ */

export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name"),
  college: text("college"),
  degree: text("degree"),
  graduationYear: integer("graduation_year"),
  targetRole: text("target_role").notNull().default("Frontend Developer"),
  secondaryRole: text("secondary_role").default("AI/ML Developer"),
  summary: text("summary"),
  dailyMinutes: integer("daily_minutes").notNull().default(90),
  onboarded: boolean("onboarded").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme").notNull().default("system"),
  notifyUpcoming: boolean("notify_upcoming").notNull().default(true),
  notifyOverdue: boolean("notify_overdue").notNull().default(true),
  notifyMilestones: boolean("notify_milestones").notNull().default(true),
  notifyReminders: boolean("notify_reminders").notNull().default(true),
  profileReminderDismissed: boolean("profile_reminder_dismissed").notNull().default(false),
  guidedTourStatus: text("guided_tour_status").notNull().default("pending"),
  updatedAt: updatedAt(),
});

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

export const skills = pgTable(
  "skills",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull().default("Programming"),
    proficiency: text("proficiency").notNull().default("Beginner"),
    targetProficiency: text("target_proficiency").notNull().default("Intermediate"),
    notes: text("notes"),
    goal: text("goal"),
    isCore: boolean("is_core").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("skills_user_idx").on(t.userId)],
);

export const skillGoals = pgTable(
  "skill_goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    targetLevel: text("target_level").notNull().default("Intermediate"),
    dueDate: date("due_date"),
    completed: boolean("completed").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("skill_goals_user_idx").on(t.userId)],
);

/* ------------------------------------------------------------------ */
/* Study planner                                                       */
/* ------------------------------------------------------------------ */

export const studyTasks = pgTable(
  "study_tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    subject: text("subject").notNull().default("General"),
    category: text("category").notNull().default("Study"),
    priority: text("priority").notNull().default("Medium"),
    dueDate: date("due_date"),
    startTime: text("start_time"),
    endTime: text("end_time"),
    estMinutes: integer("est_minutes").notNull().default(45),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("study_tasks_user_idx").on(t.userId),
    index("study_tasks_due_idx").on(t.userId, t.dueDate),
  ],
);

export const studySessions = pgTable(
  "study_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    subject: text("subject").notNull().default("General"),
    minutes: integer("minutes").notNull(),
    studiedOn: date("studied_on").notNull(),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [
    index("study_sessions_user_idx").on(t.userId),
    index("study_sessions_date_idx").on(t.userId, t.studiedOn),
  ],
);

/* ------------------------------------------------------------------ */
/* DSA tracker                                                         */
/* ------------------------------------------------------------------ */

export const dsaProblems = pgTable(
  "dsa_problems",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    platform: text("platform").notNull().default("LeetCode"),
    url: text("url"),
    difficulty: text("difficulty").notNull().default("Medium"),
    topic: text("topic").notNull().default("Arrays"),
    status: text("status").notNull().default("Attempted"),
    attemptedOn: date("attempted_on"),
    solvedOn: date("solved_on"),
    timeTakenMinutes: integer("time_taken_minutes"),
    notes: text("notes"),
    approach: text("approach"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("dsa_problems_user_idx").on(t.userId),
    index("dsa_problems_status_idx").on(t.userId, t.status),
  ],
);

/* ------------------------------------------------------------------ */
/* Interview practice                                                  */
/* ------------------------------------------------------------------ */

export const interviewSessions = pgTable(
  "interview_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    topic: text("topic").notNull(),
    difficulty: text("difficulty").notNull().default("Medium"),
    status: text("status").notNull().default("in_progress"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("interview_sessions_user_idx").on(t.userId)],
);

export const interviewAnswers = pgTable(
  "interview_answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => interviewSessions.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    answer: text("answer"),
    aiFeedback: text("ai_feedback"),
    aiScore: integer("ai_score"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("interview_answers_user_idx").on(t.userId)],
);

/* ------------------------------------------------------------------ */
/* AI assistant                                                        */
/* ------------------------------------------------------------------ */

export const aiConversations = pgTable(
  "ai_conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("New conversation"),
    mode: text("mode").notNull().default("beginner"),
    level: text("level").notNull().default("Beginner"),
    updatedAt: updatedAt(),
    createdAt: createdAt(),
  },
  (t) => [index("ai_conversations_user_idx").on(t.userId)],
);

export const aiMessages = pgTable(
  "ai_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => aiConversations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ai_messages_conversation_idx").on(t.conversationId)],
);

/* ------------------------------------------------------------------ */
/* Resources, notifications                                            */
/* ------------------------------------------------------------------ */

export const learningResources = pgTable(
  "learning_resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    url: text("url").notNull(),
    category: text("category").notNull().default("Programming"),
    subject: text("subject"),
    description: text("description"),
    isCompleted: boolean("is_completed").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("learning_resources_user_idx").on(t.userId)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("general"),
    title: text("title").notNull(),
    body: text("body"),
    link: text("link"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.isRead)],
);

export const appSettings = pgTable("app_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  data: jsonb("data").$type<Record<string, unknown>>(),
  updatedAt: updatedAt(),
});
