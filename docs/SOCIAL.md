# KitePrep social media kit

Everything needed to open the KitePrep accounts. Accounts must be created by a person on the business's behalf: each platform needs your login, a phone number or email to verify, and acceptance of its terms. Images are in `assets/social/` (re-render with `node tools/render-social.cjs`).

## 1. The handle

**Use one handle everywhere: `kiteprep`.** Plain "studywise" is very likely already taken on most platforms, and adding "11plus" tells parents what you do and helps them find you in search.

If it's taken somewhere, use these fallbacks in this order, and keep the same fallback on every platform where possible:
1. `kiteprep.uk` (Instagram, TikTok and Threads allow dots)
2. `kiteprepuk`
3. `kiteprep_uk`

**Before you start:**
- Check the name is free on every platform at once, for example with namechk.com. Register the handle on **all** of them on the same day, even ones you won't use yet, so nobody else can take it.
- Search the UK trademark register (gov.uk → "Search for a trade mark") for "KitePrep" in classes 9, 41 and 42. Other education businesses may already use the name. Get advice before spending on the brand.
- Use a shared business email (for example social@your-domain) and a password manager for every account, and turn on two-factor authentication. Never use a personal phone number as the only recovery method.

## 2. Accounts to create

| Priority | Platform | Account type | Handle | Who it's for |
|---|---|---|---|---|
| 1 | **Instagram** | Business account | @kiteprep | Parents of 7–10-year-olds; Reels and carousels |
| 1 | **Facebook** | Page (not a personal profile) | KitePrep 11+ (facebook.com/kiteprep) | Parents; local 11+ groups; ads |
| 1 | **YouTube** | Brand channel | @kiteprep | Pip lesson clips and parent explainers |
| 2 | **TikTok** | Business account | @kiteprep | Short tips for parents |
| 2 | **LinkedIn** | Company page | linkedin.com/company/kiteprep | Schools, tutors, partners, hiring |
| 3 | **X** | Business profile | @kiteprep | Education news, press |
| 3 | **Pinterest** | Business account | @kiteprep | Printable worksheets and revision planners |
| 3 | **Threads** | Created from the Instagram account | @kiteprep | Comes free with Instagram |
| Also | **Google Business Profile** | Online business | "KitePrep 11+" | Shows in Google search and Maps |
| Also | **WhatsApp Business** | Business app + Channel | KitePrep 11+ | Parent updates (only for people who opt in) |

## 3. Images (in `assets/social/`)

| File | Use |
|---|---|
| `profile-1080.png` | Profile picture on every platform. Pip and the logo stay inside the circle crop. |
| `youtube-banner-2560x1440.png` | YouTube channel art. The text sits in the safe area shown on phones. |
| `facebook-cover-1640x624.png` | Facebook Page cover |
| `x-header-1500x500.png` | X header |
| `linkedin-cover-1128x191.png` | LinkedIn company cover |
| `instagram-post-1080x1350.png` | Launch post ("Is your child on track for the 11+?"), also usable on Facebook |

## 4. Bios (each within the platform's limit)

- **Instagram (150 characters)**
  `11+ ready. SATs ready. Secondary school ready. 🪁 Short lessons with Pip and friends · daily plan · parent reports. 3-day free trial 👇`
- **TikTok (80 characters)**
  `11+ ready. SATs ready. Secondary school ready. 🪁 3-day free trial`
- **X (160 characters)**
  `11+ ready. SATs ready. Secondary school ready. The online school for Years 2–6: lessons with Pip and friends, a daily plan and clear reports for parents.`
- **YouTube (channel description)**
  `11+ ready. SATs ready. Secondary school ready. KitePrep is an online school for Years 2–6, preparing children for the 11+ and the Year 6 SATs. Pip, our animated tutor, explains maths, English, verbal and non-verbal reasoning in short, step-by-step lessons with diagrams. New videos every week, plus guides for parents on the 11+ in Kent, Buckinghamshire, GL areas, CSSE, Sutton and independent schools. Start a 3-day free trial at [your site].`
- **Facebook (About, 255 characters)**
  `11+ ready. SATs ready. Secondary school ready. KitePrep is the online school for Years 2–6: short lessons with Pip and friends, a daily plan that adapts, homework, mocks and parent reports. Try 3 days free.`
- **LinkedIn tagline (120 characters)**
  `11+ ready. SATs ready. Secondary school ready. Online 11+ and SATs school for families across the UK.`
- **Pinterest**
  `Free 11+ worksheets, revision planners and tips for parents from KitePrep. 11+ ready. SATs ready. Secondary school ready.`

**Link in bio:** your site's home page with tracking added (for example `?utm_source=instagram&utm_medium=social`). Use a different `utm_source` for each platform so the admin dashboard and your analytics show which one brings sign-ups.

## 5. Settings that matter for a children's education brand

- **Speak to parents, not children.** Every platform here is 13+ in its terms, and your customers are parents. Don't encourage children to follow, message or comment.
- **YouTube "made for kids".** Pip lesson clips aimed at children must be marked *Made for kids*. That switches off comments and personalised ads, which is required by YouTube and US COPPA rules. Parent explainers can be *Not made for kids*. Consider keeping lesson clips in their own playlist.
- **No children's faces or names** without written parental consent. Use Pip, screen recordings and stock photos instead. Never post a real child's results, school or report.
- **Advertising rules (ASA/CAP code).**
  - Don't make pass guarantees. Say "helps children prepare", not "guarantees a grammar school place".
  - Every price claim must match `assets/js/pricing.js`.
  - If you run ads, target parents, not under-16s.
- **Moderation.**
  - Turn on comment filters for keywords and links.
  - Hide comments that name children or schools.
  - Send account and billing questions to private messages or the support email.
- **Accessibility.** Add captions to every video (Pip's lessons already have captions you can reuse) and alt text to every image.

## 6. What to post (first month)

| Pillar | Example | How often |
|---|---|---|
| Pip explains | 30-second Reel: "Splitting an L-shape into two rectangles" (screen-record a lesson diagram) | 2 a week |
| Parent guide | Carousel: "How the Kent Test works", "When to start 11+ prep" | 1 a week |
| Try this at home | One question with the answer in the comments or the next slide | 2 a week |
| Behind the scenes | How the readiness report works (with a sample report, no real child) | 2 a month |
| Offer | "Try 3 days free: get a readiness report on day 3" | 1 a week |

## 7. After creating each account

1. Upload the profile picture and banner, add the bio and link, and turn on two-factor authentication.
2. In `assets/js/brand.js`, check the account's URL and set `live: true`. It then appears in the website footer and at the bottom of every email.
3. Add each account to a shared password manager vault, with two named owners.
4. Post the launch post (`instagram-post-1080x1350.png`), then pin it.
