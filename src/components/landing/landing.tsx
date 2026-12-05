"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CalendarRange,
  Check,
  ChevronDown,
  Code2,
  MessageSquareText,
  Moon,
  Sun,
  Target,
  Terminal,
  Users,
} from "lucide-react";
import { Mark } from "@/components/mark";
import { useTheme } from "@/components/providers";
import { cn } from "@/lib/format";

const NAV = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#paths", label: "Learning paths" },
  { href: "#assistant", label: "AI assistant" },
  { href: "#faq", label: "FAQ" },
];

const FEATURES = [
  {
    n: "01",
    title: "Study planner",
    icon: CalendarRange,
    body: "Tasks with subject, category, priority, due date, start and end time, estimated minutes and notes. Views for today, upcoming, all, completed, calendar and the week.",
  },
  {
    n: "02",
    title: "DSA tracker",
    icon: Code2,
    body: "Record every problem with platform, difficulty, topic, status, time taken and your approach. Distribution charts are computed from your own rows.",
  },
  {
    n: "03",
    title: "AI learning assistant",
    icon: MessageSquareText,
    body: "Seven teaching modes — beginner, step-by-step, interview answer, code walkthrough, debugging, practice questions and revision — pitched at your level.",
  },
  {
    n: "04",
    title: "Interview practice",
    icon: Users,
    body: "Technical and HR sessions, an authored question bank, saved answers and review history. AI evaluation is offered only when a provider is configured.",
  },
  {
    n: "05",
    title: "Skills matrix",
    icon: Target,
    body: "Nine core skills preloaded at Beginner with target levels and learning goals. Add your own, set proficiency, and see where the gaps are.",
  },
  {
    n: "06",
    title: "Learning resources",
    icon: Terminal,
    body: "Your own links, categorised and searchable, with completion tracking. PrepMate never invents resource URLs for you.",
  },
  {
    n: "07",
    title: "Progress analytics",
    icon: ArrowRight,
    body: "Daily study minutes, weekly consistency, subject progress, difficulty splits and streaks — every figure traced to a stored record.",
  },
  {
    n: "08",
    title: "In-app notifications",
    icon: Check,
    body: "Overdue and upcoming tasks, milestones and practice reminders, generated from your data with per-type preferences.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Set the profile",
    body: "College, degree, graduation year, target role and your current skills. Everything is editable later.",
  },
  {
    n: "02",
    title: "Plan the day",
    body: "Add three tasks with realistic durations. The Today rail shows exactly what is left.",
  },
  {
    n: "03",
    title: "Practise and log",
    body: "Solve problems, sit interview sessions, ask the assistant — each action writes a row you own.",
  },
  {
    n: "04",
    title: "Read the ledger",
    body: "Weekly review of consistency, weak topics and unfinished commitments. Adjust the plan, repeat.",
  },
];

const TRACKS = [
  {
    name: "C++",
    topics: ["Data structures", "Arrays", "Strings", "Hashing", "Binary search", "Recursion", "Trees", "Graphs", "Dynamic programming"],
  },
  {
    name: "Python",
    topics: ["Core Python", "Object-oriented programming", "File handling", "APIs", "Automation", "AI development"],
  },
  {
    name: "JavaScript",
    topics: ["Fundamentals", "ES6+", "Closures", "Promises", "async/await", "DOM", "Event loop"],
  },
  {
    name: "TypeScript",
    topics: ["Types", "Interfaces", "Generics", "Advanced types", "React with TypeScript"],
  },
  {
    name: "React",
    topics: ["Components", "Props", "State", "Hooks", "Routing", "Context", "API integration", "Performance"],
  },
  {
    name: "SQL & DBMS",
    topics: ["Queries", "Joins", "Constraints", "Keys", "Indexes", "Normalisation", "Transactions", "Window functions", "Query optimisation"],
  },
  {
    name: "Generative AI",
    topics: ["LLM fundamentals", "Prompt engineering", "Few-shot prompting", "Embeddings", "Vector databases", "RAG"],
  },
  {
    name: "AI Engineering",
    topics: ["API integration", "Model selection", "AI workflows", "Structured outputs", "Evaluation", "Security"],
  },
];

const FAQ = [
  {
    q: "Is my data shared with anyone?",
    a: "No. Every record — tasks, problems, conversations, answers — is tied to your account and scoped to your user id. One account cannot read another account's rows.",
  },
  {
    q: "Do I need an AI API key to use PrepMate AI?",
    a: "No. Planning, tracking, practice and analytics work without any AI provider. The assistant and answer evaluation return a clear configuration notice until you add server-side credentials — nothing is faked in the meantime.",
  },
  {
    q: "Does PrepMate sync with LeetCode or other platforms?",
    a: "Not automatically. You log problems yourself, which is slower but honest — there is no third-party integration pretending to fetch your submissions.",
  },
  {
    q: "Who is it built for?",
    a: "College students, engineering students and fresh graduates preparing for internships and software developer placements — especially anyone targeting frontend or AI/ML roles.",
  },
  {
    q: "Can I change my skills and target role later?",
    a: "Yes. Proficiency starts at Beginner wherever it is unknown, and both skills and target role are editable from the profile at any time.",
  },
  {
    q: "What does it cost?",
    a: "The application is self-hosted: you run the frontend and database on your own accounts, so the cost is whatever your hosting and optional AI provider charge.",
  },
];

const BENEFITS = [
  ["One workspace", "Six tools collapse into a single ruled sheet you actually open every day."],
  ["Honest numbers", "Every statistic on the dashboard is computed from rows you created."],
  ["Built-in voice", "Interview answers are saved, so improvement is something you can read, not guess."],
  ["Yours to export", "Your account can be deleted entirely, removing every record with it."],
];

function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Landing() {
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const reduce = useReducedMotion();

  return (
    <div className="min-h-screen bg-bg text-fg">
      {/* ------------------------------- nav ------------------------------- */}
      <header className="sticky top-0 z-40 border-b border-[var(--hair)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <Mark />
            <span className="text-[15px] font-semibold tracking-tight">PrepMate AI</span>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="text-[13px] text-muted transition hover:text-fg"
              >
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggle}
              aria-label="Toggle colour theme"
              className="grid h-9 w-9 place-items-center rounded-md border border-[var(--hair)] text-muted transition hover:text-fg"
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <Link
              href="/login"
              className="hidden h-9 items-center rounded-md px-3 text-[13px] text-muted transition hover:text-fg sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-[13px] font-medium text-white transition hover:bg-[var(--accent-deep)]"
            >
              Get Started
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label="Toggle menu"
              className="grid h-9 w-9 place-items-center rounded-md border border-[var(--hair)] lg:hidden"
            >
              <span className="text-lg leading-none">≡</span>
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav className="border-t border-[var(--hair)] px-5 py-3 lg:hidden" aria-label="Mobile">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                onClick={() => setMenuOpen(false)}
                className="block border-b border-[var(--hair)] py-3 text-sm text-muted last:border-0"
              >
                {n.label}
              </a>
            ))}
            <Link
              href="/login"
              className="block py-3 text-sm text-[var(--accent-deep)]"
              onClick={() => setMenuOpen(false)}
            >
              Sign in
            </Link>
          </nav>
        ) : null}
      </header>

      {/* ------------------------------ hero ------------------------------- */}
      <section className="relative overflow-hidden border-b border-[var(--hair)]">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="images/hero-desk.jpg"
            alt="An open ruled notebook, pencil and violet stamp on a birch desk"
            className="h-full w-full object-cover object-right"
            loading="eager"
          />
          <div className="absolute inset-0 bg-[linear-gradient(100deg,var(--bg)_0%,color-mix(in_srgb,var(--bg)_94%,transparent)_46%,color-mix(in_srgb,var(--bg)_55%,transparent)_100%)]" />
          <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--bg)_35%,transparent)] lg:bg-transparent" />
        </div>

        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pt-16 pb-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pt-24 lg:pb-24">
          <div>
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="micro text-[var(--accent-deep)]"
            >
              AI-powered placement preparation
            </motion.p>

            <motion.h1
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 text-[40px] leading-[1.04] font-semibold tracking-[-0.03em] sm:text-[54px] lg:text-[62px]"
            >
              Prepare Smarter. Practice Better.{" "}
              <span className="serif-em text-[var(--accent-deep)]">Get Placement Ready.</span>
            </motion.h1>

            <motion.p
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14 }}
              className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base"
            >
              Your personal AI-powered workspace to organize learning, master coding,
              practice interviews, and track your placement journey.
            </motion.p>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                href="/signup"
                className="inline-flex h-12 items-center rounded-md bg-[var(--accent)] px-6 text-[15px] font-medium text-white transition hover:bg-[var(--accent-deep)]"
              >
                Get Started
              </Link>
              <a
                href="#features"
                className="inline-flex h-12 items-center rounded-md border border-[var(--hair)] bg-[var(--card)] px-6 text-[15px] font-medium transition hover:border-[var(--accent)]"
              >
                Explore Features
              </a>
              <Link
                href="/login"
                className="inline-flex h-12 items-center px-2 text-[15px] text-muted transition hover:text-fg"
              >
                Sign in →
              </Link>
            </motion.div>

            <p className="mt-6 max-w-md text-[13px] leading-relaxed text-muted">
              No fabricated testimonials or placement counts on this page — only the product,
              described plainly.
            </p>
          </div>

          {/* route plate — the drawn line from skill to offer */}
          <div className="relative hidden lg:block">
            <div className="absolute inset-0 rounded-lg border border-[var(--hair)] bg-[var(--card)]/70 backdrop-blur-[2px]" />
            <svg
              viewBox="0 0 420 380"
              className="relative h-full w-full p-6"
              role="img"
              aria-label="Route from skill building to interview to offer"
            >
              <defs>
                <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path
                    d="M24 0H0v24"
                    fill="none"
                    stroke="var(--hair)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="420" height="380" fill="url(#grid)" opacity="0.7" />

              <motion.path
                d="M40 330 C 120 330, 110 250, 175 245 S 250 215, 265 155 S 330 120, 375 55"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={reduce ? undefined : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2.2, delay: 0.4, ease: "easeInOut" }}
              />

              {[
                { x: 40, y: 330, label: "Skills", n: "01" },
                { x: 175, y: 245, label: "DSA", n: "02" },
                { x: 265, y: 155, label: "Interview", n: "03" },
                { x: 375, y: 55, label: "Offer", n: "04" },
              ].map((p, i) => (
                <motion.g
                  key={p.label}
                  initial={reduce ? undefined : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.35, delay: 0.7 + i * 0.45 }}
                  style={{ transformOrigin: `${p.x}px ${p.y}px` }}
                >
                  <circle cx={p.x} cy={p.y} r="7" fill="var(--card)" stroke="var(--accent)" strokeWidth="2.5" />
                  <text
                    x={p.x}
                    y={p.y - 16}
                    textAnchor="middle"
                    fill="var(--fg)"
                    style={{ fontSize: 13, fontFamily: "var(--font-sans)", fontWeight: 600 }}
                  >
                    {p.label}
                  </text>
                  <text
                    x={p.x}
                    y={p.y + 26}
                    textAnchor="middle"
                    fill="var(--muted)"
                    style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: "0.1em" }}
                  >
                    {p.n}
                  </text>
                </motion.g>
              ))}
            </svg>
          </div>
        </div>
      </section>

      {/* --------------------------- intro band ---------------------------- */}
      <section className="border-b border-[var(--hair)] bg-[var(--card)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.4fr_0.6fr] lg:py-20">
          <Reveal>
            <p className="stamp-no">01 / product</p>
            <h2 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
              One sheet instead of{" "}
              <span className="serif-em text-[var(--accent-deep)]">six tabs.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="space-y-5 text-[15px] leading-relaxed text-muted">
              <p>
                Placement preparation usually lives scattered: a planner in one app, problems
                in another spreadsheet, interview notes in a notebook, resources in bookmarks,
                and no single view of whether any of it is working.
              </p>
              <p>
                PrepMate AI puts planning, DSA practice, interview rehearsal, skill tracking
                and an AI assistant in one workspace — and every figure it shows you is
                computed from records you created, so progress is something you can audit
                rather than trust.
              </p>
              <p className="text-fg">
                Built for individual students: your account, your rows, your review rhythm.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------------------------- features ---------------------------- */}
      <section id="features" className="scroll-mt-20 border-b border-[var(--hair)]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <Reveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hair)] pb-4">
              <div>
                <p className="stamp-no">02 / capabilities</p>
                <h2 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
                  Everything the placement season asks for
                </h2>
              </div>
              <p className="max-w-sm text-[13px] leading-relaxed text-muted">
                Each module writes to your own database rows. Nothing here is a static mock.
              </p>
            </div>
          </Reveal>

          <div className="grid gap-x-12 md:grid-cols-2">
            {FEATURES.map((f, i) => (
              <Reveal key={f.n} delay={(i % 2) * 0.05}>
                <div className="group flex gap-4 border-b border-[var(--hair)] py-6 transition hover:bg-[color-mix(in_srgb,var(--wash)_45%,transparent)]">
                  <span className="stamp-no pt-1">{f.n}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <f.icon size={15} className="text-[var(--accent)]" />
                      <h3 className="text-[15px] font-semibold tracking-tight">{f.title}</h3>
                    </div>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{f.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------- how it works ------------------------ */}
      <section id="how" className="scroll-mt-20 border-b border-[var(--hair)] bg-[var(--card)]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <Reveal>
            <p className="stamp-no">03 / method</p>
            <h2 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
              How it works
            </h2>
          </Reveal>

          <ol className="mt-10 grid gap-px overflow-hidden border border-[var(--hair)] bg-[var(--hair)] md:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.n} className="bg-[var(--card)]">
                <Reveal delay={i * 0.06}>
                  <div className="h-full p-6">
                    <div className="flex items-baseline justify-between">
                      <span className="num text-[28px] font-medium text-[var(--accent-deep)]">
                        {s.n}
                      </span>
                      <span className="micro text-muted">step</span>
                    </div>
                    <h3 className="mt-4 text-[15px] font-semibold tracking-tight">{s.title}</h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-muted">{s.body}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* --------------------------- learning paths ----------------------- */}
      <section id="paths" className="scroll-mt-20 border-b border-[var(--hair)]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <Reveal>
            <div className="mb-8 border-b border-[var(--hair)] pb-4">
              <p className="stamp-no">04 / curriculum</p>
              <h2 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
                Skills and learning paths
              </h2>
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
                Eight tracks seeded into every new account at Beginner proficiency, each with
                a target level and a written goal you can edit.
              </p>
            </div>
          </Reveal>

          <div className="border-t border-[var(--hair)]">
            {TRACKS.map((t, i) => (
              <Reveal key={t.name} delay={Math.min(i * 0.03, 0.2)}>
                <div className="grid gap-2 border-b border-[var(--hair)] py-5 md:grid-cols-[180px_1fr] md:gap-6">
                  <div className="flex items-baseline gap-3">
                    <span className="stamp-no">{String(i + 1).padStart(2, "0")}</span>
                    <h3 className="text-[15px] font-semibold tracking-tight">{t.name}</h3>
                  </div>
                  <div className="flex flex-wrap gap-x-2 gap-y-1.5">
                    {t.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded border border-[var(--hair)] px-2 py-1 text-[12px] text-muted"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------- dashboard preview -------------------- */}
      <section className="border-b border-[var(--hair)] bg-[var(--card)]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <Reveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hair)] pb-4">
              <div>
                <p className="stamp-no">05 / interface</p>
                <h2 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
                  The dashboard, ruled like a ledger
                </h2>
              </div>
              <span className="rounded border border-[var(--hair)] px-2 py-1 text-[11px] text-muted">
                Interface preview · illustrative layout
              </span>
            </div>
          </Reveal>

          <Reveal delay={0.06}>
            <div className="overflow-hidden rounded-lg border border-[var(--hair)] bg-[var(--bg)]">
              <div className="flex items-center justify-between border-b border-[var(--hair)] px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Mark size={22} />
                  <span className="text-[13px] font-semibold">Today · Tuesday</span>
                </div>
                <span className="micro text-muted">01 dashboard</span>
              </div>

              <div className="grid divide-y divide-[var(--hair)] md:grid-cols-4 md:divide-x md:divide-y-0">
                {[
                  ["Tasks completed", "12"],
                  ["DSA solved", "48"],
                  ["Study hours", "26.5"],
                  ["Streak", "9d"],
                ].map(([label, value]) => (
                  <div key={label} className="px-4 py-4">
                    <div className="micro text-muted">{label}</div>
                    <div className="num mt-1.5 text-2xl font-medium">{value}</div>
                  </div>
                ))}
              </div>

              <div className="grid gap-px bg-[var(--hair)] md:grid-cols-[1.4fr_1fr]">
                <div className="bg-[var(--bg)] p-4">
                  <div className="micro mb-3 text-muted">Study ledger · this week</div>
                  <div className="flex h-28 items-end gap-2">
                    {[35, 62, 48, 80, 55, 92, 40].map((h, i) => (
                      <div key={i} className="flex-1 rounded-t-[2px] bg-[var(--accent)]/75" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-7 text-center text-[10px] text-muted">
                    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                      <span key={i}>{d}</span>
                    ))}
                  </div>
                </div>
                <div className="bg-[var(--bg)] p-4">
                  <div className="micro mb-3 text-muted">Today&apos;s goals</div>
                  <ul className="space-y-2.5">
                    {[
                      ["Binary search on 3 problems", true],
                      ["Revise JavaScript event loop", true],
                      ["SQL window functions set", false],
                      ["Update resume bullet points", false],
                    ].map(([label, done]) => (
                      <li key={label as string} className="flex items-center gap-2.5 text-[13px]">
                        <span
                          className={cn(
                            "grid h-4 w-4 place-items-center rounded-[3px] border text-[9px]",
                            done
                              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                              : "border-[var(--hair)]",
                          )}
                        >
                          {done ? "✓" : ""}
                        </span>
                        <span className={done ? "text-muted line-through" : ""}>{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* --------------------------- AI assistant ------------------------- */}
      <section id="assistant" className="scroll-mt-20 border-b border-[var(--hair)]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-20">
          <Reveal>
            <div className="relative overflow-hidden rounded-lg border border-[var(--hair)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="images/assistant-plate.jpg"
                alt="Engraved violet diagram of connected nodes printed on paper"
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,color-mix(in_srgb,var(--bg)_75%,transparent)_100%)]" />
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="stamp-no">06 / assistant</p>
            <h2 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
              An assistant that knows{" "}
              <span className="serif-em text-[var(--accent-deep)]">your level.</span>
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              PrepMate AI reads your skill profile and target role, then answers in the mode
              you pick. Conversations are saved to your account, so you can return to an
              explanation the night before the interview.
            </p>

            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {[
                "Beginner explanation",
                "Step-by-step",
                "Interview answer",
                "Code explanation",
                "Debugging assistance",
                "Practice questions",
                "Concept revision",
              ].map((m) => (
                <li
                  key={m}
                  className="flex items-center gap-2 border-b border-[var(--hair)] py-2 text-[13.5px]"
                >
                  <Check size={13} className="text-[var(--accent)]" />
                  {m}
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-md border border-[var(--hair)] bg-[var(--card)] px-4 py-3.5 text-[13px] leading-relaxed text-muted">
              Server-side only: API keys never reach the browser. Without credentials the
              assistant shows a configuration notice instead of inventing an answer, and
              everything else in the app keeps working.
            </div>
          </Reveal>
        </div>
      </section>

      {/* --------------------------- benefits ----------------------------- */}
      <section className="border-b border-[var(--hair)] bg-[var(--card)]">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <Reveal>
            <p className="stamp-no">07 / outcomes</p>
            <h2 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
              Why students use it
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-px overflow-hidden border border-[var(--hair)] bg-[var(--hair)] sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map(([title, body], i) => (
              <Reveal key={title} delay={i * 0.05}>
                <div className="h-full bg-[var(--card)] p-6">
                  <span className="stamp-no">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 text-[15px] font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------- FAQ ------------------------------ */}
      <section id="faq" className="scroll-mt-20 border-b border-[var(--hair)]">
        <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 lg:py-20">
          <Reveal>
            <p className="stamp-no">08 / questions</p>
            <h2 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[30px]">
              Frequently asked questions
            </h2>
          </Reveal>

          <div className="mt-8 border-t border-[var(--hair)]">
            {FAQ.map((f, i) => (
              <div key={f.q} className="border-b border-[var(--hair)]">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left"
                >
                  <span className="flex items-baseline gap-3">
                    <span className="stamp-no">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-[15px] font-medium tracking-tight">{f.q}</span>
                  </span>
                  <ChevronDown
                    size={16}
                    className={cn(
                      "shrink-0 text-muted transition-transform duration-200",
                      openFaq === i ? "rotate-180" : "",
                    )}
                  />
                </button>
                <motion.div
                  initial={false}
                  animate={{ height: openFaq === i ? "auto" : 0, opacity: openFaq === i ? 1 : 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <p className="pb-5 pl-9 text-[14px] leading-relaxed text-muted">{f.a}</p>
                </motion.div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ CTA ------------------------------- */}
      <section className="border-b border-[var(--hair)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-20">
          <div>
            <h2 className="text-[28px] font-semibold tracking-tight sm:text-[34px]">
              Open the ledger.{" "}
              <span className="serif-em text-[var(--accent-deep)]">Start the streak.</span>
            </h2>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted">
              Create an account, set your profile in a minute, and plan tomorrow before you
              close the tab.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center rounded-md bg-[var(--accent)] px-6 text-[15px] font-medium text-white transition hover:bg-[var(--accent-deep)]"
            >
              Get Started
            </Link>
            <Link
              href="/login"
              className="inline-flex h-12 items-center rounded-md border border-[var(--hair)] px-6 text-[15px] font-medium transition hover:border-[var(--accent)]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------ footer ---------------------------- */}
      <footer className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <Mark />
              <span className="text-[15px] font-semibold tracking-tight">PrepMate AI</span>
            </div>
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-muted">
              Your Personal AI-Powered Placement Preparation Partner.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-[13px] sm:grid-cols-3">
            <div className="space-y-2">
              <p className="micro text-muted">Product</p>
              <a href="#features" className="block text-muted hover:text-fg">Features</a>
              <a href="#how" className="block text-muted hover:text-fg">How it works</a>
              <a href="#paths" className="block text-muted hover:text-fg">Learning paths</a>
            </div>
            <div className="space-y-2">
              <p className="micro text-muted">Account</p>
              <Link href="/signup" className="block text-muted hover:text-fg">Get started</Link>
              <Link href="/login" className="block text-muted hover:text-fg">Sign in</Link>
              <Link href="/forgot-password" className="block text-muted hover:text-fg">Reset password</Link>
            </div>
            <div className="space-y-2">
              <p className="micro text-muted">Resources</p>
              <a href="#assistant" className="block text-muted hover:text-fg">AI assistant</a>
              <a href="#faq" className="block text-muted hover:text-fg">FAQ</a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hair)] pt-5 text-[12px] text-muted">
          <span>© {new Date().getFullYear()} PrepMate AI</span>
          <span className="num">Built for students · data stays in your account</span>
        </div>
      </footer>
    </div>
  );
}
