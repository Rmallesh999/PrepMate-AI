"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Info,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Page, PageTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Spinner } from "@/components/ui/bits";
import { Markdown } from "@/components/markdown";
import { useToast } from "@/components/toast";
import {
  useAiStatus,
  useChat,
  useConversation,
  useConversations,
  useDeleteConversation,
  type Message,
} from "@/hooks/queries";
import { TEACHING_MODES } from "@/lib/constants";
import { cn } from "@/lib/format";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

const SUGGESTIONS = [
  "Explain the event loop like I am seeing it for the first time",
  "How do I approach a sliding window problem in an interview?",
  "What is RAG and when would I use it instead of fine-tuning?",
  "Debug this: my useEffect runs twice on every keystroke",
];

export default function AssistantPage() {
  const toast = useToast();
  const status = useAiStatus();
  const conversations = useConversations();
  const deleteConversation = useDeleteConversation();
  const chat = useChat();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<string>("beginner");
  const [level, setLevel] = useState<string>("Beginner");
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<Array<{ id: string; role: string; content: string }>>([]);

  const active = useConversation(activeId);
  const bottomRef = useRef<HTMLDivElement>(null);

  const serverMessages: Message[] = active.data?.messages ?? [];
  const messages = useMemo(() => {
    const merged = [...serverMessages];
    for (const o of optimistic) {
      if (!merged.some((m) => m.id === o.id)) {
        merged.push({ ...o, conversationId: activeId ?? "", userId: "", createdAt: new Date() } as Message);
      }
    }
    return merged.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [serverMessages, optimistic, activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, chat.isPending]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || chat.isPending) return;
    setLocalError(null);
    setInput("");

    const tempId = `local-${Date.now()}`;
    setOptimistic((prev) => [...prev, { id: tempId, role: "user", content: text }]);

    try {
      const res = await chat.mutateAsync({
        conversationId: activeId ?? undefined,
        message: text,
        mode,
        level,
      });
      setOptimistic((prev) => prev.filter((m) => m.id !== tempId));
      if (res.conversationId && res.conversationId !== activeId) {
        setActiveId(res.conversationId);
      }
      if (res.error) setLocalError(res.error);
      if (res.configured === false) setLocalError(null);
    } catch (err) {
      setOptimistic((prev) => prev.filter((m) => m.id !== tempId));
      setInput(text);
      setLocalError(err instanceof Error ? err.message : "Could not send the message.");
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      toast.push("Clipboard is unavailable in this browser.", "error");
    }
  }

  async function removeConversation(id: string) {
    try {
      await deleteConversation.mutateAsync(id);
      if (activeId === id) setActiveId(null);
      toast.push("Conversation deleted.");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not delete.", "error");
    }
  }

  const configured = status.data?.configured ?? false;
  const activeTitle = conversations.data?.conversations.find((c) => c.id === activeId)?.title;

  return (
    <Page className="max-w-none">
      <PageTitle
        index="04 / ai assistant"
        title={
          <>
            AI learning <span className="serif-em text-[var(--accent-deep)]">assistant.</span>
          </>
        }
        subtitle="Seven teaching modes, pitched at your level, with every conversation saved to your account. Calls are made from the server — no key ever reaches the browser."
        actions={
          <Badge tone={configured ? "done" : "signal"}>
            {status.isLoading ? "checking…" : configured ? `${status.data?.provider} · ${status.data?.model}` : "not configured"}
          </Badge>
        }
      />

      {!configured && status.data ? (
        <div className="mb-5 flex items-start gap-3 rounded-md border border-[var(--hair)] bg-[color-mix(in_srgb,var(--signal)_7%,var(--card))] px-4 py-3.5">
          <Info size={16} className="mt-0.5 shrink-0 text-[var(--signal)]" />
          <div className="text-[13px] leading-relaxed">
            <p className="font-medium text-[var(--signal)]">AI provider not configured</p>
            <p className="mt-1 text-muted">{status.data.message}</p>
            <p className="num mt-2 text-[12px] text-muted">
              Set AI_PROVIDER, AI_API_KEY, AI_MODEL and optionally AI_BASE_URL on the server,
              then restart. Messages you send are still stored so nothing is lost.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* conversation list */}
        <aside className="flex flex-col border border-[var(--hair)] bg-[var(--card)] lg:max-h-[68vh]">
          <div className="border-b border-[var(--hair)] p-3">
            <Button
              variant="primary"
              className="w-full"
              onClick={() => {
                setActiveId(null);
                setOptimistic([]);
                setLocalError(null);
              }}
            >
              <MessageSquarePlus size={14} /> New conversation
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {conversations.isLoading ? (
              <div className="space-y-2 p-1">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-9 animate-pulse rounded bg-[var(--wash)]" />
                ))}
              </div>
            ) : (conversations.data?.conversations.length ?? 0) === 0 ? (
              <p className="px-2 py-6 text-center text-[12.5px] leading-relaxed text-muted">
                No conversations yet. Ask your first question and it is saved here.
              </p>
            ) : (
              <ul className="space-y-1">
                {conversations.data!.conversations.map((c) => (
                  <li key={c.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(c.id);
                        setOptimistic([]);
                      }}
                      className={cn(
                        "w-full rounded-md px-2.5 py-2 pr-8 text-left text-[13px] transition",
                        activeId === c.id
                          ? "bg-[var(--wash)] font-medium text-[var(--accent-deep)]"
                          : "text-muted hover:bg-[color-mix(in_srgb,var(--wash)_55%,transparent)] hover:text-fg",
                      )}
                    >
                      <span className="block truncate">{c.title}</span>
                      <span className="num mt-0.5 block text-[11px] opacity-70">
                        {c.mode} · {c.messageCount} msg
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeConversation(c.id)}
                      aria-label={`Delete ${c.title}`}
                      className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-1.5 text-muted opacity-0 transition group-hover:opacity-100 hover:text-[var(--signal)] focus:opacity-100"
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* chat */}
        <section className="flex min-h-[60vh] flex-col border border-[var(--hair)] bg-[var(--card)] lg:max-h-[68vh]">
          <header className="flex flex-wrap items-center gap-3 border-b border-[var(--hair)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-[var(--accent)]" />
              <span className="text-[13.5px] font-medium">
                {activeTitle ?? "New conversation"}
              </span>
            </div>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <label className="micro text-muted" htmlFor="mode">
                Mode
              </label>
              <select
                id="mode"
                className="field w-48"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                {TEACHING_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              <label className="micro text-muted" htmlFor="level">
                Level
              </label>
              <select
                id="level"
                className="field w-32"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                {LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-5">
            {messages.length === 0 && !chat.isPending ? (
              <div className="mx-auto max-w-xl">
                <EmptyState
                  title="Ask PrepMate AI anything"
                  body="Explanations, interview answers, debugging help and practice questions — stored in your conversation history."
                />
                <ul className="grid gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => setInput(s)}
                        className="h-full w-full rounded-md border border-[var(--hair)] px-3 py-2.5 text-left text-[13px] leading-snug text-muted transition hover:border-[var(--accent)] hover:text-fg"
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <ul className="mx-auto max-w-3xl space-y-5">
                {messages.map((m) => (
                  <motion.li
                    key={m.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22 }}
                    className={cn("group", m.role === "user" && "flex justify-end")}
                  >
                    {m.role === "user" ? (
                      <div className="max-w-[85%] rounded-lg rounded-br-sm bg-[var(--wash)] px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap">
                        {m.content}
                      </div>
                    ) : (
                      <div className="max-w-full">
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="micro text-[var(--accent-deep)]">prepmate ai</span>
                          <button
                            type="button"
                            onClick={() => copy(m.content, m.id)}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted opacity-0 transition group-hover:opacity-100 hover:text-fg focus:opacity-100"
                          >
                            {copiedId === m.id ? <Check size={11} /> : <Copy size={11} />}
                            {copiedId === m.id ? "copied" : "copy"}
                          </button>
                        </div>
                        <Markdown>{m.content}</Markdown>
                      </div>
                    )}
                  </motion.li>
                ))}

                {chat.isPending ? (
                  <li className="flex items-center gap-2 text-[13px] text-muted">
                    <Spinner size={14} /> Thinking through it…
                  </li>
                ) : null}

                {localError ? (
                  <li className="rounded-md border border-[var(--hair)] bg-[color-mix(in_srgb,var(--signal)_7%,transparent)] px-4 py-3 text-[13px] leading-relaxed text-[var(--signal)]">
                    {localError}
                  </li>
                ) : null}
              </ul>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => send(e)}
            className="border-t border-[var(--hair)] p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                className="field min-h-11 flex-1 resize-none py-2.5"
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={
                  configured
                    ? "Ask a question… (Enter to send, Shift+Enter for a new line)"
                    : "Ask a question — a configuration notice will be returned until a provider is added"
                }
                aria-label="Message"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={chat.isPending || input.trim().length === 0}
                className="h-11"
              >
                {chat.isPending ? <Spinner size={14} /> : <Send size={15} />}
                Send
              </Button>
            </div>
            <p className="mt-2 text-[11.5px] text-muted">
              Teaching mode: {TEACHING_MODES.find((m) => m.id === mode)?.label} · level {level}.
              The assistant never claims to execute code or to have run tests.
            </p>
          </form>
        </section>
      </div>

      <AnimatePresence />
    </Page>
  );
}
