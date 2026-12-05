"use client";

import { useMemo, useState } from "react";
import { Page, PageTitle, Panel } from "@/components/page";
import { Badge, EmptyState, Skeleton, StatCell } from "@/components/ui/bits";
import { Bars, Donut, Legend, ProgressBar, TrendLine } from "@/components/ui/charts";
import { useAnalytics, useInterviewSessions } from "@/hooks/queries";
import { cn, minutesToLabel } from "@/lib/format";

const RANGES = [
  { id: 7, label: "7 days" },
  { id: 30, label: "30 days" },
  { id: 90, label: "90 days" },
];

export default function AnalyticsPage() {
  const [range, setRange] = useState(30);
  const query = useAnalytics(range);
  const sessions = useInterviewSessions();

  const data = query.data;
  const loading = query.isLoading;

  const daily = useMemo(
    () =>
      (data?.days ?? []).map((d) => ({
        label: new Date(`${d.date}T00:00:00`).getDate().toString(),
        value: Math.round((d.minutes / 60) * 10) / 10,
      })),
    [data],
  );

  const solvedDaily = useMemo(
    () =>
      (data?.days ?? []).map((d) => ({
        label: new Date(`${d.date}T00:00:00`).getDate().toString(),
        value: d.dsaSolved,
      })),
    [data],
  );

  const cumulative = useMemo(() => {
    let run = 0;
    return (data?.days ?? []).map((d) => {
      run += d.minutes;
      return {
        label: new Date(`${d.date}T00:00:00`).getDate().toString(),
        value: Math.round((run / 60) * 10) / 10,
      };
    });
  }, [data]);

  const activeDays = useMemo(
    () => (data?.days ?? []).filter((d) => d.minutes > 0 || d.tasksCompleted > 0 || d.dsaSolved > 0).length,
    [data],
  );

  const hasAny = (data?.totals.studyMinutes ?? 0) > 0 || (data?.totals.tasksTotal ?? 0) > 0;

  return (
    <Page>
      <PageTitle
        index="08 / analytics"
        title={
          <>
            Study <span className="serif-em text-[var(--accent-deep)]">analytics.</span>
          </>
        }
        subtitle="Every chart below is computed from rows in your account. Change the range to compare weeks."
        actions={
          <div className="flex gap-1 border border-[var(--hair)] bg-[var(--card)] p-1">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={cn(
                  "rounded px-3 py-1.5 text-[13px] transition",
                  range === r.id
                    ? "bg-[var(--wash)] font-medium text-[var(--accent-deep)]"
                    : "text-muted hover:text-fg",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      {loading ? (
        <div className="grid grid-cols-2 gap-px border border-[var(--hair)] bg-[var(--hair)] lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-[var(--card)] p-4">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-7 w-16" />
            </div>
          ))}
        </div>
      ) : !hasAny ? (
        <div className="border border-[var(--hair)] bg-[var(--card)]">
          <EmptyState
            title="Not enough data yet"
            body="Log a study session, complete a task or solve a problem — the charts build themselves from those records."
            image
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-px border border-[var(--hair)] bg-[var(--hair)] lg:grid-cols-4">
            <StatCell
              label={`Study hours · ${range}d`}
              value={(Math.round(((data?.totals.studyMinutes ?? 0) / 60) * 10) / 10).toString()}
              sub={minutesToLabel(data?.totals.studyMinutes ?? 0)}
            />
            <StatCell label="Active days" value={`${activeDays}/${range}`} sub="days with any record" />
            <StatCell label="Tasks completed" value={String(data?.totals.tasksCompleted ?? 0)} sub={`${data?.totals.tasksRemaining ?? 0} remaining`} />
            <StatCell label="DSA solved" value={String(data?.totals.dsaSolved ?? 0)} sub={`${data?.totals.dsaTotal ?? 0} logged`} accent />
            <StatCell label="Study streak" value={`${data?.streak ?? 0}d`} sub="consecutive active days" />
            <StatCell label="Completion rate" value={`${data?.completion ?? 0}%`} sub="of all tasks" />
            <StatCell label="Interview sessions" value={String(data?.totals.interviewSessions ?? 0)} sub={`${data?.totals.answeredInterviews ?? 0} answers saved`} />
            <StatCell label="Skills tracked" value={String(data?.totals.skills ?? 0)} sub={(data?.skillLevels ?? []).map((l) => `${l.level[0]}${l.count}`).join(" · ") || "—" } />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Panel title="Daily study activity" index="01" action={<span className="micro text-muted">hours / day</span>}>
              <Bars data={daily} format={(v) => `${v}h`} />
            </Panel>

            <Panel title="Cumulative study time" index="02" action={<span className="micro text-muted">hours</span>}>
              <TrendLine data={cumulative} format={(v) => `${v}h`} />
            </Panel>

            <Panel title="DSA problems solved per day" index="03" action={<span className="micro text-muted">problems</span>}>
              {data?.totals.dsaTotal ? (
                <Bars data={solvedDaily} color="#c2410c" />
              ) : (
                <EmptyState title="No problems logged" body="Solved problems appear as daily bars once logged." />
              )}
            </Panel>

            <Panel title="Weekly consistency" index="04" action={<span className="micro text-muted">hours / week</span>}>
              {(data?.weeks.length ?? 0) > 0 ? (
                <Bars
                  data={(data?.weeks ?? []).map((w) => ({
                    label: w.week.slice(5),
                    value: Math.round((w.minutes / 60) * 10) / 10,
                  }))}
                  color="#15803d"
                  format={(v) => `${v}h`}
                />
              ) : (
                <EmptyState title="No weeks yet" body="Weekly buckets fill as sessions are logged." />
              )}
            </Panel>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Panel title="Subject progress" index="05">
              {(data?.subjects.length ?? 0) === 0 ? (
                <EmptyState title="No subject data" body="Tasks carry a subject; progress follows." />
              ) : (
                <ul className="space-y-3.5">
                  {data!.subjects.slice(0, 8).map((s) => {
                    const pct = s.total ? Math.round((s.completed / s.total) * 100) : 0;
                    return (
                      <li key={s.subject}>
                        <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
                          <span className="truncate">{s.subject}</span>
                          <span className="num text-muted">
                            {s.completed}/{s.total}
                          </span>
                        </div>
                        <ProgressBar value={pct} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="DSA difficulty" index="06">
              {data?.totals.dsaTotal ? (
                <>
                  <Donut data={data.difficulty.filter((d) => d.total > 0).map((d) => ({ name: d.difficulty, value: d.solved }))} height={160} />
                  <Legend
                    items={data.difficulty.map((d, i) => ({
                      name: d.difficulty,
                      value: `${d.solved} solved`,
                      color: ["var(--accent)", "#c2410c", "#15803d"][i],
                    }))}
                  />
                </>
              ) : (
                <EmptyState title="No DSA data" body="Difficulty distribution is drawn from your tracker." />
              )}
            </Panel>

            <Panel title="Skills by level" index="07">
              {(data?.skillLevels.length ?? 0) === 0 ? (
                <EmptyState title="No skills" body="Add skills to see the level spread." />
              ) : (
                <>
                  <Donut
                    data={data!.skillLevels.map((l) => ({ name: l.level, value: l.count }))}
                    height={160}
                  />
                  <Legend
                    items={data!.skillLevels.map((l, i) => ({
                      name: l.level,
                      value: String(l.count),
                      color: ["#9b98a9", "var(--accent)", "#15803d"][i],
                    }))}
                  />
                </>
              )}
            </Panel>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Panel title="Topic coverage" index="08">
              {(data?.topics.length ?? 0) === 0 ? (
                <EmptyState title="No topics logged" body="Topic coverage comes from your DSA records." />
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {data!.topics.slice(0, 12).map((t) => {
                    const pct = t.total ? Math.round((t.solved / t.total) * 100) : 0;
                    return (
                      <li key={t.topic}>
                        <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
                          <span className="truncate">{t.topic}</span>
                          <span className="num text-muted">{pct}%</span>
                        </div>
                        <ProgressBar value={pct} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Interview practice history" index="09">
              {(sessions.data?.sessions.length ?? 0) === 0 ? (
                <EmptyState title="No sessions" body="Practice sessions and saved answers are listed here." />
              ) : (
                <ul>
                  {sessions.data!.sessions.slice(0, 8).map((s) => (
                    <li key={s.id} className="ledger-row flex items-center justify-between gap-3 border-b border-[var(--hair)] py-2.5 last:border-0">
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px]">{s.topic}</p>
                        <p className="num text-[11.5px] text-muted">
                          {s.category === "hr" ? "HR" : "Technical"} · {s.difficulty} ·{" "}
                          {s.answerCount} answer{s.answerCount === 1 ? "" : "s"}
                        </p>
                      </div>
                      <Badge tone={s.status === "completed" ? "done" : "accent"}>
                        {s.status === "completed" ? "done" : "open"}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <p className="mt-6 text-[12px] leading-relaxed text-muted">
            Range: last {range} days. Study hours combine completed-task estimates and manually
            logged sessions; DSA and interview figures come from their own tables. No metric on
            this page is estimated or padded.
          </p>
        </>
      )}
    </Page>
  );
}
