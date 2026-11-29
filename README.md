# Studywise — the online 11+ school

Studywise is a website and installable app (PWA) that works like a school, but online, for the UK 11+ entrance exams. It covers **English, maths, verbal reasoning and non-verbal reasoning** for grammar schools, independent schools and scholarships.

- **Website:** `index.html` covers how it works, the exam boards, the syllabus, competitor comparison, pricing and FAQ.
- **App:** `app.html` has separate **parent** and **pupil** dashboards. On phones and tablets it installs from the browser ("Add to Home Screen") and works offline.

## Run it

```bash
npm start            # http://localhost:8080 (zero dependencies, Node 18+)
npm test             # fuzz-tests all 38 question generators (14,800 questions)
```

Or serve the folder with any static host (GitHub Pages, Netlify, S3). Click **"Explore the demo family"** to load a parent (password `demo-password`) with two children: Maya (Year 5, Kent Test, PIN `1234`) and Leo (Year 4, All-Rounder).

## What's in it

| Area | Features |
|---|---|
| Exams | Kent Test, Bucks STT, GL (other areas), CEM-style/Cambridge, CSSE (Essex), Sutton SET, FSCE, ISEB Common Pre-Test, independent own papers & scholarships. Schools are mapped to exams; several targets are merged into one profile. **No schools chosen → All-Rounder plan.** |
| Syllabus | 38 topics (12 maths, 9 English, 10 VR, 7 NVR). Each topic is ticked when mastered and shows accuracy, average speed against exam pace, performance score, medal and completion date. See [`docs/SYLLABUS.md`](docs/SYLLABUS.md). |
| Learning outcomes | LO1 *Secure the core* and LO2 *Reason under exam conditions*, shown to parents with measurable targets. |
| School day | Daily timetable (registration, 3 lessons, break, homework, assembly), streaks, houses and the House Cup. |
| Lessons | **Pip**, an animated child tutor, gives each lesson under 6 minutes: chalkboard scenes, pop-ups, confetti, captions, and a child-pitched voice via Web Speech, with speed control. |
| Mistakes | Every wrong answer gets a **written step-by-step explanation** and an **animated video** of Pip solving that exact question from the foundations up. |
| Homework | Auto-set from weakest topics, or set by a parent. Each has a deadline (7pm) and a time limit, with status: Due, Overdue, On time or Late. |
| Mocks | Timed, exam-format mocks with no feedback until the end, then full review. Shows an estimated standardised score and percentile. |
| Rewards | Coins (+speed bonus), badges, avatar shop, house points, parent-set real-world reward goals. |
| Certificates | Topic, subject, mock and homework certificates, printable or saved as PDF. |
| Parents | Family overview, per-child report (overview, syllabus, **cohort comparison**, homework, mocks, rewards, certificates, settings), teacher's comment, parental gate. |
| Billing | Solo or Family plan, monthly or yearly; **extra siblings** at extra cost; add-ons (live tutor, writing marking, mock packs, interview & scholarship prep, workbooks, parent call). Payment by card, Apple Pay, Google Pay, PayPal, Direct Debit or Klarna, with invoices and two-click cancel. |

Competitor research (Atom Learning, IXL, Synthesis) and how it shaped the design: [`docs/RESEARCH.md`](docs/RESEARCH.md).

## Architecture

```
index.html, app.html        website + app shell
assets/js/gen/*.js          question generators with worked explanations (pure, tested in Node)
assets/js/data/             exams, schools, learning outcomes, syllabus registry
assets/js/store.js          accounts, progress analytics, cohort model, homework, rewards, billing
assets/js/session.js        practice / homework / mock runner
assets/js/tutor.js          Pip: animated video builder + player
assets/js/kid.js, parent.js dashboards
server/server.js            static server + optional Stripe Checkout endpoint
sw.js, manifest.webmanifest offline PWA
```

## Going to production

These parts run in **demo mode** today and need a backend before launch:

1. **Accounts and data.** Everything is stored in the browser (`localStorage`). Replace `load()`/`persist()` in `store.js` with an API and database (for example Postgres or Supabase) so progress syncs across devices.
2. **Payments.** Set `STRIPE_SECRET_KEY` and `STRIPE_PRICE_<SOLO|FAMILY|SIBLING>_<MONTHLY|YEARLY>` and `server/server.js` creates real Stripe Checkout sessions (Apple Pay, Google Pay, PayPal, Bacs Direct Debit and Klarna are enabled in the Stripe dashboard). Add a Stripe webhook to mark subscriptions active.
3. **Cohort comparison.** `cohort()` currently models each year group and exam cohort deterministically. Replace it with aggregates of real anonymised results once there are users.
4. **Pip's voice.** This uses the device's built-in text-to-speech with a raised pitch. For a consistent real child voice, record a voice actor or use a licensed child-voice TTS and pre-render the audio per lesson.
5. **App stores.** The PWA installs from the browser today. To list in the App Store or Google Play, wrap it with Capacitor (`npx cap init`, `npx cap add ios android`).
6. **Safeguarding and GDPR.** Add a privacy policy, a data-processing agreement, and age-appropriate design code compliance before handling real children's data.
