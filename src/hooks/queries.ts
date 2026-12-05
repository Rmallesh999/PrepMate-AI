"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, qk } from "@/lib/client";

export type Task = typeof import("@/db/schema").studyTasks.$inferSelect;
export type Problem = typeof import("@/db/schema").dsaProblems.$inferSelect;
export type Skill = typeof import("@/db/schema").skills.$inferSelect;
export type SkillGoal = typeof import("@/db/schema").skillGoals.$inferSelect;
export type Resource = typeof import("@/db/schema").learningResources.$inferSelect;
export type Notification = typeof import("@/db/schema").notifications.$inferSelect;
export type Conversation = typeof import("@/db/schema").aiConversations.$inferSelect;
export type Message = typeof import("@/db/schema").aiMessages.$inferSelect;
export type InterviewSession = typeof import("@/db/schema").interviewSessions.$inferSelect;
export type InterviewAnswer = typeof import("@/db/schema").interviewAnswers.$inferSelect;
export type Profile = typeof import("@/db/schema").profiles.$inferSelect;
export type Preferences = typeof import("@/db/schema").userPreferences.$inferSelect;

export type AccountResponse = {
  user: { id: string; email: string; emailVerified: boolean; fullName: string | null; onboarded: boolean } | null;
  profile: Profile | null;
  preferences: Preferences;
};

export type Analytics = {
  range: number;
  streak: number;
  days: Array<{ date: string; minutes: number; tasksCompleted: number; dsaSolved: number }>;
  totals: {
    studyMinutes: number;
    tasksCompleted: number;
    tasksTotal: number;
    tasksRemaining: number;
    dsaSolved: number;
    dsaTotal: number;
    skills: number;
    interviewSessions: number;
    interviewAnswers: number;
    answeredInterviews: number;
  };
  completion: number;
  subjects: Array<{ subject: string; total: number; completed: number }>;
  difficulty: Array<{ difficulty: string; total: number; solved: number }>;
  topics: Array<{ topic: string; total: number; solved: number }>;
  skillLevels: Array<{ level: string; count: number }>;
  weeks: Array<{ week: string; minutes: number; tasks: number }>;
};

function stringify(params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== "all") sp.set(k, String(v));
  }
  return sp.toString();
}

/* ------------------------------ account ----------------------------- */

export function useAccount() {
  return useQuery({
    queryKey: qk.me,
    queryFn: () => api<AccountResponse>("/api/account"),
  });
}

export function useInvalidateAccount() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: qk.me });
}

/* ------------------------------- tasks ------------------------------ */

export function useTasks(params: Record<string, string | number | undefined> = {}) {
  const qs = stringify(params);
  return useQuery({
    queryKey: qk.tasks(qs),
    queryFn: () => api<{ tasks: Task[] }>(`/api/tasks?${qs}`),
  });
}

export function useTaskMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["tasks"] });
  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["tasks"] });
    qc.invalidateQueries({ queryKey: ["analytics"] });
    qc.invalidateQueries({ queryKey: qk.me });
  };

  const create = useMutation({
    mutationFn: (body: unknown) =>
      api<{ task: Task }>("/api/tasks", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: invalidateAll,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<{ task: Task }>(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: invalidateAll,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/tasks/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  return { create, update, remove, invalidate };
}

/* -------------------------------- DSA ------------------------------ */

export function useProblems(params: Record<string, string | number | undefined> = {}) {
  const qs = stringify(params);
  return useQuery({
    queryKey: qk.dsa(qs),
    queryFn: () => api<{ problems: Problem[] }>(`/api/dsa?${qs}`),
  });
}

export function useProblemMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["dsa"] });
    qc.invalidateQueries({ queryKey: ["analytics"] });
  };
  const create = useMutation({
    mutationFn: (body: unknown) =>
      api<{ problem: Problem }>("/api/dsa", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<{ problem: Problem }>(`/api/dsa/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/dsa/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}

/* ------------------------------- skills ---------------------------- */

export function useSkills() {
  return useQuery({
    queryKey: qk.skills,
    queryFn: () => api<{ skills: Skill[]; goals: SkillGoal[] }>("/api/skills"),
  });
}

export function useSkillMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: qk.skills });
    qc.invalidateQueries({ queryKey: ["analytics"] });
  };
  const create = useMutation({
    mutationFn: (body: unknown) =>
      api<{ skill: Skill }>("/api/skills", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<{ skill: Skill }>(`/api/skills/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/skills/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  const createGoal = useMutation({
    mutationFn: (body: unknown) =>
      api<{ goal: SkillGoal }>("/api/skill-goals/x", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const updateGoal = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<{ goal: SkillGoal }>(`/api/skill-goals/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: invalidate,
  });
  const removeGoal = useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/skill-goals/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  return { create, update, remove, createGoal, updateGoal, removeGoal };
}

/* ----------------------------- resources --------------------------- */

export function useResources(params: Record<string, string | number | undefined> = {}) {
  const qs = stringify(params);
  return useQuery({
    queryKey: qk.resources(qs),
    queryFn: () => api<{ resources: Resource[] }>(`/api/resources?${qs}`),
  });
}

export function useResourceMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["resources"] });
  const create = useMutation({
    mutationFn: (body: unknown) =>
      api<{ resource: Resource }>("/api/resources", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<{ resource: Resource }>(`/api/resources/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/resources/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}

/* --------------------------- notifications ------------------------- */

export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: qk.notifications,
    queryFn: () =>
      api<{ notifications: Notification[]; unread: number }>("/api/notifications"),
    enabled,
  });
}

export function useNotificationMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: qk.notifications });
  const refresh = useMutation({
    mutationFn: () => api<{ created: number }>("/api/notifications", { method: "POST" }),
    onSuccess: invalidate,
  });
  const markRead = useMutation({
    mutationFn: (id: string) =>
      api<{ ok: boolean }>(`/api/notifications/${id}`, { method: "PATCH" }),
    onSuccess: invalidate,
  });
  const markAll = useMutation({
    mutationFn: () =>
      api<{ ok: boolean }>("/api/notifications?action=read-all", { method: "POST" }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      api<{ ok: boolean }>(`/api/notifications/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  return { refresh, markRead, markAll, remove };
}

/* ----------------------------- analytics --------------------------- */

export function useAnalytics(range: number) {
  return useQuery({
    queryKey: qk.analytics(String(range)),
    queryFn: () => api<Analytics>(`/api/analytics?range=${range}`),
  });
}

/* ------------------------------- AI ------------------------------- */

export function useAiStatus() {
  return useQuery({
    queryKey: qk.aiStatus,
    queryFn: () =>
      api<{ configured: boolean; provider: string | null; model: string | null; message: string | null }>(
        "/api/ai/status",
      ),
  });
}

export function useConversations() {
  return useQuery({
    queryKey: qk.conversations,
    queryFn: () => api<{ conversations: Array<Conversation & { messageCount: number }> }>(
      "/api/ai/conversations",
    ),
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: qk.messages(id ?? "none"),
    queryFn: () =>
      api<{ conversation: Conversation; messages: Message[] }>(`/api/ai/conversations/${id}`),
    enabled: Boolean(id),
  });
}

export function useChat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api<{
        conversationId: string;
        configured?: boolean;
        code?: string;
        message?: Message | null;
        error?: string;
      }>("/api/ai/chat", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: qk.conversations });
      if (data.conversationId) {
        qc.invalidateQueries({ queryKey: qk.messages(data.conversationId) });
      }
    },
  });
}

export function useDeleteConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<{ ok: boolean }>(`/api/ai/conversations/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.conversations }),
  });
}

/* --------------------------- interview ----------------------------- */

export function useInterviewSessions() {
  return useQuery({
    queryKey: qk.interviewSessions,
    queryFn: () =>
      api<{ sessions: Array<InterviewSession & { answerCount: number }> }>("/api/interview"),
  });
}

export function useInterviewSession(id: string | null) {
  return useQuery({
    queryKey: qk.interviewSession(id ?? "none"),
    queryFn: () =>
      api<{ session: InterviewSession; answers: InterviewAnswer[] }>(`/api/interview/${id}`),
    enabled: Boolean(id),
  });
}

export function useInterviewMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["interview"] });
  const start = useMutation({
    mutationFn: (body: unknown) =>
      api<{ session: InterviewSession; question: { d: string; q: string } | null }>(
        "/api/interview",
        { method: "POST", body: JSON.stringify(body) },
      ),
    onSuccess: invalidate,
  });
  const submitAnswer = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api<{ answer: InterviewAnswer; question: { d: string; q: string } | null }>(
        `/api/interview/${id}`,
        { method: "POST", body: JSON.stringify(body) },
      ),
    onSuccess: invalidate,
  });
  const finish = useMutation({
    mutationFn: (id: string) =>
      api<{ session: InterviewSession }>(`/api/interview/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "completed" }),
      }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api<{ ok: boolean }>(`/api/interview/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
  const evaluate = useMutation({
    mutationFn: (answerId: string) =>
      api<{ answer: InterviewAnswer; error?: string }>(
        `/api/interview/answers/${answerId}/evaluate`,
        { method: "POST" },
      ),
  });
  return { start, submitAnswer, finish, remove, evaluate };
}

/* --------------------------- study log ----------------------------- */

export function useLogStudy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) =>
      api<{ session: unknown }>("/api/study-sessions", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["analytics"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
