# Opportunities for Studywise

Ideas beyond what has been asked for so far, ranked by value against effort. "Built on" names the existing parts of the platform each idea reuses.

## Quick wins (days, not weeks)

| # | Opportunity | Why it matters | Built on |
|---|---|---|---|
| 1 | ✅ **Built.** **Year 4 Multiplication Tables Check (MTC)** practice: 25 questions, 6 seconds each, exactly like the statutory June test | Every Year 4 child in England sits it, so parents of 8-year-olds are searching for it. It brings families in two years before the 11+. | Session runner (timed mode), maths generators |
| 2 | ✅ **Built.** **Key dates and deadline reminders by area**: 11+ registration closes in the summer of Year 5 (Kent registration is usually June–July), plus test dates, results day, the secondary application deadline (31 October) and SATs week | Missed registration deadlines are a real, painful parent problem. Reminders build trust and bring parents back. | Lifecycle emails, exams data |
| 3 | **Free 10-minute readiness check** without an account, then "email me the full report" | The best lead-magnet in this market. It turns website visitors into email sign-ups before they commit to a trial. | Trial readiness test and report |
| 4 | **Printable papers**: download any mock or a topic worksheet as a PDF, with an answer sheet | Most 11+ tests and all SATs are on paper. Parents want paper practice, and it's shareable marketing. | Question generators, the whiteboard's PDF writer |
| 5 | **Referral loop**: "give a friend 3 extra trial days, get a month free" | 11+ choices are made in parent WhatsApp groups and at the school gate. Referrals are the cheapest way to get new families. | Stripe coupons, admin dashboard |
| 6 | **Second guardian access** (another parent, a grandparent or a tutor, view-only or full) | A very common request in family learning apps. It also makes families less likely to leave. | Family accounts, roles in the whiteboard design |
| 7 | **Access-arrangement settings**: extra time (25%), a dyslexia-friendly font, questions read aloud | These mirror real exam arrangements, are inclusive, and set you apart from competitors. | Session timer, Pip's text-to-speech |

## Medium bets (weeks)

| # | Opportunity | Why it matters |
|---|---|---|
| 8 | **Year 6 → Year 7 "secondary-ready" summer** (June–August after SATs) | Keeps families paying after SATs instead of cancelling in June. Grammar-school offer-holders want to arrive confident. |
| 9 | **Northern Ireland transfer test (SEAG)** | Most NI pupils sit it, with one test format and big demand. A clean new market for the same engine. |
| 10 | **7+ and 8+ independent-school entry** (Years 2–3, mainly London and the South East) | High-paying families with very young children. Reuses the Foundation level and English and maths content. |
| 11 | **SATs-only plan** (October–May, cheaper than the full plan) and a **school-year price** | Year 6 families who aren't doing the 11+ want something smaller and cheaper. Clearer pricing converts better. |
| 12 | **AI first-pass feedback on writing**, with a human specialist checking it | Writing is in most 11+ tests and is teacher-assessed for SATs. AI feedback in seconds, moderated by people, cuts the cost of the writing add-on. |
| 13 | **Multilingual parent dashboard and emails** (for example Urdu, Punjabi, Polish, Tamil and Chinese) | Many families in the 11+ market speak English as an additional language at home. It's a real differentiator, and the reports are already structured text. |
| 14 | **Push notifications in installed apps** (Capacitor wrap): "homework due at 7pm", "keep your 6-day streak" | The best lever for daily engagement, and app stores are a channel to find new families. |
| 15 | **Wellbeing layer**: exam-stress check-ins, calm-down breaks, guidance for parents on pressure | 11+ anxiety is a top parent worry. Positioning as "the calm 11+" is a strong brand. |

## Big bets (months)

| # | Opportunity | Why it matters |
|---|---|---|
| 16 | **Schools licence for Year 6 SATs** (per-pupil or per-class price, teacher dashboard, class reports) | Schools are measured on SATs and buy revision tools. It's B2B revenue, and each school introduces you to its parents. The whiteboard's classroom design is the start. |
| 17 | **Tutor marketplace / tutor accounts**: tutors use Studywise with their own pupils | Tutors run most 11+ preparation. Each tutor brings families, and the live-tutoring whiteboard is already designed. |
| 18 | **Calibrated question difficulty** using real answer data (item response theory), and retiring weak questions | Makes predictions sharper with every answer. Over time this is a data advantage competitors can't copy. |
| 19 | **Published "Studywise readiness index"** (anonymous, by area and year) | PR and trust: press coverage of 11+ season, and proof the model works. |
| 20 | **Bursary and access programme** (free places for pupil-premium children, partnerships with charities) | Grammar-school access is a live political issue. Social impact builds the brand and wins school partnerships. |

## Things to fix before scaling (not new features)

- **Compliance:**
  - ICO registration.
  - A Data Protection Impact Assessment (children's data plus AI).
  - An Age Appropriate Design Code review.
  - A safeguarding policy (and DBS checks for any live tutors).
  - Terms that cover AI checking.
- **Real voice for Pip:** browser voices vary by device. A recorded or licensed child voice, pre-rendered, would make lessons consistent everywhere.
- **Question review:** generated questions are tested automatically for format, but a qualified teacher should review a sample of every topic before launch, especially the English banks and the new SATs grammar items.
- **Exam dates and formats:** confirm SATs dates each year on gov.uk, and confirm each area's 11+ provider every spring. Exam formats change.
- **Database at scale:** SQLite on one server is fine for the first few thousand families. The Postgres/Supabase path is designed in `docs/WHITEBOARD.md` §3.
