# Studywise launch plan: 1 December 2026 → launch on 1 January 2027

This plan fixes every problem in the December audit. Part A is already done in the code. Part B is the four weeks of work that only you (and people you hire) can do. Part C says what to charge, and what to leave until after launch.

**The honest position:** the platform is now a credible £24.99–£34.99 product in its features and its account, legal and data basics. What still decides whether parents stay past the first month is **content quality checked by an experienced 11+ professional** (you), **reliable emails and payments**, and **a small beta group before the public launch**. Those are weeks 1–3 below.

---

## Part A: already fixed in the code (1 December)

| Audit problem | What was done | Where |
|---|---|---|
| No forgotten-password flow | "Forgotten your password?" link; one-hour, single-use reset links; every other device signed out; "your password was changed" email | `assets/js/account.js`, `server/app.js` |
| No email verification | Confirm-your-email link in the welcome email; a banner until it's confirmed. **A child's reports are never emailed to an unconfirmed address.** | same |
| No account deletion or data export (UK GDPR) | Account page: **Download my data** (a full JSON copy) and **Delete my account** (cancels Stripe, removes everything, sends a goodbye email, keeps no record of the address) | `#/parent/account` |
| No privacy policy or terms; the signup checkbox linked nowhere | `privacy.html` and `terms.html` (with refunds, trial, cancellation, AI, "estimates not guarantees"), linked at sign-up and in the footer | `privacy.html`, `terms.html` |
| Retention promises needed enforcing | Trials that never subscribe are deleted after 12 months; accounts unused for 2 years get 30 days' warning, then are deleted | `lifecycleRun` in `server/app.js` |
| The billing page promised a renewal reminder that didn't exist | Reminder email 3 days before every renewal | same |
| **Add-ons on sale that don't exist** (live tutors, writing marking, mock packs "with national ranking", interviews, books, calls) | All marked **Coming soon** and can't be bought; the server never charges for one. Switch each on (`ready: true` in `pricing.js`) only once you can deliver it | `assets/js/pricing.js` |
| Predicted scores looked exact and certain | Always shown as a **range** with a confidence level (wide with little data); worded as estimates everywhere: dashboard, monthly report, readiness report, tooltips | `learner.js` `scoreRange` |
| Simulated cohort figures ("compared with 2,400 pupils") on the live service | The live service shows **no comparison** until 20 real pupils have done a topic; never made-up figures | `store.js` `cohort` |
| Landing page named competitors and overstated ("unlimited questions") | Competitor names removed; claims reworded to what is true | `index.html` |
| "Learning style" | Already worded as observed behaviour ("how they work best"), not a learning-styles claim. No change needed | `trial.js` |
| **Thin question banks** | English: synonyms 8 → 150 distinct questions, antonyms 8 → 102, cloze 10 → 147, figurative 9 → 123, comprehension 15 → 85 questions from **13 passages** (was 3) in 6 genres, spelling 84. Verbal reasoning: analogies 12 → 133, hidden words 14 → 111, compound words 10 → 45. Maths: 23 new multi-step word-problem types (problem solving 3 → 91 wordings, fractions 5 → 56, percentages 3 → 22) | `assets/js/data/bank-*.js`, `gen/maths-words.js` |
| Wrong answers in existing questions | **Fixed 10 compound-word questions that had 2–4 correct answers** (e.g. sunflower/sunshine/snowman in one set), and hidden-word sentences hiding a second word of the same length. 585 automatic content checks now guard every item | `tests/content.test.js` |
| No backups | Nightly backup at 2am, kept 14 days; `npm run backup` | `server/backup.js` |
| No monitoring | Browser and server errors logged; "Errors" section on the admin dashboard | `#/admin` |
| No CI | GitHub Actions runs all tests on every push | `.github/workflows/ci.yml` |
| 790 KB of JavaScript per visit | Brotli/gzip compression: all JavaScript and CSS together is now **288 KB** to download (was 913 KB), with no new dependency | `server/app.js` |
| Too many parent tabs (14 per child) | **"This week"** at the top of the dashboard answers *How are they doing? What next? On track?* for each child. Six main tabs per child, with the rest under **More** | `parent.js` |

Tests: 15,600 generated questions, 585 content checks, 27,000 diagram renders, 159 API checks and the trial, learner and feature suites all pass. A browser run covered sign-up → confirm email → change password → download data → forgotten password → reset → delete account, plus the legal pages and the new dashboard at phone width, with no errors.

---

## Part B: the four weeks (what you need to do)

Owners: **You** = the founder and an experienced 11+ tutor, who also reviews the content. **Y6 teacher** = a Year 6 teacher who marks SATs, for half a day on the SATs grammar items only (about £150). **Second tutor** = a fellow tutor who spot-checks 10% of your review (a few hours, or a favour). **Solicitor** = a UK data-protection and consumer-law solicitor (fixed fee about £800–£1,500 for a review of drafted documents).

Book the solicitor and the Year 6 teacher **this week**: both get hard to find from 18 December. Block **4 days of your own time in week 2** for the review.

### Week 1 (1–7 December): company, legal and money

| # | Step | Owner | Done when |
|---|---|---|---|
| 1.1 | Register a limited company (Companies House, about £50, same day online) and open a business bank account | You | Company number received |
| 1.2 | **Register with the ICO** as a data controller (ico.org.uk/registration, £52 a year for most small companies) | You | ICO registration number received |
| 1.3 | Fill in `LEGAL` in `assets/js/brand.js`: company name, number, registered address, ICO number, hosting provider. The "draft" notice on the privacy and terms pages disappears | You | Pages show no draft notice |
| 1.4 | Send `privacy.html` and `terms.html` to a solicitor for review, with this brief: *children aged 6–11, UK only, subscriptions with a 3-day free trial, AI checking of children's work with no names sent, data held in the UK, processors Stripe, Resend and Anthropic* | Solicitor | Reviewed versions back by 15 December |
| 1.5 | Write a short **DPIA** (Data Protection Impact Assessment) using the ICO's template: children's data plus AI makes it mandatory. Part A of this plan and the privacy policy contain most of the answers | You (solicitor checks) | Signed and filed |
| 1.6 | **Age Appropriate Design Code self-check** against the ICO's 15 standards. Already in place: high-privacy defaults, no adverts, no public profiles, no nudges to share, parental controls, data minimisation | You | Checklist filed with the DPIA |
| 1.7 | Stripe: activate the live account, set the business name and statement descriptor ("STUDYWISE"), turn on card, Apple Pay and Google Pay. Leave out Klarna for now (yearly only, more admin) | You | Stripe shows "Live" |
| 1.8 | Decide VAT: below the £90,000 threshold you needn't register. Prices are shown as final prices either way | You (accountant) | Decision noted |
| 1.9 | Buy the domain, and create a Resend account and verify the domain (SPF and DKIM records, about 15 minutes, see `docs/DEPLOY.md` §4). **Emails won't arrive without this** | You | A test email lands in an inbox, not spam |

### Week 2 (8–14 December): content quality, the thing parents judge

| # | Step | Owner | Done when |
|---|---|---|---|
| 2.1 | **Review the content yourself** with `docs/review/Studywise-content-review.xlsx`: 841 rows across 8 tabs (every English, SATs grammar and verbal reasoning item, all 13 passages and their 86 questions, and examples of every maths pattern). Pick OK / Fix / Remove in each row and write corrections in the yellow column; the "Start here" tab tracks progress. Check NVR in the app and note issues on "General notes" | You (about 10 hours) | Every row has a verdict |
| 2.2 | Send the finished spreadsheet back to Claude (or a developer). Every Fix and Remove is applied, then the 585 content checks and all tests are run again | You / Claude | All flags closed, `npm test` green |
| 2.3 | **Second opinions:** the Year 6 teacher checks the "SATs grammar" tab against the national curriculum terms; a second tutor spot-checks about 80 random rows (filter by verdict "OK") | Y6 teacher (½ day), second tutor (a few hours) | Both signed off |
| 2.4 | **10 more comprehension passages: drafted** (P14–P23 in the review spreadsheet, `assets/js/data/bank-passages2.js`): a bus journey, a newspaper report, 2 original poems, an evacuee's diary (1939), the myth of Arachne, sleep, a persuasive letter, the Thames Barrier, and a classic-style gothic opening. Review them like the other rows, and check the facts in the Thames Barrier, sleep and 1939 pieces. Real classic extracts (e.g. *The Secret Garden*) can be added later from Project Gutenberg's exact text. Also check the lesson explanations and the readiness report wording | You (half a day) | 23 passages, 162 questions reviewed |
| 2.5 | **Pip's voice:** record or license a voice for the lesson scripts (Fiverr or Voices.com, about £150–£400 for a child-friendly UK voice), or accept the device voice for launch and say so | You | Decision made; audio in, if chosen |
| 2.6 | Confirm the 2027 key dates you can (the Kent registration window, and SATs week, expected from Monday 10 May 2027: confirm it on gov.uk) and mark them confirmed in `assets/js/dates.js` | You | Dates checked against official pages |

### Week 3 (15–21 December): go live privately, and a beta

| # | Step | Owner | Done when |
|---|---|---|---|
| 3.1 | Host the server (`docs/DEPLOY.md` §2): a UK region, persistent disk for `data/`, HTTPS domain, `PUBLIC_URL`, `ADMIN_EMAILS`, `RESEND_API_KEY`, `EMAIL_FROM`, `ANTHROPIC_API_KEY` | You / developer | `https://your-domain/api/health` shows `ok: true` |
| 3.2 | Stripe live set-up: `npm run stripe:setup` with the live key, live webhook, `STRIPE_WEBHOOK_SECRET`. **Do a real £1 test:** a coupon to £1, subscribe, cancel, refund it | You | Real charge and refund seen in Stripe |
| 3.3 | Backups off the server (rclone nightly, `docs/DEPLOY.md` §5) and **test one restore** | You / developer | A restored copy opens |
| 3.4 | Uptime alert on `/api/health` to your phone (UptimeRobot, free) | You | Test alert received |
| 3.5 | Put in the solicitor's changes to the privacy policy and terms | You / developer | Final versions live |
| 3.6 | **Beta: 15–25 families** (friends, school-gate parents, a local tutor's families), free until 31 January in exchange for a 15-minute call. Watch the admin dashboard's trial funnel and error log daily | You | 15+ families active |
| 3.7 | Fix the top 5 problems the beta finds. Keep a simple list; don't add features | You / developer | Top 5 closed |

### Week 4 (22–31 December): get ready to sell, and launch

| # | Step | Owner | Done when |
|---|---|---|---|
| 4.1 | Create the social accounts (`docs/SOCIAL.md`), set `live: true` in `brand.js`, and post 6 pieces of useful, non-salesy content (e.g. "the 5 VR question types explained", "Kent Test dates for 2027") | You | Accounts live with content |
| 4.2 | Collect **3–5 real quotes** from beta parents (with written permission, first name and area only, never a child's name). Don't publish invented testimonials: that breaks the Consumer Protection rules and the ASA code | You | Quotes on the landing page |
| 4.3 | Landing page: add "Founding family" pricing (below) and the beta quotes; check every claim on the page is true today | You | Done |
| 4.4 | Final checks on a phone: sign up, trial, day-3 report email, choose a plan, cancel, delete. Run `npm test` | You | All pass |
| 4.5 | Christmas period: switch on the admin daily email and watch errors once a day. No new code from 23 December except fixes | You | — |
| 4.6 | **1 January 2027: launch.** Year 5 families start 11+ preparation in January, so this is the right moment. Post in local parent Facebook groups (with permission from the admins), tell beta families about the founding offer, and start the referral idea from `docs/OPPORTUNITIES.md` §5 in February | You | 🚀 |

---

## Part C: pricing and scope at launch

**Price within your £20–£40 range, honestly:**

| Plan | Launch price | Notes |
|---|---|---|
| Solo (1 child) | **£24.99 a month** or £199 a year | Keep as it is |
| Family (2 children) | **£34.99 a month** or £279 a year | Extra siblings £9.99 |
| Founding family offer | **20% off for the first 3 months** for anyone joining in January | A Stripe coupon; it creates urgency without a fake countdown |

Don't go above £34.99 until the live add-ons (tutors, writing marking) exist and you have real readiness data. The higher end of your range (£35–£40) is justified only by human support.

**Leave until after launch (and say "coming soon", never "available"):** live tutors, writing marking, mock packs, interview prep, printed books, strategy calls, app-store apps, real-time whiteboard collaboration. Each add-on goes live only when it is staffed: set `ready: true` in `pricing.js`.

**After launch, in priority order:**
1. Printable mock papers (most 11+ tests are on paper): `docs/OPPORTUNITIES.md` §4.
2. Calibrating predictions against real 11+ and SATs results from your first cohort (ask parents to share their child's real score in the autumn).
3. A free 10-minute readiness check without an account, as a lead magnet (§3).
4. Writing marking with a human specialist, the first paid add-on to switch on.

---

## Risks, and how to handle them

| Risk | Mitigation |
|---|---|
| Not enough time for the review in December | Do Vocabulary, Comprehension and Maths first (what children see most); launch on 1 January even if the passage count is 13 rather than 23. Book the solicitor and Year 6 teacher by 5 December |
| An email provider problem means reports don't arrive | The domain is verified in week 1; the admin email log shows failures; reports are always on the dashboard too |
| A wrong answer goes viral in a parent group | Your review and the second opinions (2.1–2.3), the content tests, and the "Contact us" link for parents to report a question; fix within 24 hours |
| A parent asks "is my child going to pass?" | Everything is worded as an estimate with a range; the terms say clearly there is no guarantee |
| Server or disk failure | Nightly off-server backups (3.3), a tested restore, and an uptime alert |

## Marketing claims about the review

Say only what is true: "Every question is reviewed by an experienced 11+ tutor, and our SATs grammar is checked by a Year 6 teacher" is accurate once steps 2.1–2.3 are done. Don't say the questions were "written by tutors" or "written by qualified teachers": most were drafted with AI and then reviewed.
