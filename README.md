# KitePrep — the online 11+ school

KitePrep is a website and installable app (PWA) that works like a school, but online, for the UK 11+ entrance exams. It covers **English, maths, verbal reasoning and non-verbal reasoning** for grammar schools, independent schools and scholarships.

- **Website:** `index.html` covers how it works, the exam boards, the syllabus, competitor comparison, pricing and FAQ.
- **App:** `app.html` has separate **parent** and **pupil** dashboards. On phones and tablets it installs from the browser ("Add to Home Screen") and works offline.

## Run it

```bash
npm start                 # http://localhost:8080 — website, app, API and SQLite database (Node 22.13+, no installs)
npm test                  # question generators, diagrams, 42 learner-model checks, 52 whiteboard checks, 90 API/billing/AI checks (fake Stripe & Claude)
node tests/e2e/whiteboard.e2e.cjs   # optional browser test of the whiteboard and Pip's challenge (needs Playwright + Chromium)
npm run stripe:setup      # create/update Stripe products & prices from assets/js/pricing.js
```

Payments use Stripe. Set `STRIPE_SECRET_KEY` (and `STRIPE_WEBHOOK_SECRET` for webhooks). See [`docs/DEPLOY.md`](docs/DEPLOY.md) for the full set-up and go-live checklist.

Without the server (static hosting or the preview link), the app falls back to a **local demo mode** that stores everything in the browser and simulates payments. Click **"Explore the demo family"** to load a parent (password `demo-password`) with two children: Maya (Year 5, Kent Test, PIN `1234`) and Leo (Year 4, All-Rounder).

## What's in it

| Area | Features |
|---|---|
| Exams | Kent Test, Bucks STT, GL (other areas), CEM-style/Cambridge, CSSE (Essex), Sutton SET, FSCE, ISEB Common Pre-Test, independent own papers & scholarships. Schools are mapped to exams; several targets are merged into one profile. **No schools chosen → All-Rounder plan.** |
| Reading corner | **Books of the month** for Years 2–3, 4–5 and 6 (well-known titles chosen for vocabulary), a monthly word challenge, the child's own **reading log** (status, page, rating, summary, favourite line), **new words** (meaning + own sentence) in a word bank with practice, and **things I learned** notes; parents see it all, can suggest books, and get advice on building vocabulary. |
| Times tables | **Year 4 multiplication tables check** practice in the real format (3 practice questions, 25 questions, 6 seconds each, on-screen number pad), a trainer for the weakest facts, a table-by-table heat map, and the parent view. |
| Key dates | Per child, by exam/area: 11+ registration opening/closing, test days, results, the secondary application deadline (31 Oct), offer day, SATs week and the times tables check. Parents confirm dates, tick off deadlines and add them to their calendar (.ics); a "Coming up" card on the dashboard and **email reminders** 3 weeks and 3 days before deadlines. |
| Year 6 SATs | **KS2 SATs track**: SATs exam profile (maths + English), arithmetic and grammar-terms (GPS) topics, SATs-format mock papers, **scaled scores 80–120** (100 = expected standard), a plan counting down to SATs week in May, a one-click switch from the 11+ to SATs after September, and a SATs section on the website. Demo child: Zara (Year 6). |
| Syllabus | 48 topics (14 maths, 10 English, 14 VR, 10 NVR), covering all 61 skills on the 11+ syllabus checklist. Each topic is ticked when mastered and shows accuracy, average speed against exam pace, performance score, medal and completion date. See [`docs/SYLLABUS.md`](docs/SYLLABUS.md). |
| Learning outcomes | LO1 *Secure the core* and LO2 *Reason under exam conditions*, shown to parents with measurable targets. |
| School day | Daily timetable (registration, 3 lessons, break, homework, assembly), streaks, houses and the House Cup. |
| Emails & admin | Welcome email at sign-up; **end-of-day-1 email** (results, gaps, a home tip, tomorrow); readiness report email; monthly reports. **Admin dashboard** (`#/admin`, for `ADMIN_EMAILS`): sign-ups, trial funnel, conversion, revenue, active pupils, readiness levels, AI cost, email log, families to contact, plus a new-sign-up alert and an 8am daily summary. When a trial ends, the pupil area locks but parents keep every report. Social media kit: [`docs/SOCIAL.md`](docs/SOCIAL.md). Growth ideas: [`docs/OPPORTUNITIES.md`](docs/OPPORTUNITIES.md). |
| Free trial | **3 days.** Day 1: check-up and first lessons. Day 2: lessons and practice. Day 3: revision and a 25-minute **readiness test** with confidence ratings. The **readiness report** (in the app and emailed) covers ability against the year standard, confidence calibration, how the child learns best (observed, not fixed "learning styles"), consistency, commitment, attitude to learning, predicted score, **5 readiness levels** (Exam ready, On track, Within reach, Achievable with commitment, Foundations first), **4 effort levels** with predicted scores for each, and a journey plan to the exam. Engine: `assets/js/trial.js`. |
| Lessons | **Pip and friends** (assets/js/crew.js): Pip is the guide, and each subject has its own child tutor in that subject's colour (Amara for maths, Kai for English, Aisha for verbal reasoning, Rosa for non-verbal reasoning), each with a matching device voice. They give each lesson under 6 minutes: chalkboard scenes, pop-ups, confetti, captions, and a warm voice via Web Speech, with speed control. |
| Mistakes | Every wrong answer gets a **written step-by-step explanation** and an **animated video** of Pip solving that exact question from the foundations up. |
| Diagrams | 31 teaching diagram types (shapes and compound shapes split into parts, bar models, fraction bars, hundred squares, number lines, timelines, balances, function machines, Venn diagrams, bar charts…) drawn **step by step** in Pip's videos and shown beside every written method. Compound L-shapes are taught as *split into rectangles A and B → find each area → add*. |
| Whiteboard | Interactive whiteboard (pen with stylus pressure, highlighter, eraser, shapes, text with maths symbols, undo/redo, pages, squared/graph/lined paper, zoom and pan, pictures and **PDF worksheets** to annotate, autosave, PNG/PDF export) with lesson history. Each lesson ends with **Pip's challenge**: pupils work it out on the whiteboard and press *Check my working*. Claude reads the working, spots misconceptions and gives hints (never the answer), and pupils can correct anything it misreads. See [`docs/WHITEBOARD.md`](docs/WHITEBOARD.md). |
| Homework | Auto-set from weakest topics, or set by a parent. Each has a deadline (7pm) and a time limit, with status: Due, Overdue, On time or Late. |
| Mocks | Timed, exam-format mocks with no feedback until the end, then full review. Shows an estimated standardised score and percentile. |
| Rewards | Coins (+speed bonus), badges, avatar shop, house points, parent-set real-world reward goals. |
| Certificates | Topic, subject, mock and homework certificates, printable or saved as PDF. |
| Parents | Family overview, per-child report (overview, syllabus, **cohort comparison**, homework, mocks, rewards, certificates, settings), teacher's comment, parental gate. |
| Billing | Solo or Family plan, monthly or yearly; **extra siblings** at extra cost; add-ons (live tutor, writing marking, mock packs, interview & scholarship prep, workbooks, parent call). Payment by card, Apple Pay, Google Pay, PayPal, Direct Debit or Klarna, with invoices and two-click cancel. |

## Personalised learning engine

KitePrep keeps a model of what each child knows (`assets/js/learner.js`) and uses it to decide what they learn next.

| Feature | How it works |
|---|---|
| **Goal: 11+ ready by the end of Year 5** | Whatever year a child starts in (from Year 2) and whatever level they start at, the plan works towards the 11+ exam standard in every topic by 31 July of Year 5, or by the exam date if that comes first. Levels climb on the way: Foundation (Years 2–3), then Year 4, then the 11+ standard from Year 5. |
| **Daily routine** | 30–45 minutes of lessons (two or three 15-minute sessions from the plan), an optional break, then 15 minutes of revision: mixed questions on that day's topics to help them stick. |
| **Full breakdowns** | Clicking any explained figure (or tapping it twice on a phone) opens a full breakdown page. These cover the readiness calculation per subject and topic, predicted score steps, trend and projection, a streak calendar, a coins and house-points ledger, year-group levels by topic, each topic answer by answer (with mastery after each), subject tables, activity by day, percentiles by topic, and the learning profile. |
| **Houses** | Each child belongs to a house (🔥 Ember, 🌊 Tide, 🌳 Grove or ⛰️ Summit), clearly labelled with a short explanation. The weekly House Race is designed to stay friendly. Houses are compared by **average points per pupil**, so size doesn't matter, and the race starts fresh every Monday. Lower places show as "climbing", with a small reachable next step ("just 2 more points each"). The house page adds personal "ways to help your house", a whole-school Together goal, and weekly awards for improvement and taking part. In **Your say**, children say how they feel about their house: a mood, statements such as "the race feels unfair" and a note. Their parent sees this, and children (or parents) can hide the race to focus on their own progress. |
| **Monthly reports** | Each child gets a monthly summary: key figures, **what went well**, **areas to work on** (each with what helps), subject progress, focus for next month and progress towards the goal. It's shown in the parent dashboard (Monthly reports tab, with past months) and **emailed to the parent on the 1st of each month** (server + Resend). An AI coach's summary is added when Claude is configured. Parents can email any report to themselves or switch the emails off. |
| **Voice** | Pip's animated videos speak with a child-pitched voice, using the device's built-in speech, with captions. If no sound can play, a clear message appears and captions switch on. Pupils are **greeted by name** with a spoken message when they open their dashboard (once a day automatically, replay any time, can be turned off). |
| **Homework history** | The pupil's homework diary, timetable rows and learning-path items are all clickable. The homework page filters To do, Overdue, Done on time and Done late. Each homework has its own page: what was set, by whom, due date, time limit, and once handed in, the score, time taken and a question-by-question review. Parents can open the same details from the Homework tab. |
 Difficulty levels map to standards on the way to the 11+: Foundation (Years 2–3), Year 4, and the 11+ exam standard (Year 5 onwards). Each child is taught and tested **at their own year's standard and above**. The year group comes from the date of birth when one is given, and moves up each September. |
| **Catch-up route** | If the check-up finds a topic below the year standard (wrong at year level, right one level down), that topic starts one level lower. Its mastery is capped below "confident", and it goes first in the plan ("Catch-up & foundations") with extra sessions. It steps up automatically once answers at the higher level are reliable (70%+ of the last 6), with the aim of reaching the year standard and going beyond it. |
| **Explained numbers** | Hover over (or tap, or tab to) any figure, such as exam ready, predicted score, trend, accuracy, mastery, confidence, speed, percentile, streak, coins, house points, year group or plan totals, to see what it means and exactly how it was calculated from the child's own data (`assets/js/explain.js`). |
| **Diagnostic check-up** | Two questions per topic in each exam subject, starting at the child's year standard. The second adapts: one level harder after a right answer, one level easier after a wrong one. Children rate how sure they feel. Results set the starting point, list strengths and gaps per subject, and become the baseline for measuring improvement. It can be retaken after 4 weeks. |
| **Mastery tracking** | Bayesian Knowledge Tracing per topic **and per subtopic** (e.g. *Rounding decimals*, *Inference*). It weighs difficulty level, hints used and speed. One slip never wipes out progress. |
| **Stages** | Not started → Knowledge gap → Improving → Confident → **Mastered**. Mastery is confirmed by a 5-question mastery check (4/5, no hints), then kept fresh with spaced reviews at 3, 7, 15 and 33+ days. |
| **What a child doesn't understand** | Wrong answers are matched to known **misconceptions** (e.g. *"Rounds the wrong way"*, *"Confuses rotation with reflection"*). Repeated ones trigger a "fix it" lesson: Pip's animated explanation of that mix-up, followed by guided practice. |
| **Root causes** | A prerequisite map (e.g. fractions → percentages → ratio) means a gap is fixed at its source first. |
| **Learning path** | Ranked next steps, each with a reason: finish the check-up, fix a misconception, learn (Pip lesson → guided practice), practise a weak skill, take a mastery check, review, or stretch. It updates after every answer. |
| **Hints** | Up to three progressive hints per question that never reveal the answer: a strategy, the next step, then crossing out two wrong options. Hints are offered automatically when a question looks hard (time over target, or a gap topic). With an API key, an **AI hint from Pip** (Claude) asks a Socratic question and is checked so it never contains the answer. |
| **Study planner** | Builds a week-by-week plan to the exam date from the days and minutes you choose: foundations (gaps, prerequisites first) → build & strengthen (mastery checks) → exam technique (timed practice, weekly mocks) → final revision. Subjects are interleaved within days, spaced reviews are kept up, and you're warned if the time isn't enough. It rebuilds every 3 days from the latest data. The child's daily timetable comes from it. With an API key, Claude explains the plan to parents. |
| **Parent insights** | Exam readiness, predicted standardised score and progress chart projected to the exam date (on track or not), mastery by subject, improvement since the check-up, strengths and weaknesses, skill-level knowledge gaps with root causes, misconceptions, learning profile (pace, speed vs exam pace, routine and best time of day, hint independence, confidence calibration), next steps, homework and activity. With an API key, there's an AI-written coach summary with actions for home. |

AI features use Claude (`claude-opus-5-5`) through the official Anthropic SDK with server-side refusal fallbacks enabled. They are switched on by setting `ANTHROPIC_API_KEY`, and only anonymous learning statistics or the question text are sent, never names. Everything else works without AI.

Competitor research (Atom Learning, IXL, Synthesis) and how it shaped the design: [`docs/RESEARCH.md`](docs/RESEARCH.md).

## Architecture

```
index.html, app.html        website + app shell
assets/js/gen/*.js          question generators with worked explanations (pure, tested in Node)
assets/js/data/             exams, schools, learning outcomes, syllabus registry
assets/js/store.js          accounts, progress analytics, cohort model, homework, rewards, billing
assets/js/session.js        practice / homework / mock runner
assets/js/tutor.js          Pip: animated video builder + player
assets/js/diagrams.js       staged teaching diagrams (SVG, pure, tested in Node)
assets/js/whiteboard/       independent whiteboard module: model (ops, undo), render, board UI, storage, PDF, export, modes
assets/js/boards.js         whiteboard pages: lesson history, Pip's challenge + Check my working, parent view
assets/js/kid.js, parent.js dashboards
server/                     API, SQLite database (db.js), Stripe client + webhooks (stripe.js)
scripts/stripe-setup.js     creates Stripe products/prices/portal from pricing.js
assets/js/pricing.js        prices shared by site, app and server
sw.js, manifest.webmanifest offline PWA
```

## Production status

| Area | Status |
|---|---|
| Accounts & database | **Done.** SQLite on the server; scrypt passwords; HttpOnly session cookies; CSRF header check; login throttling; families can only see their own children. |
| Payments | **Done.** Stripe Checkout (subscriptions, trials, siblings, add-ons, one-off extras), plan changes with proration, cancel/resume, customer portal, signed webhooks, invoices. Tested against Stripe test mode. |
| Cohort comparison | **Live** from real answers once a topic has 20+ pupils in the same year and exam. Until then the live service shows no comparison rather than made-up figures (the demo shows modelled data, labelled). |
| Predictions | Shown as **ranges** with a confidence level, never one exact score, until they can be checked against real exam results. |
| Whiteboard | **Phase 1 done** (see [`docs/WHITEBOARD.md`](docs/WHITEBOARD.md)). Planned: MathLive/KaTeX equations, real-time collaboration, live tutoring and video, tutor accounts and classrooms, and tldraw (needs a commercial licence). Handwriting checking needs `ANTHROPIC_API_KEY`; without it a practice checker marks the typed answer. |
| Pip's voice | Uses the device's text-to-speech. For a consistent child voice, record or license one and pre-render lesson audio. |
| App stores | Installs as a PWA today. For App Store / Google Play, wrap with Capacitor. |
| Accounts & your data | **Done.** Email confirmation (child reports only go to a confirmed address), forgotten-password reset links, change password, download-my-data, delete account, automatic retention rules. |
| Legal | **Drafted.** `privacy.html` and `terms.html` (with refunds), linked at sign-up and in the footer. Needs company details in `brand.js` and a solicitor's review. |
| Operations | Nightly database backups, compressed static files, an error log on the admin dashboard, and CI (`.github/workflows/ci.yml`). |
| Question library | **Done.** Admin → Question library (`#/admin/library`): browse every topic's questions with worked solutions; add, edit, copy, retire or delete your own; import and export as a spreadsheet (CSV, with a template). Live questions are mixed into pupils' practice for their topic and level and count in the learner model like any other question. |
| Free tools & guides | **Done.** `check.html`: free readiness check (12 adaptive questions matched to Years 3–5 and the target test, results with worked solutions and next steps, optional emailed report with consent). `try.html`: practice questions, a lesson from Pip and word games with no sign-up. `guides/`: 8 parent guides generated from the app's own exam, date and school data (`npm run pages` rebuilds them). |
| Kite Club Studio | **Done.** `skills.html`: the 11+ Foundation Assessment Check for children starting Year 3, 4 or 5 (maths and English, timed parts with spoken start / one minute left / time's up cues, new questions every attempt). Anyone can take a check; parents log in to save the report to their account (until then a finished report is kept in the browser and moved into the account at login). Reports are saved (`skill_reports` table, `api/skills/reports`) and rebuilt in the browser from the seed and answers. On the static preview, with no server, reports are kept in the browser and the page says so. The same spoken cues run in every timed session in the members' area (`assets/js/cues.js`). Uses the device's text-to-speech. |
| Vocabulary builder | **Done.** 150 words for Years 3–4, 5 and 6 with meanings, examples, synonyms and opposites; word of the day, spaced-repetition flash cards and four games that never offer two right answers. In the pupil app under Word games (coins for correct answers). |
| Launch plan | See [`docs/LAUNCH_PLAN.md`](docs/LAUNCH_PLAN.md). |
