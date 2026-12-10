# Deploying KitePrep with payments and a database

KitePrep runs as one Node server (Node 22.13 or newer, no npm packages) that serves the website and app, stores everything in a SQLite database, and takes payments through Stripe.

## 1. Finish the Stripe account (one-time, in the Stripe dashboard)

1. **Business name:** Settings → Business → Account details → set the business name. Stripe Checkout refuses to open until this is set.
2. **Payment methods:** Settings → Payments → Payment methods. Turn on Cards, Apple Pay, Google Pay, Link, PayPal, Bacs Direct Debit and Klarna (whichever you want). Checkout shows each parent the ones that suit their device. No code change is needed.
3. **Products and prices:** already created in the test account by `npm run stripe:setup` (15 prices, matched by lookup key, e.g. `studywise_family_yearly`). Run it again whenever `assets/js/pricing.js` changes; it's safe to repeat. Do the same with your live key before launch.
4. **Customer portal:** configured by the same script (update card, invoices, cancel at period end).
5. **Webhook:** Developers → Webhooks → Add endpoint `https://YOUR-DOMAIN/api/stripe/webhook`, with events:
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `invoice.finalized`.
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
   (Plans also sync when a parent returns from Checkout, so the app still works if a webhook is delayed.)

## 2. Host the server

Any host that runs a Node process **with a persistent disk** works (Render, Railway, Fly.io, a VPS). For example, on Render:

- New → Web Service → connect this repository
- Build command: *(none)* · Start command: `npm start`
- Add a disk mounted at `/data`
- Environment: see `.env.example` (`PUBLIC_URL`, `DATABASE_FILE=/data/studywise.db`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`)

HTTPS is required for secure cookies and Apple Pay. Hosts like Render provide it automatically.

### On Hostinger Business web hosting (Node.js web app)
Hostinger's Business plan can run Node.js apps (hPanel → **Websites → Add website → Node.js web app**).
1. Choose **Upload archive** and upload `KitePrep-server.zip` (or connect the GitHub repository). It must have `package.json` at the top level.
2. Settings: Node.js **22 or 24** (KitePrep needs 22.13 or newer) · build command: none (`npm install` only) · entry file `server/server.js` (or start command `npm start`).
3. Environment variables (type them only into hPanel, never into the website files or a chat):
   - `ADMIN_EMAILS=hello@kiteprep.com` · `PUBLIC_URL=https://kiteprep.com` (or the temporary address while testing) · `TZ=Europe/London`
   - `RESEND_API_KEY` (section 4) so emails, including the admin password link, are sent
   - optional: `ELEVENLABS_API_KEY`, `ANTHROPIC_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
4. Test on Hostinger's temporary address first. Then point `kiteprep.com` at the Node.js app instead of the old static files (the app serves every page itself).
5. **Before real families sign up:** sign up a test family, redeploy, and check the family is still there. The database is a file (`data/studywise.db` unless `DATABASE_FILE` says otherwise); if a redeploy wipes it, ask Hostinger support for a folder that persists and set `DATABASE_FILE` (and `BACKUP_DIR`) to it.

### First admin sign-in
Open `/app.html#/admin` → **First time here, or forgotten the admin password?** → enter an `ADMIN_EMAILS` address → open the emailed link within an hour → choose a password (12+ characters). Parent and demo accounts can't open the admin dashboard.

## 3. Turn on the AI features (optional)

Set `ANTHROPIC_API_KEY` (from console.anthropic.com) to enable AI hints from Pip, AI coach summaries, AI plan explanations and **whiteboard "Check my working"** (Claude reads a picture of the pupil's working, about $0.03–0.05 per check; without a key a practice checker marks the typed answer only). Each family is limited to 40 AI requests an hour to control cost. Leave it unset and the app uses its built-in hints and summaries.

### Tutor voices (ElevenLabs) — incomplete until voices are chosen

Each tutor (Pip, Amara, Kai, Aisha, Rosa) can speak with their own ElevenLabs voice. The cast is fixed in `assets/js/voice-cast.js`: model `eleven_multilingual_v2`, each tutor's stability, similarity, style, speed and seed. Every line is made once and saved under `data/voice-cache/` (or `VOICE_CACHE_DIR`), so a line always sounds exactly the same and is only paid for once. Back that folder up with the database.

1. In ElevenLabs, choose a voice for each tutor from the voice library (the character notes are on Admin → Voices).
2. On the server (never in the website code) set `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_PIP`, `ELEVENLABS_VOICE_AMARA`, `ELEVENLABS_VOICE_KAI`, `ELEVENLABS_VOICE_AISHA`, `ELEVENLABS_VOICE_ROSA` (the voice IDs).
3. Restart, open Admin → Voices and press "Play sample" for each tutor.

Changing a voice ID or a setting gives that tutor a new "version" (shown on Admin → Voices); recordings from the old version are never mixed in. Voices are only for signed-in families, and each family can have 400 new lines made an hour (saved lines are free). A tutor without a voice ID, or any failure, falls back to the device's own voice.


**Test it live (about 1 minute, a few pence):** with the key set, run `npm run ai-check`. It starts the app in memory and checks that the AI is on, that hints never give the answer away, that "Check my working" reads a correct and an incorrect piece of handwritten working (pictures in `tests/fixtures/`), and that parent summaries are written. Every line should show ✓.

## 4. Emails (Resend) and the admin dashboard

### Set up Resend (about 15 minutes, one-time)
1. Sign up at resend.com, then **Domains → Add domain** with your domain (e.g. `kiteprep.com`).
2. Add the DNS records Resend shows (SPF, DKIM, and MX for the `send` subdomain) at your domain registrar, then press **Verify**. This usually takes minutes, but DNS can take up to a day.
3. **API Keys → Create API key** with "Sending access" only. Copy it (`re_…`).
4. On your host, set:
   - `RESEND_API_KEY=re_…`
   - `EMAIL_FROM="KitePrep <hello@your-domain>"` (any address on the verified domain)
   - `ADMIN_EMAILS=you@your-domain` (comma separated: these people can open `#/admin` and get the admin emails)
5. Restart, then sign up a test family with your own email: the welcome email should arrive within a minute. Every email (sent or failed) is listed in **Admin → Email log**.

### What gets sent, and when (UK time)
| Email | To | When |
|---|---|---|
| Welcome + how the 3-day trial works | Parent | Straight after sign-up |
| End of day 1: results, gaps, a home tip, tomorrow's plan | Parent | 7pm on day 1 of the trial (one per child) |
| Readiness report | Parent | When the day-3 test is finished; or, if the test wasn't taken, when the trial ends (built from the trial) |
| Key-date reminders (registration deadlines, test days, times tables check) | Parent | 3 weeks and 3 days before deadlines; 2 weeks and 3 days before tests; a week before the times tables check (from 9am; follows the monthly-email setting; stops when ticked off) |
| Monthly report | Parent | 1st of each month, from 7am (parents can switch it off) |
| New sign-up alert | Admins | Each sign-up |
| Daily summary: sign-ups, trials, paying, revenue, funnel, families to contact | Admins | 8am daily |

Each email is sent once (the server checks its email log), and the server catches up if it was off. **Time zone:** the server runs on UK time automatically (`TZ=Europe/London` is set at start-up unless you set `TZ` yourself), so trial days end at UK midnight and emails go out at UK times all year, including British Summer Time.

### Trial expiry
When the 3 days end and no plan is chosen, the pupil area locks (children see "Your free trial has finished: ask a grown-up"), while parents keep full access to the dashboard, day summaries and readiness report, with a "Choose a plan" button. Choosing a plan unlocks everything immediately; nothing is deleted.

## 4b. Monthly report emails

On the 1st of each month (from 7am, server time), the server builds last month's report for every child. It shows what went well, areas to work on, subject progress and next month's focus. The report appears in the parent dashboard (child report → Monthly reports) and is emailed to the parent's account address. Parents can switch the emails off in Plan & billing → Email settings, or send any report to themselves at any time.

Emails are sent through [Resend](https://resend.com):
- Create an account, verify your sending domain, and create an API key.
- Set `RESEND_API_KEY=re_…` and `EMAIL_FROM="KitePrep <reports@your-domain>"`.

Without a key, reports are still built and shown on the dashboard, and marked "email not configured". If the server was off on the 1st, it catches up the next time it runs, and never sends a report twice.

## 5. Back up the database

The server makes a backup every night from 2am (UK time) into `data/backups` (set `BACKUP_DIR` to change it), and deletes copies older than 14 days (`BACKUP_KEEP`), as the privacy policy promises. `npm run backup` makes one straight away.

A backup on the same disk doesn't survive the disk failing, so **copy the backups folder off the server every night**. For example, with [rclone](https://rclone.org) and any S3-compatible storage in the UK:

```bash
# crontab -e   (03:00 every night, after the 2am backup)
0 3 * * * rclone sync /srv/studywise/data/backups remote:kiteprep-backups --max-age 15d
```

Restore by stopping the server and copying a backup over `DATABASE_FILE`. Test a restore once before launch.

When you outgrow a single server (thousands of concurrent families), move to Postgres. All SQL lives in `server/app.js` and `server/db.js`.

## 5b. Monitoring

- **Errors:** browser errors from the app and server errors are recorded and shown on the admin dashboard (`#/admin`, "Errors").
- **Uptime:** add a free uptime check (for example UptimeRobot or Better Stack) on `https://your-domain/api/health`, alerting your phone.
- **Emails:** the admin dashboard's email log shows every email and whether it was delivered.

## 6. Go live checklist

- [ ] Business name set, payment methods chosen, Stripe account activated for live payments
- [ ] `npm run stripe:setup` run with the **live** key
- [ ] Live webhook endpoint created; live `STRIPE_WEBHOOK_SECRET` set
- [ ] `PUBLIC_URL` is your https domain
- [ ] Company details filled in `LEGAL` in `assets/js/brand.js` (the privacy policy and terms show a "draft" notice until they are)
- [ ] Privacy policy and terms (`privacy.html`, `terms.html`) reviewed by a solicitor; ICO registration done; DPIA written
- [ ] Off-server backup copy running, and one restore tested
- [ ] Uptime check on `/api/health`
- [ ] PDF uploads load PDF.js from `cdnjs.cloudflare.com` (allowed in the CSP). To avoid the CDN, copy `pdfjs-dist@3.11.174/build/pdf.min.js` and `pdf.worker.min.js` into `assets/vendor/` and change `BASE` in `assets/js/whiteboard/pdf.js`
- [ ] `ADMIN_EMAILS` set; the welcome email and 8am admin summary arrive
- [ ] Social accounts created (see `docs/SOCIAL.md`) and marked `live: true` in `assets/js/brand.js`
- [ ] Resend domain verified and `RESEND_API_KEY` / `EMAIL_FROM` set for monthly report emails

## What's stored where

| Data | Where |
|---|---|
| Parent accounts (scrypt-hashed passwords), sessions | `users`, `sessions` |
| Family, plan, Stripe customer/subscription, reward goals | `families` |
| Each child's learning record (progress, homework, rewards, certificates, writing) | `children.doc` (JSON) |
| Every answer (for real cohort comparison) | `answers` |
| Mock results (for mock percentiles) | `mocks` |
| Invoices (mirrored from Stripe) | `invoices` |
| Processed webhook IDs (no double-processing) | `stripe_events` |
| Whiteboards (pages and drawings as JSON, thumbnail, lesson context) | `boards` |
| Pictures and PDF pages on whiteboards (PNG/JPEG/WebP only, 5 MB each, 60 MB per family) | `board_assets` |
| "Check my working" results (status, misconceptions, whether the pupil corrected a misread) | `board_checks` |
| Readiness reports from the 3-day trial | `trial_reports` |
| Every email sent or attempted (for once-only sending, the admin email log and support) | `email_log` |

Card details never touch KitePrep: they're entered on Stripe's own Checkout page.
