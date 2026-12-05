/**
 * Interchangeable AI provider layer.
 *
 * All credentials are read server-side only. The app works fully without an
 * AI provider: callers receive a structured `not_configured` result and the UI
 * shows a configuration notice instead of a fabricated response.
 */

export type AiProvider = "openai" | "anthropic" | "openai-compatible";

export type AiConfig = {
  provider: AiProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
};

export type AiResult =
  | { ok: true; text: string }
  | { ok: false; code: "not_configured" | "rate_limited" | "provider_error"; message: string };

export function getAiConfig(): AiConfig | null {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) return null;

  const rawProvider = (process.env.AI_PROVIDER ?? "openai").toLowerCase().trim();
  const provider: AiProvider =
    rawProvider === "anthropic" || rawProvider === "openai-compatible"
      ? rawProvider
      : "openai";

  const baseUrl =
    process.env.AI_BASE_URL?.trim() ||
    (provider === "anthropic" ? "https://api.anthropic.com" : "https://api.openai.com/v1");

  const model =
    process.env.AI_MODEL?.trim() ||
    (provider === "anthropic" ? "claude-sonnet-4-5" : "gpt-4o-mini");

  return { provider, apiKey, baseUrl: baseUrl.replace(/\/$/, ""), model };
}

export function aiConfigStatus() {
  const cfg = getAiConfig();
  if (!cfg) {
    return {
      configured: false,
      provider: null as string | null,
      model: null as string | null,
      message:
        "No AI provider is configured. Set AI_PROVIDER, AI_API_KEY, AI_MODEL and (optionally) AI_BASE_URL on the server to enable the assistant. Everything else keeps working.",
    };
  }
  return { configured: true, provider: cfg.provider, model: cfg.model, message: null as string | null };
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/** Server-side chat completion. Never called from the browser. */
export async function completeChat(
  messages: ChatMessage[],
  opts: { temperature?: number; maxTokens?: number } = {},
): Promise<AiResult> {
  const cfg = getAiConfig();
  if (!cfg) {
    return {
      ok: false,
      code: "not_configured",
      message:
        "The AI assistant is not configured on this deployment. Add an AI API key to the server environment to enable it.",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);

  try {
    const isAnthropic = cfg.provider === "anthropic";
    const url = isAnthropic ? `${cfg.baseUrl}/v1/messages` : `${cfg.baseUrl}/chat/completions`;

    const body = isAnthropic
      ? {
          model: cfg.model,
          max_tokens: opts.maxTokens ?? 1200,
          temperature: opts.temperature ?? 0.4,
          system: messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n"),
          messages: messages.filter((m) => m.role !== "system"),
        }
      : {
          model: cfg.model,
          temperature: opts.temperature ?? 0.4,
          max_tokens: opts.maxTokens ?? 1600,
          messages,
        };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(isAnthropic
          ? { "x-api-key": cfg.apiKey, "anthropic-version": "2023-06-01" }
          : { authorization: `Bearer ${cfg.apiKey}` }),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });

    if (res.status === 429) {
      return {
        ok: false,
        code: "rate_limited",
        message: "The AI provider is rate limiting requests right now. Try again in a moment.",
      };
    }
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("AI provider error", res.status, detail.slice(0, 400));
      return {
        ok: false,
        code: "provider_error",
        message: `The AI provider returned an error (${res.status}). Check the server AI configuration.`,
      };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      content?: Array<{ type: string; text?: string }>;
    };

    const text = isAnthropic
      ? (data.content ?? [])
          .filter((c) => c.type === "text")
          .map((c) => c.text ?? "")
          .join("")
          .trim()
      : (data.choices?.[0]?.message?.content ?? "").trim();

    if (!text) {
      return {
        ok: false,
        code: "provider_error",
        message: "The AI provider returned an empty response. Try again.",
      };
    }
    return { ok: true, text };
  } catch {
    return {
      ok: false,
      code: "provider_error",
      message: "Could not reach the AI provider. Check network access and base URL.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
