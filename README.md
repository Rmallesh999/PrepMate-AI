# PrepMate AI

**Your Personal AI-Powered Placement Preparation Partner.**
A production-oriented workspace for college students preparing for internships and
software developer placements: study planning, DSA tracking, interview practice,
skill management, learning resources, analytics, in-app notifications and an AI
learning assistant — all backed by a real database and real authentication.

---

## 1. What is in this repository

| Area | Implementation |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, custom design tokens in `src/app/globals.css` |
| Database | PostgreSQL via Drizzle ORM (`src/db/schema.ts`) |
| Auth | Email + password, scrypt hashing, hashed session cookie (`src/lib/auth.ts`) |
| Validation | Zod schemas in `src/schemas/index.ts` (shared by client forms and APIs) |
| Data fetching | TanStack Query (`src/hooks/queries.ts`) over typed route handlers |
| Charts | Recharts, styled from the design tokens |
| Motion | Framer Motion |
| AI | Server-side interchangeable provider (`src/lib/ai.ts`) |

### Feature map

- **Landing page** — nav, hero, product intro, features, how it works, learning
  paths, dashboard preview, AI assistant, benefits, FAQ, footer. No fabricated
  testimonials, user counts, placement statistics or company partnerships.
- **Auth** — signup, **password login and passwordless "Continue with email"**
  (single-use 15-minute sign-in link), logout, forgot/reset password, session
  persistence, protected routes, onboarding (name, college, degree, graduation
  year, target role, skills, daily availability — skippable).
- **Dashboard** — greeting, target date and rotating line, real statistics,
  weekly/monthly charts, subject progress, DSA difficulty split, goal completion,
  today's goals with quick add, upcoming schedule, recent activity, empty states.
- **Study planner** — full CRUD, Today / Upcoming / All / Completed / Calendar /
  Week views, search, subject + priority filters, three sort orders, analytics
  strip (completion %, total study time, daily productivity, weekly consistency).
- **DSA tracker** — CRUD across LeetCode / CodeChef / HackerRank / GeeksforGeeks /
  Codeforces / Other, 19 topics, three difficulties, statuses, time, approach,
  notes; totals, distributions, weekly solving, streak, topic coverage. No
  automatic platform sync is claimed.
- **AI assistant** — conversation list, titles, delete, copy, markdown + syntax
  highlight, seven teaching modes, level selector, server-side provider calls,
  rate limiting, conversation persistence, honest `not_configured` state.
- **Interview practice** — technical + HR categories, authored question bank,
  sessions, saved answers, review history, optional AI evaluation clearly
  labelled as AI feedback.
- **Skills** — nine preloaded core skills at `Beginner`, proficiency/target/notes/
  goals, distribution chart, gap analysis, recommendations (no guarantees claimed).
- **Resources** — user-saved links, categories, search, completion tracking.
  Resource URLs are never invented by the app.
- **Analytics** — 7/30/90-day ranges over study, tasks, DSA, skills, interviews.
- **Notifications** — generated from real overdue/upcoming tasks and milestones,
  mark read / delete / regenerate, per-type preferences (in-app only).
- **Settings** — profile editing, theme, notification preferences, password
  change, JSON data export, account deletion, sign out.

---

## 2. Local setup

```bash
# 1. dependencies
npm install

# 2. environment
cp .env.example .env
#    then edit DATABASE_URL (and optionally the AI + auth variables)

# 3. create the tables
npx drizzle-kit push            # uses drizzle.config.json
#    or apply the Supabase-compatible SQL:
#    psql "$DATABASE_URL" -f supabase/migrations/0001_init.sql

# 4. run
npm run dev                     # http://localhost:3000
```

Create an account from the landing page → **Get Started**. The signup seeds your
profile and the nine confirmed core skills at `Beginner`.

### Environment variables

See [`.env.example`](.env.example).

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `GOOGLE_CLIENT_ID` | no | Google Cloud OAuth 2.0 Web Client ID (server-side) |
| `GOOGLE_CLIENT_SECRET` | no | Google Cloud OAuth 2.0 Web Client Secret (server-side) |
| `APP_URL` | no | Optional canonical origin override (e.g. `https://your-domain.com`) |
| `GOOGLE_REDIRECT_URI` | no | Optional explicit OAuth callback override |
| `REQUIRE_EMAIL_VERIFICATION` | no | `true` blocks sign-in until the email is verified |
| `EMAIL_TRANSPORT` | no | unset → magic links, reset and verification tokens are returned in the API response and the UI says so; set it once SMTP/Resend/Postmark is wired and the UI switches to "check your inbox" |
| `AI_PROVIDER` | no | `openai`, `openai-compatible` or `anthropic` |
| `AI_API_KEY` | no | server-side key; enables assistant + answer evaluation |
| `AI_MODEL` | no | model id (defaults per provider) |
| `AI_BASE_URL` | no | override for proxies / compatible endpoints |

**No AI credentials → no fake AI.** The assistant stores your message and returns
a structured configuration notice; every other module keeps working.

### Google OAuth setup (Google Cloud Console)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create a project.
2. Go to **APIs & Services → OAuth consent screen** (or **Google Auth Platform → Branding / Audience**):
   - Choose **External** (or **Internal** for a Google Workspace org).
   - Fill in App name (`PrepMate AI`), User support email, and Developer contact email.
   - Add the non-sensitive scopes `openid`, `email`, and `profile`.
   - While Publishing status is **Testing**, add your Google account(s) under **Test users**.
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins**:
     - Local: `http://localhost:3000`
     - Production: `https://your-domain.com`
   - **Authorized redirect URIs**:
     - Local: `http://localhost:3000/api/auth/google/callback`
     - Production: `https://your-domain.com/api/auth/google/callback`
4. Copy the generated **Client ID** and **Client Secret** into `.env`:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   ```
5. Restart `npm run dev` (or redeploy) after updating `.env`. Only Google accounts with `email_verified === true` are accepted; unverified accounts are rejected.

---

## 3. Architecture

```
src/
  app/
    page.tsx                 public landing page
    (auth)/                  login, signup, forgot/reset password
    onboarding/              new-account setup (server-guarded)
    app/                     authenticated workspace (server-guarded layout)
      page.tsx               dashboard
      planner|dsa|assistant|interview|skills|resources|analytics|notifications|settings
    api/                     route handlers (auth, account, tasks, dsa, skills,
                             resources, notifications, analytics, interview, ai)
  components/                UI primitives, shell, landing, markdown, toasts
  hooks/queries.ts           TanStack Query hooks + response types
  lib/                       auth, ai provider, rate limit, constants, formatting
  schemas/                   Zod schemas shared by forms and APIs
  db/                        Drizzle client + schema
supabase/migrations/         Supabase/PostgreSQL DDL with RLS policies
```

**Request flow:** browser → typed `api()` helper → route handler → `requireUser()`
(session cookie → hashed token lookup) → Zod validation → Drizzle query scoped to
`user_id` → JSON response → TanStack Query cache.

**Security posture**

- Passwords hashed with `scrypt` (salted, timing-safe comparison); never stored
  or logged in plaintext.
- Session tokens are random 32-byte values stored only as SHA-256 hashes, with an
  expiry and cascade delete on the user row.
- Every private query is scoped by the authenticated user id; there is no
  `service-role` key and no secret in client code (only `NEXT_PUBLIC_*` would be
  exposed, and none are used).
- Zod validation on every write endpoint; safe, generic error messages server-side.
- In-memory rate limiting on signup, login, password reset, chat and evaluation.
  **Limitation:** the limiter is per process — swap `src/lib/rate-limit.ts` for a
  Redis/Postgres limiter when running multiple instances.
- RLS policies for a Supabase deployment are provided in
  `supabase/migrations/0001_init.sql`.

---

## 4. Deployment (not yet performed)

No deployment has been performed from this repository — follow these steps and
verify them yourself before claiming the app is live.

### Frontend + API (Vercel)

1. Push the repository to GitHub (`.env` and `.env.*` are git-ignored).
2. Import the repo in Vercel → framework **Next.js** → build `npm run build`,
   start `npm run start` (Vercel does this automatically).
3. Add the environment variables from `.env.example` in Vercel → Settings →
   Environment Variables (Production + Preview).
4. Set `DATABASE_URL` to a Postgres URL (Supabase, Neon or Vercel Postgres).
5. Run `npx drizzle-kit push` (or apply the SQL migration) against that database.

### Backend (Supabase)

1. Create a Supabase project → SQL Editor → run
   `supabase/migrations/0001_init.sql`.
2. Enable Email auth if you want Supabase-managed users; otherwise keep the
   application's own session layer (default) and point `DATABASE_URL` at the
   project.
3. If you enable `REQUIRE_EMAIL_VERIFICATION=true`, configure an SMTP provider
   (Supabase Auth → SMTP settings, or Resend/Postmark) and have the signup flow
   send `verification_token`; the same applies to `reset_token`.

### GitHub

```bash
git init
git add .
git commit -m "PrepMate AI"
git remote add origin <your-repo-url>
git push -u origin main
```

`.env` is ignored — only `.env.example` is committed.

---

## 5. Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | development server |
| `npm run build` | production build |
| `npm run start` | serve the production build |
| `npm exec tsc -- --noEmit` | type check |
| `npx next typegen` | regenerate route types |
| `npx drizzle-kit push` | sync `src/db/schema.ts` to the database |
| `npm run lint` | ESLint |

---

## 6. Honest limitations

- **No email delivery** is configured in this environment, so verification,
  reset and **"Continue with email" magic-link** tokens are surfaced in the API
  response and the login screen offers the link directly instead of pretending an
  email was sent. Wire an SMTP/transactional provider and set
  `EMAIL_TRANSPORT=smtp` before enabling `REQUIRE_EMAIL_VERIFICATION=true` or
  exposing passwordless sign-in in production. Magic-link endpoints are rate
  limited (8 requests/minute/IP), tokens are single-use with a 15-minute expiry,
  and requesting a link never reveals whether an address exists.
- **No AI key** is bundled. The assistant and answer evaluation are fully
  implemented and return a configuration notice until you add one.
- **No platform sync** with LeetCode or similar — problems are logged manually.
- **No browser push / email notifications** — notifications are in-app only.
- **Rate limiting is per instance** (in-memory).
- **Hosting is prepared, not performed.** Deployment instructions above have not
  been executed as part of this build.
