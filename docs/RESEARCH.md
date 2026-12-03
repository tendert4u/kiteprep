# Competitor research: Atom Learning, IXL and Synthesis

We read public reviews (Trustpilot, Common Sense Media, Mumsnet, App Store and third-party review blogs) in November 2026 to find what frustrates parents and children. These are individual users' experiences, are often self-selected, and were not independently verified. We used them as design input, not as claims about the companies.

**Not for marketing.** This was a small sample of review pages, some anecdotal. It does not support public claims such as "we read hundreds of reviews" or anything about named competitors, so the home page describes common worries and what KitePrep does, without citing reviews (changed December 2026).

## What reviewers like (and KitePrep keeps)

| Platform | Praised for | KitePrep equivalent |
|---|---|---|
| Atom Learning | Matching practice to target school formats; adaptive questions; parent reporting (Trustpilot ≈ 4.5/5 across ~1,250 reviews) | Exam profiles per school, three adaptive levels, detailed parent report |
| IXL | Clear worked explanations when they work; huge question bank | Step-by-step explanation on every question; unlimited generated questions |
| Synthesis | Children enjoy it; game-like and engaging (App Store 4.7 from 8,000+ ratings) | Pip the animated child tutor, coins, badges, House Cup, avatar shop |

## Pain points and our design response

| # | Pain point | Seen in | KitePrep response | Where in code |
|---|---|---|---|---|
| 1 | Score drops sharply after one wrong answer, which causes anxiety and tears | IXL (Trustpilot, Common Sense Media) | Recency-weighted mastery over the last 15 answers. One slip moves the score a few points, never wipes progress. | `topicStats()` in `store.js` |
| 2 | Unclear explanations, repetitive questions, long homework | IXL | Written explanation **and** animated Pip video for every wrong answer; fresh generated questions; homework capped by a time limit | `session.js`, `tutor.js` |
| 3 | Practice tests felt easier than real top-school exams | Atom Learning (1★ review) | Level-3 stretch questions; exam-format timed mocks; estimated standardised score and cohort percentile | `kidMocks()`, `saveMock()` |
| 4 | Billing surprises: annual charge on a monthly plan, refund refused; multiple annual charges | Atom (Mumsnet thread, anecdotal); Synthesis (blog/parent reviews) | Plan never changes without consent; reminder 3 days before renewal; cancel in 2 clicks; 14-day refunds; itemised invoices | `billing()` in `parent.js` |
| 5 | Cost of about £40–70 a month; expensive for one subject or several children | Atom (third-party review) | £24.99/mo Solo, £34.99/mo Family (2 children), extra siblings £9.99/mo; yearly saves up to 34% | `PLANS` in `store.js` |
| 6 | Content finished in weeks; not deep enough for able or older children | Synthesis | Full 38-topic 11+ syllabus, unlimited questions, scholarship profile | `assets/js/gen/*` |
| 7 | Over-reliance on AI, with no human contact | Synthesis | Optional live 1:1 tutors and specialist writing marking add-ons | `ADDONS` |
| 8 | Microphone input doesn't recognise children | Synthesis | No voice input needed; tap or type; Pip speaks with captions | `tutor.js` |
| 9 | Not specific to UK selective entry | General | Exam boards: Kent, Bucks, GL, CEM-style, CSSE, Sutton SET, FSCE, ISEB, independent/scholarship | `data/exams.js` |

## 11+ landscape notes (for content decisions)

- GL Assessment is now the dominant grammar-school 11+ provider. The paper CEM 11+ for grammar consortia has largely ended, though Cambridge still sells entrance assessments used by some independent schools. So the "CEM-style" profile is kept for those schools and for legacy past papers.
- Formats change every year. The app tells parents to confirm with each school's or local authority's admissions page.

## Sources

- Atom Learning Trustpilot: https://uk.trustpilot.com/review/atomlearning.co.uk
- Mumsnet thread on Atom subscriptions: https://www.mumsnet.com/talk/education/5591843-atom-learnings-business-model-trap-parents-into-subscriptions-and-hope-they-forget
- Atom Learning review (pricing): https://www.myengineeringbuddy.com/blog/atom-learning-reviews-alternatives-pricing-offerings/
- IXL Trustpilot (UK): https://uk.trustpilot.com/review/www.ixl.co.uk
- IXL Common Sense Media parent reviews: https://www.commonsensemedia.org/website-reviews/ixl/user-reviews/adult
- Synthesis Trustpilot: https://www.trustpilot.com/review/www.synthesis.is
- Synthesis Tutor review (Brighterly — a competitor, so it may be biased): https://brighterly.com/blog/synthesis-tutor-review
- Synthesis curriculum review: https://homeschoolfox.com/curriculum/synthesis-tutor
- CEM vs GL 2026 guide: https://www.leadingtuition.co.uk/blog/cem-vs-gl-assessment-complete-parent-guide-2026
