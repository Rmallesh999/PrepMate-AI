"use client";

export class ApiClientError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body && typeof init.body === "string"
        ? { "content-type": "application/json" }
        : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : `Request failed (${res.status})`;
    const fieldErrors =
      payload &&
      typeof payload === "object" &&
      "fieldErrors" in payload &&
      payload.fieldErrors &&
      typeof payload.fieldErrors === "object"
        ? (payload.fieldErrors as Record<string, string>)
        : undefined;

    // Session expired or was revoked: send the user back to sign in once.
    if (
      res.status === 401 &&
      typeof window !== "undefined" &&
      !path.startsWith("/api/auth") &&
      !window.location.pathname.startsWith("/login")
    ) {
      window.setTimeout(() => {
        window.location.href = "/login";
      }, 400);
    }

    throw new ApiClientError(res.status, message, fieldErrors);
  }
  return payload as T;
}

export const qk = {
  me: ["me"] as const,
  tasks: (params: string) => ["tasks", params] as const,
  dsa: (params: string) => ["dsa", params] as const,
  skills: ["skills"] as const,
  resources: (params: string) => ["resources", params] as const,
  notifications: ["notifications"] as const,
  conversations: ["conversations"] as const,
  messages: (id: string) => ["messages", id] as const,
  interviewSessions: ["interview-sessions"] as const,
  interviewSession: (id: string) => ["interview-session", id] as const,
  analytics: (range: string) => ["analytics", range] as const,
  aiStatus: ["ai-status"] as const,
};
