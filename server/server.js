// Studywise server entry point.
//   npm start                                   -> http://localhost:8080
// Environment:
//   DATABASE_FILE          SQLite file (default data/studywise.db) — put it on a persistent disk in production
//   STRIPE_SECRET_KEY      sk_test_… / sk_live_…  (without it, payments are disabled and the app shows trial/demo billing)
//   STRIPE_WEBHOOK_SECRET  whsec_… from the Stripe dashboard webhook endpoint (/api/stripe/webhook)
//   PUBLIC_URL             e.g. https://studywise.example — used for Stripe return URLs and secure cookies
//   PORT                   default 8080
import http from 'node:http';
import { openDb } from './db.js';
import { createApp, handlerMonthly } from './app.js';

const D = openDb();
const server = http.createServer(createApp(D));
const PORT = process.env.PORT || 8080;
server.listen(PORT, () => console.log(`Studywise running at http://localhost:${PORT}  · database ${process.env.DATABASE_FILE || 'data/studywise.db'} · payments ${process.env.STRIPE_SECRET_KEY ? (process.env.STRIPE_SECRET_KEY.startsWith('sk_live') ? 'LIVE' : 'Stripe') : 'not configured'}${process.env.STRIPE_WEBHOOK_SECRET ? ' + webhooks' : ''}`));
// Monthly reports: check every hour; each child's report is built and emailed once per month.
const tick = () => handlerMonthly && handlerMonthly().then(r => { if (r && r.built) console.log(`Monthly reports for ${r.key}: ${r.built} built, ${r.sent} emailed`); }).catch(e => console.error('Monthly reports failed', e));
setTimeout(tick, 15e3); const timer = setInterval(tick, 3600e3);
const stop = () => { clearInterval(timer); server.close(); D.close(); process.exit(0); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
