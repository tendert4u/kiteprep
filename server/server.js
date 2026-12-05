// KitePrep server entry point.
//   npm start                                   -> http://localhost:8080
// Environment:
//   DATABASE_FILE          SQLite file (default data/studywise.db) — put it on a persistent disk in production
//   STRIPE_SECRET_KEY      sk_test_… / sk_live_…  (without it, payments are disabled and the app shows trial/demo billing)
//   STRIPE_WEBHOOK_SECRET  whsec_… from the Stripe dashboard webhook endpoint (/api/stripe/webhook)
//   PUBLIC_URL             e.g. https://kiteprep.co.uk — used for Stripe return URLs and secure cookies
//   PORT                   default 8080
//   RESEND_API_KEY, EMAIL_FROM   email delivery (see docs/DEPLOY.md)
//   ADMIN_EMAILS           comma-separated admin addresses: #/admin, sign-up alerts, 8am summary
//   TZ                     defaults to Europe/London
//   BACKUP_DIR, BACKUP_KEEP nightly database backups (default data/backups, kept 14 days); copy them off the server too
// UK time for everything date-based (trial days end at UK midnight, emails at 7pm/8am UK). Override with TZ if needed.
process.env.TZ ||= 'Europe/London';
import http from 'node:http';
import { openDb } from './db.js';
import { createApp, handlerMonthly, handlerLifecycle } from './app.js';
import { backupNow, pruneBackups, backedUpToday } from './backup.js';

const D = openDb();
const server = http.createServer(createApp(D, { backups: true }));
const PORT = process.env.PORT || 8080;
server.listen(PORT, () => console.log(`KitePrep running at http://localhost:${PORT}  · database ${process.env.DATABASE_FILE || 'data/studywise.db'} · payments ${process.env.STRIPE_SECRET_KEY ? (process.env.STRIPE_SECRET_KEY.startsWith('sk_live') ? 'LIVE' : 'Stripe') : 'not configured'}${process.env.STRIPE_WEBHOOK_SECRET ? ' + webhooks' : ''}`));
// Monthly reports: check every hour; each child's report is built and emailed once per month.
const tick = () => handlerMonthly && handlerMonthly().then(r => { if (r && r.built) console.log(`Monthly reports for ${r.key}: ${r.built} built, ${r.sent} emailed`); }).catch(e => console.error('Monthly reports failed', e));
// Trial emails (day-1 summary at 7pm, readiness reports when trials end) and the admins' 8am summary: every 15 minutes.
const life = () => handlerLifecycle && handlerLifecycle().then(r => { if (r && (r.day1 || r.reports || r.admin || r.dates)) console.log(`Emails: ${r.day1} day-1 summaries, ${r.reports} readiness reports, ${r.dates || 0} date reminders, ${r.admin} admin summaries`); }).catch(e => console.error('Lifecycle emails failed', e));
// Nightly database backup (from 2am, once a day), keeping the last 14 days.
const backup = () => { try { if (new Date().getHours() >= 2 && !backedUpToday()) { const f = backupNow(D); const n = pruneBackups(); console.log(`Backup written: ${f}${n ? ` (${n} old removed)` : ''}`); } } catch (e) { console.error('Backup failed', e); } };
setTimeout(backup, 30e3); const timer3 = setInterval(backup, 15 * 60e3);
setTimeout(tick, 15e3); const timer = setInterval(tick, 3600e3); setTimeout(life, 20e3); const timer2 = setInterval(life, 15 * 60e3);
const stop = () => { clearInterval(timer); clearInterval(timer2); clearInterval(timer3); server.close(); D.close(); process.exit(0); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
