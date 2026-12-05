"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Check, Play, Save, Sparkles, Trash2, Square } from "lucide-react";
import { Page, PageTitle, Panel } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Badge, EmptyState, Spinner } from "@/components/ui/bits";
import { Field, Select, Textarea } from "@/components/ui/inputs";
import { Markdown } from "@/components/markdown";
import { useToast } from "@/components/toast";
import {
  useAiStatus,
  useInterviewMutations,
  useInterviewSession,
  useInterviewSessions,
  type InterviewAnswer,
} from "@/hooks/queries";
import { INTERVIEW_NON_TECHNICAL, INTERVIEW_TECHNICAL } from "@/lib/constants";
import { pickQuestion } from "@/lib/question-bank";
import { cn, formatDate } from "@/lib/format";

type Category = "technical" | "hr";

export default function InterviewPage() {
  const toast = useToast();
  const status = useAiStatus();
  const sessions = useInterviewSessions();
  const mutations = useInterviewMutations();

  const [category, setCategory] = useState<Category>("technical");
  const [topic, setTopic] = useState<string>(INTERVIEW_TECHNICAL[0]);
  const [difficulty, setDifficulty] = useState("Medium");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [question, setQuestion] = useState<{ d: string; q: string } | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  const active = useInterviewSession(activeId);
  const session = active.data?.session;
  const answers = active.data?.answers ?? [];

  const topicList: readonly string[] =
    category === "hr" ? INTERVIEW_NON_TECHNICAL : INTERVIEW_TECHNICAL;

  useEffect(() => {
    if (!topicList.includes(topic)) setTopic(topicList[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  useEffect(() => {
    if (!session || answers.length) return;
    const q = pickQuestion(session.category === "hr" ? "hr" : "technical", session.topic, session.difficulty, 0);
    if (q) setQuestion({ d: q.d, q: q.q });
  }, [session, answers.length]);

  const configured = status.data?.configured ?? false;

  async function start(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await mutations.start.mutateAsync({ category, topic, difficulty });
      setActiveId(res.session.id);
      setQuestion(res.question ? { d: res.question.d, q: res.question.q } : null);
      setAnswerText("");
      toast.push("Session started.");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not start the session.", "error");
    }
  }

  async function saveAnswer() {
    if (!session || !question) return;
    if (answerText.trim().length < 3) {
      toast.push("Write an answer before saving.", "error");
      return;
    }
    try {
      const res = await mutations.submitAnswer.mutateAsync({
        id: session.id,
        question: question.q,
        answer: answerText.trim(),
      });
      setAnswerText("");
      if (res.question) setQuestion({ d: res.question.d, q: res.question.q });
      else setQuestion(null);
      toast.push("Answer saved to this session.");
      await active.refetch();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not save the answer.", "error");
    }
  }

  async function evaluate(answer: InterviewAnswer) {
    if (!configured) return;
    setEvaluatingId(answer.id);
    try {
      await mutations.evaluate.mutateAsync(answer.id);
      toast.push("AI feedback added.");
      await active.refetch();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Evaluation failed.", "error");
    } finally {
      setEvaluatingId(null);
    }
  }

  async function finishSession() {
    if (!session) return;
    try {
      await mutations.finish.mutateAsync(session.id);
      toast.push("Session marked complete.");
      await active.refetch();
      await sessions.refetch();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not update.", "error");
    }
  }

  function askAnother() {
    if (!session) return;
    const cat = session.category === "hr" ? "hr" : "technical";
    const q = pickQuestion(cat, session.topic, session.difficulty, answers.length);
    if (q) setQuestion({ d: q.d, q: q.q });
  }

  const sessionList = sessions.data?.sessions ?? [];
  const answerRate = useMemo(() => {
    const total = sessionList.filter((s) => s.status === "completed").length;
    return total;
  }, [sessionList]);

  return (
    <Page>
      <PageTitle
        index="05 / interview practice"
        title={
          <>
            Interview <span className="serif-em text-[var(--accent-deep)]">practice.</span>
          </>
        }
        subtitle="Authorised question bank across technical and HR topics. Answers are saved so you can review your own improvement; AI evaluation is only offered when a provider is configured."
        actions={
          <Badge tone={configured ? "done" : "signal"}>
            {configured ? "AI feedback available" : "AI feedback off"}
          </Badge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* start + history */}
        <div className="space-y-6">
          <Panel title="Start a session" index="01">
            <form onSubmit={start} className="space-y-3">
              <div className="grid grid-cols-2 gap-px overflow-hidden border border-[var(--hair)] bg-[var(--hair)]">
                {(["technical", "hr"] as Category[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={cn(
                      "bg-[var(--card)] px-3 py-2 text-[13px] transition",
                      category === c
                        ? "font-medium text-[var(--accent-deep)]"
                        : "text-muted hover:text-fg",
                    )}
                  >
                    {c === "technical" ? "Technical" : "HR / non-technical"}
                  </button>
                ))}
              </div>

              <Field label="Topic" htmlFor="iv-topic">
                <Select id="iv-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                  {topicList.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>

              <Field label="Difficulty" htmlFor="iv-diff">
                <Select id="iv-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  {["Easy", "Medium", "Hard"].map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </Select>
              </Field>

              <Button type="submit" variant="primary" className="w-full" disabled={mutations.start.isPending}>
                {mutations.start.isPending ? <Spinner size={14} /> : <Play size={14} />}
                Start practice
              </Button>
            </form>
          </Panel>

          <Panel title="Session history" index="02" action={<span className="num text-[12px] text-muted">{answerRate} done</span>}>
            {sessions.isLoading ? (
              <div className="space-y-2">
                <div className="h-10 animate-pulse rounded bg-[var(--wash)]" />
                <div className="h-10 animate-pulse rounded bg-[var(--wash)]" />
              </div>
            ) : sessionList.length === 0 ? (
              <EmptyState
                title="No sessions yet"
                body="Pick a topic, answer three questions out loud, then read them back."
              />
            ) : (
              <ul>
                {sessionList.slice(0, 12).map((s) => (
                  <li key={s.id} className="ledger-row flex items-center gap-2 border-b border-[var(--hair)] py-2.5 last:border-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(s.id);
                        setQuestion(null);
                        setAnswerText("");
                      }}
                      className={cn(
                        "min-w-0 flex-1 text-left",
                        activeId === s.id ? "text-[var(--accent-deep)]" : "",
                      )}
                    >
                      <p className="truncate text-[13.5px] font-medium">{s.topic}</p>
                      <p className="num text-[11.5px] text-muted">
                        {s.category === "hr" ? "HR" : "Technical"} · {s.difficulty} ·{" "}
                        {s.answerCount} answer{s.answerCount === 1 ? "" : "s"} ·{" "}
                        {s.status === "completed" ? "done" : "in progress"}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await mutations.remove.mutateAsync(s.id);
                        if (activeId === s.id) setActiveId(null);
                        toast.push("Session deleted.");
                      }}
                      aria-label="Delete session"
                      className="rounded p-1.5 text-muted hover:text-[var(--signal)]"
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* workspace */}
        <div className="space-y-6">
          {!session ? (
            <div className="border border-[var(--hair)] bg-[var(--card)]">
              <EmptyState
                title="No session selected"
                body="Start a session on the left, or open one from your history to review previous answers."
              />
            </div>
          ) : (
            <>
              <Panel
                title={`${session.topic} · ${session.difficulty}`}
                index="live"
                action={
                  <div className="flex items-center gap-2">
                    <Badge tone={session.status === "completed" ? "done" : "accent"}>
                      {session.status === "completed" ? "completed" : "in progress"}
                    </Badge>
                    {session.status !== "completed" ? (
                      <Button size="sm" onClick={finishSession}>
                        <Square size={12} /> Finish
                      </Button>
                    ) : null}
                  </div>
                }
              >
                {question ? (
                  <motion.div key={question.q} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="flex items-baseline gap-3">
                      <span className="stamp-no">question</span>
                      <Badge>{question.d}</Badge>
                    </div>
                    <p className="mt-3 text-[17px] leading-snug font-medium tracking-tight">
                      {question.q}
                    </p>

                    <div className="mt-4">
                      <Field label="Your answer" htmlFor="iv-answer" hint="Write it as you would say it">
                        <Textarea
                          id="iv-answer"
                          rows={7}
                          value={answerText}
                          onChange={(e) => setAnswerText(e.target.value)}
                          placeholder="Structuring: context → action → result → what you learned."
                        />
                      </Field>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button variant="primary" onClick={saveAnswer} disabled={mutations.submitAnswer.isPending}>
                        {mutations.submitAnswer.isPending ? <Spinner size={14} /> : <Save size={14} />}
                        Save answer
                      </Button>
                      <Button
                        onClick={() => {
                          setAnswerText("");
                          toast.push("Answer cleared — it was not saved.");
                        }}
                        disabled={!answerText}
                      >
                        Clear
                      </Button>
                      <span className="text-[12.5px] text-muted">
                        Saving stores it in this session; the next question follows.
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  <EmptyState
                    title="That was the last question in this set"
                    body="Review your saved answers below, or start another session on a different topic."
                    action={
                      <Button size="sm" variant="primary" onClick={() => askAnother()}>
                        One more question
                      </Button>
                    }
                  />
                )}
              </Panel>

              <Panel
                title="Saved answers"
                index="review"
                action={<span className="num text-[12px] text-muted">{answers.length}</span>}
              >
                {answers.length === 0 ? (
                  <EmptyState title="No answers yet" body="Your written answers collect here for review." />
                ) : (
                  <ul className="space-y-4">
                    {answers.map((a, i) => (
                      <li key={a.id} className="border-b border-[var(--hair)] pb-4 last:border-0 last:pb-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="stamp-no">answer {String(i + 1).padStart(2, "0")}</span>
                          <span className="num text-[11.5px] text-muted">
                            {formatDate(a.createdAt.toISOString())}
                          </span>
                        </div>
                        <p className="mt-2 text-[14px] font-medium leading-snug">{a.question}</p>
                        <p className="mt-2 rounded-md border border-[var(--hair)] bg-[var(--bg)] px-3 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap">
                          {a.answer || <span className="text-muted">No answer written.</span>}
                        </p>

                        {a.aiFeedback ? (
                          <div className="mt-3 border-l-2 border-[var(--accent)] pl-3">
                            <p className="micro mb-1.5 text-[var(--accent-deep)]">
                              AI feedback {a.aiScore ? `· ${a.aiScore}/100` : ""}
                            </p>
                            <Markdown>{a.aiFeedback}</Markdown>
                          </div>
                        ) : (
                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            <Button
                              size="sm"
                              variant="quiet"
                              disabled={!configured || evaluatingId === a.id}
                              onClick={() => evaluate(a)}
                              title={configured ? "Evaluate with AI" : "No AI provider configured"}
                            >
                              {evaluatingId === a.id ? <Spinner size={13} /> : <Sparkles size={13} />}
                              Evaluate with AI
                            </Button>
                            {!configured ? (
                              <span className="text-[12px] text-muted">
                                Unavailable until an AI provider is configured.
                              </span>
                            ) : null}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </>
          )}

          <div className="flex items-start gap-2 text-[12.5px] leading-relaxed text-muted">
            <Check size={14} className="mt-0.5 shrink-0 text-[var(--done)]" />
            Objective results (which questions you answered, how many, when) are computed from
            your rows. AI feedback is generated content and is labelled as such — it is never
            presented as a score from a real interviewer.
          </div>
        </div>
      </div>
    </Page>
  );
}
