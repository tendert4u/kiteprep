// KitePrep HTTP API + static file server (no framework, no dependencies).
import { readFile, stat } from 'node:fs/promises';
import { brotliCompressSync, gzipSync, constants as ZC } from 'node:zlib';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { familyDoc, examKey } from './db.js';
import { stripe, stripeEnabled, prices, wantedItems, planFromSubscription, verifyWebhook } from './stripe.js';
import { PLANS, SIBLING, quote } from '../assets/js/pricing.js';
import { aiEnabled, aiHint, aiInsights, checkWorking, mockCheck, Anthropic } from './ai.js';
import { validateDoc, docBytes, LIMITS, createDoc } from '../assets/js/whiteboard/model.js';
import { sendEmail, emailEnabled } from './email.js';
import { trialEndFrom, renderTrialReportHTML, trialReportSubject, buildTrialReport, buildDaySummary, renderDaySummaryHTML, daySummarySubject, TRIAL_DAYS } from '../assets/js/trial.js';
import { trialEndingEmail, adminSetupEmail, welcomeEmail, adminSignupEmail, adminDailyEmail, dateReminderEmail, withFooter, verifyEmail, resetEmail, passwordChangedEmail, accountDeletedEmail, renewalReminderEmail, inactiveWarningEmail, checkReportEmail } from '../assets/js/emails.js';
import { dueReminders } from '../assets/js/dates.js';
import { adminMetrics } from '../assets/js/admin.js';
import { members, trends, learning, attention } from '../assets/js/adminops.js';
import { readdirSync, statSync, existsSync } from 'node:fs';
import { backupDir } from './backup.js';
import { speech, voiceStatus, voiceLog, voiceEnabled, setVoiceOverride, CAST } from './voice.js';
import { validateQuestion } from '../assets/js/library.js';
import { resultFromSummary, nextSteps } from '../assets/js/freecheck.js';
import { TOPICS } from '../assets/js/data/syllabus.js';
import { paperSubject, isFreePaper, paperFileName, PAPER_COUNT } from '../assets/js/papers.js';
import { SUBTOPICS } from '../assets/js/data/skills.js';
import { buildAssessment, SUBJECTS as SKILL_SUBJECTS, YEARS as SKILL_YEARS, SATS_YEARS } from '../assets/js/skills.js';
import { CREW_ORDER } from '../assets/js/crew.js';
import { buildMonthlyReport, renderReportHTML, reportSubject, reportText, prevMonthKey, monthKey } from '../assets/js/report.js';

const scrypt = promisify(_scrypt);
const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const DAY = 864e5, SESSION_DAYS = 30;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const STATIC_DENY = /^\/(server|scripts|tests|tools|data|node_modules|papers|\.git|docs)(\/|$)|\/\.|package(-lock)?\.json$/;
const DEMO_EMAIL = 'demo@kiteprep.com'; // the demo login (its password is public), not the hello@ contact inbox
const id = (p = '') => p + randomBytes(9).toString('base64url');
const sha = s => createHash('sha256').update(s).digest('hex');

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const bad = (m, s = 400) => { throw new HttpError(s, m); };

async function hashPassword(pw) { const salt = randomBytes(16); const h = await scrypt(pw, salt, 64); return `scrypt$${salt.toString('base64')}$${h.toString('base64')}`; }
async function checkPassword(pw, stored) { const [, s, h] = stored.split('$'); const got = await scrypt(pw, Buffer.from(s, 'base64'), 64); const want = Buffer.from(h, 'base64'); return got.length === want.length && timingSafeEqual(got, want); }

export let handlerMonthly = null, handlerLifecycle = null;
export function createApp(D, { publicUrl = process.env.PUBLIC_URL, webhookSecret = process.env.STRIPE_WEBHOOK_SECRET, backups = false, voiceFetch = (...a) => fetch(...a) } = {}) {
  const started = Date.now(); const reqLog = []; // last 5,000 API requests: { t, ms, status } (in memory only, for the admin Health page)
  const attempts = new Map(); // ip -> [timestamps] for login throttling

  /* ---------- helpers ---------- */
  const send = (res, status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(body === undefined ? '' : JSON.stringify(body)); };
  async function rawBody(req, limit = 4e6) { let n = 0; const chunks = []; for await (const c of req) { n += c.length; if (n > limit) bad('Request too large', 413); chunks.push(c); } return Buffer.concat(chunks).toString('utf8'); }
  async function rawBuf(req, limit) { let n = 0; const chunks = []; for await (const c of req) { n += c.length; if (n > limit) bad('That file is too big.', 413); chunks.push(c); } return Buffer.concat(chunks); }
  async function json(req) { const raw = await rawBody(req); try { return raw ? JSON.parse(raw) : {}; } catch { bad('Invalid JSON'); } }
  const origin = req => publicUrl || `${req.headers['x-forwarded-proto'] || (req.socket.encrypted ? 'https' : 'http')}://${req.headers.host}`;
  const secureCookie = req => (publicUrl || '').startsWith('https') || req.headers['x-forwarded-proto'] === 'https';
  const cookie = (req, token, maxAge) => `sw_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureCookie(req) ? '; Secure' : ''}`;
  function auth(req) {
    const m = (req.headers.cookie || '').match(/(?:^|;\s*)sw_session=([A-Za-z0-9_-]+)/); if (!m) return null;
    const s = D.q('SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?').get(sha(m[1]));
    if (!s || s.expires_at < Date.now()) return null;
    if (!s.last_seen_at || Date.now() - s.last_seen_at > DAY) D.q('UPDATE users SET last_seen_at = ? WHERE id = ?').run(Date.now(), s.id); // for the retention rules
    return s;
  }
  const need = req => auth(req) || bad('Please log in.', 401);
  // Admins: the email addresses listed in ADMIN_EMAILS (comma separated). They also get sign-up alerts and the daily summary.
  const adminEmails = () => String(process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const isAdmin = () => false; // parent accounts are never admins: admins sign in separately (below)
  // Admin sessions: their own cookie, sent only to /api/admin, valid for 12 hours, and only while the address is still in ADMIN_EMAILS.
  const ADMIN_HOURS = 12;
  const adminCookie = (req, token, maxAge) => `kp_admin=${token}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secureCookie(req) ? '; Secure' : ''}`;
  function adminAuth(req) {
    const m = (req.headers.cookie || '').match(/(?:^|;\s*)kp_admin=([A-Za-z0-9_-]+)/); if (!m) return null;
    const a = D.q('SELECT a.*, s.expires_at FROM admin_sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ?').get(sha(m[1]));
    if (!a || a.expires_at < Date.now() || !adminEmails().includes(a.email)) return null;
    return a;
  }
  const needAdmin = req => adminAuth(req) || bad('Admins only: please sign in on the admin page.', 401);
  async function startAdminSession(req, a) {
    const t = randomBytes(32).toString('base64url'); const now = Date.now();
    D.q('DELETE FROM admin_sessions WHERE expires_at < ?').run(now);
    D.q('INSERT INTO admin_sessions (token_hash, admin_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(sha(t), a.id, now, now + ADMIN_HOURS * 3600e3);
    D.q('UPDATE admins SET last_login_at = ? WHERE id = ?').run(now, a.id); return adminCookie(req, t, ADMIN_HOURS * 3600);
  }
  const audit = (a, action, target = null, detail = null) => D.q('INSERT INTO admin_audit (admin_email, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?)').run(a.email, action, target, detail == null ? null : String(detail).slice(0, 500), Date.now());
  // Admin-chosen voices are kept in the settings table and applied when the server starts.
  try { for (const r of D.q("SELECT key, value FROM settings WHERE key LIKE 'voice.%'").all()) setVoiceOverride(r.key.slice(6), r.value); } catch { /* fresh database */ }
  const appLink = path => publicUrl ? `${publicUrl}/app.html#${path}` : '';
  /** Send an email and record it in email_log (whether or not it was delivered). */
  async function mail(kind, { to, subject, html, text, familyId = null, childId = null, at = Date.now() }) {
    let out; try { out = await sendEmail({ to, subject, html, text }); } catch (e) { out = { sent: false, reason: e.message }; }
    D.q('INSERT INTO email_log (kind, family_id, child_id, to_addr, subject, status, provider_id, created_at, body) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(kind, familyId, childId, to, subject, out.sent ? 'sent' : String(out.reason || 'failed').slice(0, 200), out.id || null, at, String(text || '').slice(0, 20000));
    return out;
  }
  const mailedAlready = (kind, familyId, childId = null) => !!D.q(`SELECT 1 FROM email_log WHERE kind = ? AND family_id = ? AND ${childId ? 'child_id = ?' : 'child_id IS NULL'} AND status = 'sent'`).get(...[kind, familyId, ...(childId ? [childId] : [])]);
  const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const trialOf = f => { const start = dayStart(f.trial_ends - TRIAL_DAYS * DAY); return { start, end: f.trial_ends, day: Math.min(TRIAL_DAYS, Math.max(1, Math.floor((dayStart(Date.now()) - start) / DAY) + 1)) }; };
  /** Store a readiness report and email it to the parent once. */
  async function storeAndSendReport(k, f, email, report, source, isVerified = true) {
    const cur = D.q('SELECT * FROM trial_reports WHERE child_id = ?').get(k.id);
    if (!cur || (cur.no_test && !report.noTest)) D.q('INSERT INTO trial_reports (child_id, family_id, data, level, no_test, source, created_at, emailed_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL) ON CONFLICT(child_id) DO UPDATE SET data = excluded.data, level = excluded.level, no_test = excluded.no_test, source = excluded.source, created_at = excluded.created_at, emailed_at = NULL')
      .run(k.id, f.id, JSON.stringify(report), report.level?.lvl || null, report.noTest ? 1 : 0, source, Date.now());
    const row = D.q('SELECT * FROM trial_reports WHERE child_id = ?').get(k.id); if (row.emailed_at) return { sent: false, reason: 'already-sent', to: email };
    if (!isVerified) return { sent: false, reason: 'unverified', to: email };
    const r = JSON.parse(row.data);
    const out = await mail('readiness', { to: email, subject: trialReportSubject(r), html: withFooter(renderTrialReportHTML(r, { parentName: f.parent_name, appUrl: appLink(`/parent/child/${k.id}/trial`) })), text: `${r.verdict}\n\nOpen KitePrep to see ${r.child.name}'s full readiness report.`, familyId: f.id, childId: k.id });
    if (out.sent) D.q('UPDATE trial_reports SET emailed_at = ? WHERE child_id = ?').run(Date.now(), k.id);
    return { ...out, to: email };
  }
  /** Families whose free trial ends in the next 48 hours (confirmed email, not the demo). */
  const trialsDue = (now = Date.now()) => D.q("SELECT f.*, u.email, u.email_verified_at FROM families f JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0 AND f.plan_status = 'trial' AND u.email_verified_at IS NOT NULL AND f.trial_ends > ? AND f.trial_ends < ? ORDER BY f.trial_ends").all(now, now + 2 * DAY);
  /** Everything that happened lately, newest first: sign-ups, sign-ins, emails, payments, free checks, errors and admin changes. */
  function activity(limit = 200) {
    const ev = [];
    const add = (rows, f) => rows.forEach(r => ev.push(f(r)));
    add(D.q('SELECT f.id, f.parent_name, f.created_at, u.email FROM families f JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0 ORDER BY f.created_at DESC LIMIT 60').all(), r => ({ at: r.created_at, type: 'signup', icon: '🎉', text: `${r.parent_name} started a free trial`, who: r.email, family: r.id }));
    add(D.q('SELECT f.id, f.parent_name, u.email, u.last_seen_at FROM families f JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0 AND u.last_seen_at IS NOT NULL ORDER BY u.last_seen_at DESC LIMIT 60').all(), r => ({ at: r.last_seen_at, type: 'signin', icon: '👋', text: `${r.parent_name} used KitePrep`, who: r.email, family: r.id }));
    add(D.q('SELECT id, kind, to_addr, subject, status, created_at, family_id FROM email_log ORDER BY id DESC LIMIT 80').all(), r => ({ at: r.created_at, type: 'email', icon: r.status === 'sent' ? '✉️' : '⚠️', text: `${r.status === 'sent' ? 'Email sent' : 'Email not sent (' + r.status + ')'}: ${r.subject}`, who: r.to_addr, family: r.family_id, email: r.id }));
    add(D.q('SELECT i.created_at, i.amount_pence, i.status, i.description, i.family_id, f.parent_name FROM invoices i JOIN families f ON f.id = i.family_id ORDER BY i.created_at DESC LIMIT 40').all(), r => ({ at: r.created_at, type: 'payment', icon: '💷', text: `${r.parent_name}: £${(r.amount_pence / 100).toFixed(2)} ${r.status === 'paid' || r.status === 'Paid' ? 'paid' : r.status} (${r.description || 'plan'})`, family: r.family_id }));
    add(D.q('SELECT created_at, year FROM leads ORDER BY created_at DESC LIMIT 40').all(), r => ({ at: r.created_at, type: 'lead', icon: '🧭', text: `Free readiness check emailed (Year ${r.year})` }));
    add(D.q('SELECT source, message, created_at FROM errors ORDER BY id DESC LIMIT 30').all(), r => ({ at: r.created_at, type: 'error', icon: '🐞', text: `${r.source} error: ${String(r.message).slice(0, 120)}` }));
    add(D.q('SELECT admin_email, action, target, detail, created_at FROM admin_audit ORDER BY id DESC LIMIT 60').all(), r => ({ at: r.created_at, type: 'admin', icon: '🛠️', text: `Admin: ${r.action}${r.target ? ' · ' + r.target : ''}${r.detail ? ' (' + r.detail + ')' : ''}`, who: r.admin_email }));
    return ev.filter(e => e.at).sort((x, y) => y.at - x.at).slice(0, limit);
  }
  const sendTrialEnding = f => { const e = trialEndingEmail({ name: f.parent_name, ends: f.trial_ends, appUrl: appLink('/parent') }); return mail('trial-ending', { to: f.email, ...e, familyId: f.id }); };
  /** Hourly: day-1 summaries at 7pm on day 1, readiness reports when a trial ends, and the admins' 8am summary. */
  async function lifecycleRun(now = Date.now()) {
    const out = { day1: 0, reports: 0, admin: 0 };
    const fams = D.q("SELECT f.*, u.email, u.email_verified_at FROM families f JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0 AND f.plan_status = 'trial' AND f.trial_ends > ?").all(now - 3 * DAY);
    for (const f of fams) {
      const t = trialOf(f); const kids = D.q('SELECT * FROM children WHERE family_id = ? ORDER BY created_at').all(f.id);
      // End of day 1 (from 7pm, and until the end of day 2 if the server was off)
      if (f.email_verified_at && now >= t.start + 19 * 3600e3 && now < t.start + 2 * DAY && now < f.trial_ends) for (const k of kids) {
        if (mailedAlready('day1', f.id, k.id)) continue; const doc = JSON.parse(k.doc); const sum = buildDaySummary(doc, 1, { start: t.start });
        const r = await mail('day1', { to: f.email, subject: daySummarySubject(sum), html: withFooter(renderDaySummaryHTML(sum, { parentName: f.parent_name, appUrl: appLink(`/parent/child/${k.id}/trial`) })), text: `${sum.child.name}: ${sum.questions} questions today. Open KitePrep for the full summary.`, familyId: f.id, childId: k.id });
        if (r.sent) out.day1++;
      }
      // The day before the trial ends: one reminder (no card is held, so nothing is charged)
      if (f.email_verified_at && now >= f.trial_ends - DAY && now < f.trial_ends && !mailedAlready('trial-ending', f.id)) { const r = await sendTrialEnding(f); if (r.sent) out.trialEnding = (out.trialEnding || 0) + 1; }
      // Trial over: every child gets a readiness report (built from the trial if the day-3 test wasn't taken)
      if (f.email_verified_at && now >= f.trial_ends) for (const k of kids) {
        const row = D.q('SELECT emailed_at FROM trial_reports WHERE child_id = ?').get(k.id); if (row && row.emailed_at) continue;
        if (D.q("SELECT 1 FROM email_log WHERE kind = 'readiness' AND child_id = ? AND created_at > ?").get(k.id, now - 20 * 3600e3)) continue; // tried recently
        const doc = JSON.parse(k.doc); let rep = doc.trial?.report; let source = 'test';
        if (!row && !rep) { rep = buildTrialReport(doc, null, { start: t.start }, { now }); source = 'server'; }
        const r = await storeAndSendReport(k, f, f.email, rep || JSON.parse(D.q('SELECT data FROM trial_reports WHERE child_id = ?').get(k.id).data), source); if (r.sent) out.reports++;
      }
    }
    // Key-date reminders (deadlines, test days, the times tables check), from 9am, once per event and stage
    if (new Date(now).getHours() >= 9) {
      const rows = D.q("SELECT c.id, c.doc, f.id fid, f.parent_name, f.email_reports, f.plan_status, f.trial_ends, u.email FROM children c JOIN families f ON f.id = c.family_id JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0 AND u.email_verified_at IS NOT NULL").all();
      for (const k of rows) {
        if (!k.email_reports || !(['active', 'cancelling', 'past_due'].includes(k.plan_status) || (k.plan_status === 'trial' && k.trial_ends > now))) continue;
        const doc = JSON.parse(k.doc);
        for (const { event, stage } of dueReminders(doc, now)) {
          const kind = `date:${event.id}:${stage}`; if (mailedAlready(kind, k.fid, k.id)) continue;
          const e = dateReminderEmail({ parentName: k.parent_name, childName: doc.name, event, appUrl: appLink(`/parent/child/${k.id}/dates`) });
          const r = await mail(kind, { to: k.email, ...e, familyId: k.fid, childId: k.id, at: now }); if (r.sent) out.dates = (out.dates || 0) + 1;
        }
      }
    }
    // Renewal reminders: 3 days before every renewal (the billing page promises this; UK subscription rules expect it)
    for (const f of D.q("SELECT f.*, u.email, u.name uname FROM families f JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0 AND f.plan_status = 'active' AND f.cancel_at IS NULL AND f.renews_at > ? AND f.renews_at <= ?").all(now, now + 3 * DAY)) {
      const kind = `renewal:${f.renews_at}`; if (mailedAlready(kind, f.id)) continue; const q = quote(f.plan_tier, f.plan_cycle, f.extra_seats, JSON.parse(f.add_ons || '[]'));
      const e = renewalReminderEmail({ name: f.parent_name, planName: PLANS[f.plan_tier].name, amount: q.base + q.sib + q.recurring, renews: f.renews_at, cycle: f.plan_cycle, appUrl: appLink('/parent/billing') });
      const r = await mail(kind, { to: f.email, ...e, familyId: f.id, at: now }); if (r.sent) out.renewals = (out.renewals || 0) + 1;
    }
    // Retention (privacy policy §7): trials that never became a subscription go 12 months after the trial ended;
    // accounts nobody has used for 2 years get a warning, then go 30 days later. Paying families are never removed this way.
    const gone = fid => D.tx(() => { D.q('DELETE FROM email_log WHERE family_id = ?').run(fid); D.q('DELETE FROM families WHERE id = ?').run(fid); });
    for (const f of D.q("SELECT id FROM families WHERE is_demo = 0 AND stripe_subscription_id IS NULL AND plan_status IN ('trial', 'cancelled') AND trial_ends < ?").all(now - 365 * DAY)) { gone(f.id); out.deleted = (out.deleted || 0) + 1; }
    for (const f of D.q("SELECT f.id, u.email, u.name, u.last_seen_at FROM families f JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0 AND f.plan_status NOT IN ('active', 'past_due') AND u.last_seen_at < ?").all(now - 730 * DAY)) {
      const warned = D.q("SELECT created_at FROM email_log WHERE kind = 'inactive-warn' AND family_id = ? AND created_at > ? ORDER BY id DESC").get(f.id, f.last_seen_at);
      if (!warned) { await mail('inactive-warn', { to: f.email, ...inactiveWarningEmail({ name: f.name, appUrl: appLink('/login') }), familyId: f.id, at: now }); continue; }
      if (now - warned.created_at >= 30 * DAY) { gone(f.id); out.deleted = (out.deleted || 0) + 1; }
    }
    D.q('DELETE FROM leads WHERE created_at < ?').run(now - 365 * DAY); // readiness-check emails: kept 12 months (privacy policy)
    // Admins' daily summary at 8am
    const today = dayStart(now);
    if (new Date(now).getHours() >= 8 && adminEmails().length && !D.q("SELECT 1 FROM email_log WHERE kind = 'admin-daily' AND created_at >= ? AND created_at < ?").get(today, today + DAY)) {
      const all = adminAll(now); const e = adminDailyEmail(all.m, { appUrl: appLink('/admin'), flags: all.flags });
      for (const to of adminEmails()) { const r = await mail('admin-daily', { to, ...e, at: now }); if (r.sent) out.admin++; }
    }
    return out;
  }
  /** Everything the admin metrics need, read from the database. */
  function adminInput() {
    const families = D.q('SELECT f.*, u.email, u.name uname, u.email_verified_at, u.last_seen_at FROM families f JOIN users u ON u.family_id = f.id').all().map(f => ({ id: f.id, name: f.parent_name, email: f.email, created: f.created_at, demo: !!f.is_demo || adminEmails().includes(f.email), plan: { tier: f.plan_tier, cycle: f.plan_cycle, status: f.plan_status, trialEnds: f.trial_ends }, extraSeats: f.extra_seats, addOns: JSON.parse(f.add_ons || '[]'),
      verified: !!f.email_verified_at, lastSeen: f.last_seen_at || null, cancelAt: f.cancel_at || null, renewsAt: f.renews_at || null, updated: f.updated_at || null }));
    const reports = new Map(D.q('SELECT child_id, data FROM trial_reports').all().map(r => [r.child_id, JSON.parse(r.data)]));
    const children = D.q('SELECT * FROM children').all().map(k => { const doc = JSON.parse(k.doc); if (!doc.trial?.report && reports.has(k.id)) doc.trial = { ...(doc.trial || {}), report: reports.get(k.id) }; return { id: k.id, familyId: k.family_id, name: k.name, year: k.year, created: k.created_at, doc }; });
    return { families, children, emails: D.q('SELECT kind, status, created_at at FROM email_log').all(), checks: D.q('SELECT source, created_at at FROM board_checks').all(), invoices: D.q('SELECT amount_pence, status, created_at at FROM invoices').all().map(i => ({ amount: i.amount_pence / 100, status: i.status, at: i.at })) };
  }
  /** How the platform itself is doing (admin Health page and the "needs attention" list). */
  function adminHealth(now = Date.now()) {
    const hr = reqLog.filter(r => r.t >= now - 3600e3); const ms = hr.map(r => r.ms).sort((x, y) => x - y);
    let last = null, count = 0; const dir = backupDir();
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^studywise-\d{8}-\d{4}\.db$/.test(f)) { count++; last = Math.max(last || 0, statSync(join(dir, f)).mtimeMs); }
    const pages = D.q('PRAGMA page_count').get(); const size = D.q('PRAGMA page_size').get(); const dbBytes = Object.values(pages)[0] * Object.values(size)[0];
    const n = (sql, ...p) => D.q(sql).get(...p).n; const day = now - DAY;
    return { at: now, uptimeS: Math.round((now - started) / 1000), node: process.version, memMB: Math.round(process.memoryUsage().rss / 1048576), dbMB: Math.round(dbBytes / 1048576 * 10) / 10,
      integrations: { stripe: stripeEnabled(), email: emailEnabled(), ai: aiEnabled(), voice: voiceEnabled(), admins: adminEmails().length, publicUrl: !!publicUrl },
      requests: { n: hr.length, errors: hr.filter(r => r.status >= 500).length, avg: ms.length ? Math.round(ms.reduce((t, x) => t + x, 0) / ms.length) : 0, p95: ms.length ? ms[Math.min(ms.length - 1, Math.floor(ms.length * 0.95))] : 0 },
      errors24: { server: n("SELECT COUNT(*) n FROM errors WHERE source = 'server' AND created_at > ?", day), browser: n("SELECT COUNT(*) n FROM errors WHERE source = 'browser' AND created_at > ?", day) },
      emailsFailed24: n("SELECT COUNT(*) n FROM email_log WHERE status != 'sent' AND status != 'not-configured' AND created_at > ?", day),
      backup: { enabled: backups, last: last ? Math.round(last) : null, count },
      sessions: n('SELECT COUNT(*) n FROM sessions WHERE expires_at > ?', now), signins24: n('SELECT COUNT(*) n FROM sessions WHERE created_at > ?', day),
      library: { live: n("SELECT COUNT(*) n FROM library_questions WHERE status = 'live'"), draft: n("SELECT COUNT(*) n FROM library_questions WHERE status = 'draft'") },
      leads7: { n: n('SELECT COUNT(*) n FROM leads WHERE created_at > ?', now - 7 * DAY), signedUp: n('SELECT COUNT(DISTINCT l.email) n FROM leads l JOIN users u ON u.email = l.email WHERE l.created_at > ?', now - 7 * DAY) },
      skillReports30: n('SELECT COUNT(*) n FROM skill_reports WHERE created_at > ?', now - 30 * DAY),
      tables: { families: n('SELECT COUNT(*) n FROM families WHERE is_demo = 0'), children: n('SELECT COUNT(*) n FROM children'), answers: n('SELECT COUNT(*) n FROM answers'), boards: n('SELECT COUNT(*) n FROM boards'), emails: n('SELECT COUNT(*) n FROM email_log') } };
  }
  function adminAll(now = Date.now()) { const input = adminInput(); const m = adminMetrics(input, now); const list = members(input, now); const health = adminHealth(now);
    return { m, list, health, trends: trends(input, now), learning: learning(input, now), flags: attention({ m, list, health }, now) }; }
  const adminFamily = fid => D.q('SELECT f.*, u.id uid, u.email, u.name uname, u.email_verified_at, u.last_seen_at FROM families f JOIN users u ON u.family_id = f.id WHERE f.id = ?').get(fid) || bad('Family not found', 404);
  const fam = user => D.q('SELECT * FROM families WHERE id = ?').get(user.family_id);
  const childOf = (user, cid) => D.q('SELECT * FROM children WHERE id = ? AND family_id = ?').get(cid, user.family_id) || bad('Child not found', 404);
  const seats = f => PLANS[f.plan_tier].seats + (f.plan_tier === 'family' ? f.extra_seats : 0);
  async function startSession(req, user) {
    D.q('UPDATE users SET last_seen_at = ? WHERE id = ?').run(Date.now(), user.id);
    const token = randomBytes(32).toString('base64url');
    D.q('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(sha(token), user.id, Date.now(), Date.now() + SESSION_DAYS * DAY);
    D.q('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
    return cookie(req, token, SESSION_DAYS * 86400);
  }
  /* ---------- Skills Studio reports ---------- */
  // A saved check is small: the seed rebuilds the questions, so we keep only answers to real question ids, timings and the parent's notes.
  const SKILL_ADULT = ['fingers', 'rushed', 'worried', 'skipped', 'paused', 'corrected', 'expression', 'capitals', 'order', 'spelling', 'joining', 'speech', 'paragraphs', 'vocabulary'];
  function skillRecord(b, user) {
    const subject = String(b.subject || ''), year = Number(b.year), seed = String(b.seed ?? ''), standard = b.standard === 'sats' ? 'sats' : undefined; // the KS2 SATs standard check: Years 3 to 6
    if (!SKILL_SUBJECTS[subject] || !(standard ? SATS_YEARS : SKILL_YEARS).includes(year) || !/^[A-Za-z0-9_-]{1,32}$/.test(seed)) bad('That check result is not valid.');
    const v = !standard && Number(b.v) === 2 ? 2 : undefined; // version of the foundation check (2 added challenge questions); none means 1
    const A = buildAssessment({ subject, year, seed, standard, v: v || 1 }); const ids = new Set(A.sections.flatMap(s => s.questions.map(q => q.id))); const keys = new Set(A.sections.map(s => s.key));
    const responses = {}; for (const [k, v] of Object.entries(b.responses || {})) if (ids.has(k) && v != null && String(v).trim()) responses[k] = String(v).slice(0, 80);
    const timing = {}; for (const [k, v] of Object.entries(b.timing || {})) if (keys.has(k) && v) timing[k] = { used: Math.max(0, Math.min(3600, Math.round(Number(v.used) || 0))), timedOut: !!v.timedOut, ...(v.ended ? { ended: true } : {}) };
    const a = b.adult || {}; const pick = x => (Array.isArray(x) ? x : []).map(String).filter(v => SKILL_ADULT.includes(v)).slice(0, 12);
    const adult = { obs: pick(a.obs), read: pick(a.read), wr: pick(a.wr), writing: String(a.writing || '').slice(0, 3000) };
    const month = Number(b.birthMonth); const childId = b.childId ? childOf(user, String(b.childId)).id : null;
    const at = Number(b.at); const when = Number.isFinite(at) && at > Date.now() - 400 * DAY && at <= Date.now() + 60e3 ? Math.round(at) : Date.now();
    return { childId, subject, year, seed, ...(standard ? { standard } : {}), ...(v ? { v } : {}), at: when, name: String(b.name || '').trim().slice(0, 30), tutor: CREW_ORDER.includes(b.tutor) ? b.tutor : CREW_ORDER[0],
      birthMonth: Number.isInteger(month) && month >= 1 && month <= 12 ? month : null, responses, timing, adult };
  }
  const skillJson = r => ({ ...JSON.parse(r.data), id: r.id, childId: r.child_id, subject: r.subject, year: r.year, at: r.created_at });
  function me(user) {
    const f = fam(user);
    return { user: { email: user.email, name: user.name, admin: isAdmin(user), emailVerified: !!user.email_verified_at }, family: familyDoc(D, f, user), children: D.q('SELECT doc FROM children WHERE family_id = ? ORDER BY created_at').all(f.id).map(r => JSON.parse(r.doc)), stripe: stripeEnabled() };
  }
  /* ---------- one-time links (verify email, reset password) ---------- */
  const linkFor = (req, path) => `${origin(req)}/app.html#${path}`;
  function newToken(userId, kind, ttl) { const t = randomBytes(32).toString('base64url'); const now = Date.now(); D.q('INSERT INTO auth_tokens (token_hash, user_id, kind, created_at, expires_at) VALUES (?, ?, ?, ?, ?)').run(sha(t), userId, kind, now, now + ttl); D.q('DELETE FROM auth_tokens WHERE expires_at < ?').run(now - 30 * DAY); return t; }
  function useToken(t, kind) {
    const row = D.q('SELECT * FROM auth_tokens WHERE token_hash = ? AND kind = ?').get(sha(String(t || '')), kind);
    if (!row || row.used_at || row.expires_at < Date.now()) bad('This link has expired or has already been used. Please ask for a new one.', 400);
    D.q('UPDATE auth_tokens SET used_at = ? WHERE token_hash = ?').run(Date.now(), row.token_hash); return D.q('SELECT * FROM users WHERE id = ?').get(row.user_id);
  }
  const recentToken = (userId, kind, ms) => !!D.q('SELECT 1 FROM auth_tokens WHERE user_id = ? AND kind = ? AND created_at > ?').get(userId, kind, Date.now() - ms);
  async function sendVerify(req, u) { const t = newToken(u.id, 'verify', 7 * DAY); return mail('verify', { to: u.email, ...verifyEmail({ name: u.name, url: linkFor(req, '/verify/' + t) }), familyId: u.family_id }); }
  // Reports about a child only go to a confirmed email address (a typo must never send a child's data to a stranger).
  const verified = u => !!u.email_verified_at;
  /* ---------- question library ---------- */
  const libRow = r => ({ ...JSON.parse(r.data), id: r.id, status: r.status, author: r.author, created: r.created_at, updated: r.updated_at });
  const libCheck = q => { try { return validateQuestion(q, { topics: TOPICS, subtopics: SUBTOPICS }); } catch (e) { bad(e.message); } };
  function libSave(q, author, id = null) {
    const now = Date.now(); const { status, ...data } = q;
    if (id && D.q('SELECT 1 FROM library_questions WHERE id = ?').get(id)) { D.q('UPDATE library_questions SET topic = ?, status = ?, data = ?, updated_at = ? WHERE id = ?').run(q.topic, status, JSON.stringify(data), now, id); return id; }
    const nid = id && /^lq_[A-Za-z0-9_-]{6,30}$/.test(id) ? id : 'lq_' + randomBytes(9).toString('base64url');
    D.q('INSERT INTO library_questions (id, topic, status, data, author, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(nid, q.topic, status, JSON.stringify(data), author, now, now); return nid;
  }
  /* ---------- error monitoring ---------- */
  const errHits = new Map();
  function logError(source, message, { detail = '', url = '', agent = '', userId = null } = {}) {
    try { D.q('INSERT INTO errors (source, message, detail, url, agent, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(source, String(message).slice(0, 500), String(detail || '').slice(0, 4000), String(url || '').slice(0, 300), String(agent || '').slice(0, 200), userId, Date.now());
      if (Math.random() < 0.02) D.q('DELETE FROM errors WHERE id <= (SELECT MAX(id) - 5000 FROM errors)').run(); } catch { /* never fail because of logging */ }
  }
  function throttle(ip, bucket = 'login') { const key = bucket + ':' + ip; const now = Date.now(); const a = (attempts.get(key) || []).filter(t => now - t < 15 * 60e3); if (a.length >= 10) bad('Too many attempts. Please wait 15 minutes and try again.', 429); a.push(now); attempts.set(key, a); }

  /* ---------- billing ---------- */
  async function ensureCustomer(f, user) {
    if (f.stripe_customer_id) return f.stripe_customer_id;
    const c = await stripe('POST', 'customers', { email: user.email, name: f.parent_name, metadata: { family_id: f.id } });
    D.q('UPDATE families SET stripe_customer_id = ? WHERE id = ?').run(c.id, f.id); return c.id;
  }
  async function syncFamily(fid) {
    const f = D.q('SELECT * FROM families WHERE id = ?').get(fid); if (!f || !f.stripe_customer_id) return;
    if (f.stripe_subscription_id) {
      const sub = await stripe('GET', `subscriptions/${f.stripe_subscription_id}`, { expand: ['items.data.price', 'default_payment_method'] });
      const p = planFromSubscription(sub); const pm = sub.default_payment_method;
      const label = !pm ? f.payment_label : pm.card ? `${cap(pm.card.wallet?.type?.replace('_', ' ') || pm.card.brand)} •••• ${pm.card.last4}` : pm.bacs_debit ? `Direct Debit ••${pm.bacs_debit.last4}` : cap(pm.type.replace('_', ' '));
      D.q(`UPDATE families SET plan_tier = ?, plan_cycle = ?, plan_status = ?, extra_seats = ?, add_ons = ?, renews_at = ?, cancel_at = ?, trial_ends = COALESCE(?, trial_ends), payment_label = ?, updated_at = ? WHERE id = ?`)
        .run(p.tier, p.cycle, p.status, p.extraSeats, JSON.stringify(p.addOns), p.renews, p.cancelAt, p.trialEnds, label || null, Date.now(), f.id);
      if (p.status === 'cancelled') D.q('UPDATE families SET stripe_subscription_id = NULL WHERE id = ?').run(f.id);
    }
    const inv = await stripe('GET', 'invoices', { customer: f.stripe_customer_id, limit: 24 });
    for (const i of inv.data) {
      if (i.status === 'draft') continue;
      const desc = i.lines?.data?.map(l => l.description).filter(Boolean).join(' + ') || i.description || 'KitePrep subscription';
      D.q(`INSERT INTO invoices (id, family_id, number, created_at, amount_pence, description, status, hosted_url, pdf_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET status = excluded.status, amount_pence = excluded.amount_pence, hosted_url = excluded.hosted_url, pdf_url = excluded.pdf_url`)
        .run(i.id, f.id, i.number, i.created * 1000, i.status === 'paid' ? i.amount_paid : i.amount_due, desc, i.status, i.hosted_invoice_url || null, i.invoice_pdf || null);
    }
  }
  async function changeSubscription(f, choice) {
    const sub = await stripe('GET', `subscriptions/${f.stripe_subscription_id}`, { expand: ['items.data.price'] });
    const { recurring, oneOff } = wantedItems(choice); const P = await prices([...recurring, ...oneOff].map(x => x.key));
    const items = []; const keep = new Set();
    for (const it of sub.items.data) { const w = recurring.find(x => x.key === it.price.lookup_key); if (w) { keep.add(w.key); items.push({ id: it.id, quantity: w.quantity }); } else items.push({ id: it.id, deleted: true }); }
    for (const w of recurring) if (!keep.has(w.key)) items.push({ price: P[w.key].id, quantity: w.quantity });
    await stripe('POST', `subscriptions/${sub.id}`, { items, proration_behavior: 'always_invoice', cancel_at_period_end: false, add_invoice_items: oneOff.map(o => ({ price: P[o.key].id, quantity: 1 })), metadata: { family_id: f.id } });
    await syncFamily(f.id);
  }
  const validChoice = b => ({ tier: PLANS[b.tier] ? b.tier : bad('Unknown plan'), cycle: ['monthly', 'yearly'].includes(b.cycle) ? b.cycle : bad('Unknown billing cycle'), extraSeats: b.tier === 'family' ? Math.max(0, Math.min(SIBLING.max - 2, b.extraSeats | 0)) : 0, addOns: Array.isArray(b.addOns) ? b.addOns.map(String) : [] });
  const aiCalls = new Map(); // family -> timestamps (cost guard: 40 AI calls per family per hour)
  function aiGuard(u) {
    if (!aiEnabled()) bad('AI features are not configured on this server.', 503);
    const now = Date.now(); const a = (aiCalls.get(u.family_id) || []).filter(t => now - t < 3600e3); if (a.length >= 40) bad('You\'ve used a lot of AI help this hour. Please try again later.', 429); a.push(now); aiCalls.set(u.family_id, a);
  }
  // New voice lines cost money; saved lines are free. A family can have 400 new lines made an hour, which a busy evening never needs.
  const voiceCalls = new Map();
  function voiceGuard(u) { const now = Date.now(); const a = (voiceCalls.get(u.family_id) || []).filter(t => now - t < 3600e3); if (a.length >= 400) bad('Lots of new voice lines this hour. The device voice will be used for a while.', 429); a.push(now); voiceCalls.set(u.family_id, a); }
  /* ---------- whiteboards ---------- */
  const boardOf = (u, bid) => D.q('SELECT * FROM boards WHERE id = ? AND family_id = ?').get(bid, u.family_id) || bad('Board not found', 404);
  const boardJson = (b, full = true) => ({ id: b.id, childId: b.child_id, title: b.title, mode: b.mode, context: JSON.parse(b.context), thumb: b.thumb, version: b.version, created: b.created_at, updated: b.updated_at, ...(full ? { doc: JSON.parse(b.doc) } : { pages: JSON.parse(b.doc).pages.length }) });
  const BOARD_MODES = ['practice', 'ai', 'assessment'];
  const validBoard = d => { try { return validateDoc(d); } catch (e) { bad(e.message); } };
  const cleanCtx = c => { const t = JSON.stringify(c && typeof c === 'object' ? c : {}); if (t.length > 20000) bad('Board details are too large'); return t; };
  const cleanThumb = t => typeof t === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(t) && t.length < 120000 ? t : null;
  // Only real pictures: check the file's first bytes, not just what the browser claims.
  const sniff = buf => buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG' ? 'image/png' : buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF ? 'image/jpeg' : buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP' ? 'image/webp' : null;
  const ASSET_MAX = 5e6, FAMILY_ASSETS_MAX = 60e6;
  const needStripe = () => stripeEnabled() || bad('Payments are not configured on this server (STRIPE_SECRET_KEY is missing).', 503);

  /* ---------- monthly reports ---------- */
  async function saveReport(k, key) {
    const doc = JSON.parse(k.doc); const rep = buildMonthlyReport(doc, key);
    if (aiEnabled()) { try { const out = await aiInsights('report', { kind: 'report', month: rep.month, yearGroup: rep.child.year, exam: rep.child.exam, stats: rep.stats, wentWell: rep.positives, concerns: rep.concerns.map(x => x.text), focus: rep.focus.map(f => f.title), gaps: rep.gaps }); rep.ai = out.summary; } catch (e) { /* the report works without it */ } }
    D.q(`INSERT INTO reports (id, child_id, month, created_at, data) VALUES (?, ?, ?, ?, ?) ON CONFLICT(child_id, month) DO UPDATE SET data = excluded.data, created_at = excluded.created_at`).run(id('r_'), k.id, key, Date.now(), JSON.stringify(rep));
    return rep;
  }
  async function emailReport(user, f, k, rep) {
    const appUrl = `${publicUrl || ''}/app.html#/parent/child/${k.id}/reports`;
    const out = await sendEmail({ to: user.email, subject: reportSubject(rep), html: renderReportHTML(rep, { appUrl: publicUrl ? appUrl : '', parentName: f.parent_name }), text: reportText(rep) });
    D.q('UPDATE reports SET emailed_at = ?, email_status = ? WHERE child_id = ? AND month = ?').run(out.sent ? Date.now() : null, out.sent ? 'sent' : out.reason, k.id, rep.key);
    return out;
  }
  /** Runs hourly: from the 1st of each month (7am), build last month's report for every child and email parents who opted in. */
  async function monthlyRun(now = new Date()) {
    if (now.getHours() < 7) return { skipped: true }; // catches up if the server was off on the 1st
    const key = prevMonthKey(now); let built = 0, sent = 0;
    const rows = D.q(`SELECT c.*, f.parent_name, f.email_reports, u.email, u.id uid FROM children c JOIN families f ON f.id = c.family_id JOIN users u ON u.family_id = f.id
      WHERE f.is_demo = 0 AND u.email_verified_at IS NOT NULL AND c.created_at < ? AND NOT EXISTS (SELECT 1 FROM reports r WHERE r.child_id = c.id AND r.month = ? AND r.emailed_at IS NOT NULL)`).all(new Date(now.getFullYear(), now.getMonth(), 1).getTime(), key);
    for (const k of rows) {
      const existing = D.q('SELECT email_status FROM reports WHERE child_id = ? AND month = ?').get(k.id, key); if (existing && existing.email_status) continue; // tried already (e.g. email not configured)
      const rep = await saveReport(k, key); built++;
      if (k.email_reports) { const out = await emailReport({ email: k.email }, { parent_name: k.parent_name }, k, rep); if (out.sent) sent++; }
      else D.q('UPDATE reports SET email_status = ? WHERE child_id = ? AND month = ?').run('opted-out', k.id, key);
    }
    return { key, built, sent };
  }

  /* ---------- routes ---------- */
  const routes = {
    'GET /api/health': () => ({ ok: true, stripe: stripeEnabled(), ai: aiEnabled(), email: emailEnabled(), time: Date.now() }),
    // Monthly reports: list, (re)build, and email to the parent's own address.
    'GET /api/reports': (req, res, _, url) => { const u = need(req); const k = childOf(u, url.searchParams.get('childId'));
      return { reports: D.q('SELECT id, month, created_at, emailed_at, email_status, data FROM reports WHERE child_id = ? ORDER BY month DESC').all(k.id).map(r => ({ id: r.id, month: r.month, createdAt: r.created_at, emailedAt: r.emailed_at, emailStatus: r.email_status, report: JSON.parse(r.data) })), email: emailEnabled() }; },
    'POST /api/reports/generate': async req => { const u = need(req); const b = await json(req); const k = childOf(u, b.childId); const key = /^\d{4}-\d{2}$/.test(b.month || '') ? b.month : prevMonthKey();
      return { report: await saveReport(k, key) }; },
    'POST /api/reports/email': async req => { const u = need(req); const b = await json(req); const k = childOf(u, b.childId); const key = /^\d{4}-\d{2}$/.test(b.month || '') ? b.month : prevMonthKey();
      const rep = await saveReport(k, key); if (!verified(u)) return { sent: false, reason: 'unverified', to: u.email }; const out = await emailReport(u, fam(u), k, rep); return { ...out, to: u.email }; },
    // Anonymous weekly house standings: average house points per pupil who took part this week (demo accounts excluded).
    'GET /api/houses': req => {
      need(req); const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const key = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; const from = key(d), to = key(new Date(d.getTime() + 7 * DAY));
      const out = Object.fromEntries(['ember', 'tide', 'grove', 'summit'].map(h => [h, { id: h, active: 0, points: 0 }]));
      for (const r of D.q('SELECT c.doc FROM children c JOIN families f ON f.id = c.family_id WHERE f.is_demo = 0').all()) {
        let doc; try { doc = JSON.parse(r.doc); } catch { continue; } const h = out[doc.house]; if (!h) continue;
        const pts = (doc.ledger || []).filter(x => x.d >= from && x.d < to).reduce((a, x) => a + (x.h || 0), 0); if (pts > 0) { h.active++; h.points += pts; }
      }
      return { week: from, houses: Object.values(out) };
    },
    'GET /api/boards': (req, res, _, url) => { const u = need(req); const k = childOf(u, url.searchParams.get('childId'));
      return { boards: D.q('SELECT * FROM boards WHERE child_id = ? AND family_id = ? ORDER BY updated_at DESC LIMIT 200').all(k.id, u.family_id).map(b => boardJson(b, false)) }; },
    'POST /api/boards': async req => {
      const u = need(req); const b = await json(req); const k = childOf(u, b.childId); const mode = BOARD_MODES.includes(b.mode) ? b.mode : 'practice';
      const doc = validBoard(b.doc || createDoc()); const text = JSON.stringify(doc); if (text.length > LIMITS.bytes) bad('This board is too large to save.', 413);
      if (D.q('SELECT COUNT(*) n FROM boards WHERE child_id = ?').get(k.id).n >= 500) bad('This pupil has 500 boards. Please delete some old ones first.', 409);
      const bid = id('b_'), now = Date.now();
      D.q('INSERT INTO boards (id, family_id, child_id, title, mode, context, doc, thumb, version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)').run(bid, u.family_id, k.id, String(b.title || 'Whiteboard').slice(0, 120), mode, cleanCtx(b.context), text, cleanThumb(b.thumb), now, now);
      return { board: boardJson(boardOf(u, bid)) }; },
    'GET /api/boards/:id': (req, res, [bid]) => ({ board: boardJson(boardOf(need(req), bid)) }),
    'PUT /api/boards/:id': async (req, res, [bid]) => {
      const u = need(req); const cur = boardOf(u, bid); const b = await json(req);
      if (Number.isInteger(b.version) && b.version !== cur.version) bad('This board was changed on another device.', 409);
      const doc = validBoard(b.doc); const text = JSON.stringify(doc); if (text.length > LIMITS.bytes) bad('This board is too large to save. Try splitting it into a new board.', 413);
      const now = Date.now(); D.q('UPDATE boards SET doc = ?, thumb = COALESCE(?, thumb), context = ?, title = ?, version = version + 1, updated_at = ? WHERE id = ?')
        .run(text, cleanThumb(b.thumb), b.context ? cleanCtx(b.context) : cur.context, b.title ? String(b.title).slice(0, 120) : cur.title, now, bid);
      return { version: cur.version + 1, updated: now }; },
    'DELETE /api/boards/:id': (req, res, [bid]) => { const u = need(req); boardOf(u, bid); D.q('DELETE FROM boards WHERE id = ? AND family_id = ?').run(bid, u.family_id); return { ok: true }; },
    'POST /api/boards/:id/assets': async (req, res, [bid]) => {
      const u = need(req); boardOf(u, bid); const buf = await rawBuf(req, ASSET_MAX); const mime = sniff(buf);
      if (!mime) bad('Only PNG, JPEG and WebP pictures can be added. PDFs are turned into pictures in your browser first.', 415);
      const used = D.q('SELECT COALESCE(SUM(bytes), 0) n FROM board_assets WHERE family_id = ?').get(u.family_id).n; if (used + buf.length > FAMILY_ASSETS_MAX) bad('Your family has used all of its whiteboard picture space. Delete some old boards to make room.', 413);
      const aid = id('a_'); D.q('INSERT INTO board_assets (id, board_id, family_id, mime, bytes, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(aid, bid, u.family_id, mime, buf.length, buf, Date.now());
      return { id: aid, mime, bytes: buf.length }; },
    'GET /api/boards/:id/assets/:aid': (req, res, [bid, aid]) => {
      const u = need(req); const a = D.q('SELECT mime, data FROM board_assets WHERE id = ? AND board_id = ? AND family_id = ?').get(aid, bid, u.family_id) || bad('Not found', 404);
      res.writeHead(200, { 'Content-Type': a.mime, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' }); res.end(Buffer.from(a.data)); },
    // "Check my working": reads the pupil's board (Claude vision), never reveals the answer. Mock analyser when AI is off.
    'POST /api/whiteboard/check': async req => {
      const u = need(req); const b = await json(req); const k = childOf(u, b.childId);
      let board = null; if (b.boardId) { board = boardOf(u, b.boardId); if (board.mode === 'assessment') bad('Checking is switched off during assessments.', 403); }
      const q = b.question && typeof b.question === 'object' ? b.question : bad('Missing question');
      const Qn = { topic: String(q.topic || '').slice(0, 80), title: String(q.title || '').slice(0, 120), prompt: String(q.prompt || '').slice(0, 1500), answer: String(q.answer ?? '').slice(0, 200), accept: Array.isArray(q.accept) ? q.accept.slice(0, 6).map(x => String(x).slice(0, 60)) : [], method: Array.isArray(q.method) ? q.method.slice(0, 8).map(x => String(x).slice(0, 400)) : [], mis: q.mis && typeof q.mis === 'object' ? Object.fromEntries(Object.entries(q.mis).slice(0, 8).map(([x, y]) => [String(x).slice(0, 60), String(y).slice(0, 160)])) : {} };
      if (!Qn.prompt) bad('Missing question');
      const given = b.given == null ? '' : String(b.given).slice(0, 200), correction = b.correction ? String(b.correction).slice(0, 3000) : null;
      let image = null; if (b.image) { const m = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.image)); if (!m) bad('The working must be sent as a JPEG or PNG picture.'); if (m[2].length > 2.8e6) bad('That picture is too big to check.', 413); const mime = sniff(Buffer.from(m[2].slice(0, 64), 'base64')); if (mime !== m[1]) bad('That picture could not be read.'); image = { mime: m[1], data: m[2] }; }
      let out;
      if (aiEnabled()) { aiGuard(u); out = { ...(await checkWorking({ q: Qn, given, correction, image })), source: 'ai' }; }
      else out = { ...mockCheck({ q: Qn, given, correction }), source: 'mock' };
      D.q('INSERT INTO board_checks (id, board_id, child_id, topic, status, misconceptions, source, corrected, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id('k_'), board ? board.id : null, k.id, Qn.topic, out.status, JSON.stringify(out.misconceptions || []), out.source, correction ? 1 : 0, Date.now());
      return out; },
    // The readiness report from the 3-day trial, emailed to the parent's own address.
    // Readiness report: saved when the day-3 test finishes (and emailed once); readable after the trial ends.
    'POST /api/trial/report': async req => {
      const u = need(req); const b = await json(req); const k = childOf(u, b.childId); const r = b.report;
      if (!r || typeof r !== 'object' || !r.level || !r.child || JSON.stringify(r).length > 60000) bad('Invalid report');
      return storeAndSendReport(k, fam(u), u.email, r, 'test', verified(u)); },
    'GET /api/trial/report': (req, res, _, url) => { const u = need(req); const k = childOf(u, url.searchParams.get('childId')); const row = D.q('SELECT * FROM trial_reports WHERE child_id = ?').get(k.id);
      return { report: row ? JSON.parse(row.data) : null, emailedAt: row?.emailed_at || null }; },
    'POST /api/trial/email': async req => {
      const u = need(req); const b = await json(req); const k = childOf(u, b.childId); const row = D.q('SELECT data FROM trial_reports WHERE child_id = ?').get(k.id); const r = row ? JSON.parse(row.data) : JSON.parse(k.doc).trial?.report;
      if (!r || !r.level || !r.child) bad('No readiness report yet: it is made after the day-3 readiness test.', 404);
      if (!verified(u)) return { sent: false, reason: 'unverified', to: u.email };
      const f = fam(u); const out = await mail('readiness-resend', { to: u.email, subject: trialReportSubject(r), html: withFooter(renderTrialReportHTML(r, { parentName: f.parent_name, appUrl: appLink(`/parent/child/${k.id}/trial`) })), text: `${r.verdict}\n\nOpen KitePrep to see ${r.child.name}'s full readiness report.`, familyId: f.id, childId: k.id });
      return { ...out, to: u.email }; },
    // Admin dashboard (ADMIN_EMAILS only)
    'GET /api/skills/reports': req => { const u = need(req); return { reports: D.q('SELECT * FROM skill_reports WHERE family_id = ? ORDER BY created_at DESC LIMIT 200').all(u.family_id).map(skillJson) }; },
    'POST /api/skills/reports': async req => {
      const u = need(req); const r = skillRecord(await json(req), u);
      if (D.q('SELECT COUNT(*) n FROM skill_reports WHERE family_id = ?').get(u.family_id).n >= 200) bad('You have 200 saved reports. Please delete some old ones first.', 409);
      const rid = id('sr_'); const { childId, subject, year, at, ...data } = r;
      D.q('INSERT INTO skill_reports (id, family_id, child_id, subject, year, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(rid, u.family_id, childId, subject, year, JSON.stringify(data), at);
      return { report: skillJson(D.q('SELECT * FROM skill_reports WHERE id = ?').get(rid)) }; },
    'DELETE /api/skills/reports/:id': (req, res, [rid]) => { const u = need(req); const n = D.q('DELETE FROM skill_reports WHERE id = ? AND family_id = ?').run(rid, u.family_id).changes; if (!n) bad('Report not found', 404); return { ok: true }; },
    /* ---- admin sign-in (separate from parent accounts) ---- */
    'GET /api/admin/me': req => { const a = needAdmin(req); return { admin: { email: a.email, lastLogin: a.last_login_at } }; },
    'POST /api/admin/login': async (req, res) => {
      const b = await json(req); throttle(req.socket.remoteAddress, 'admin'); const email = String(b.email || '').trim().toLowerCase();
      const a = D.q('SELECT * FROM admins WHERE email = ?').get(email);
      if (!a || !a.password_hash || !adminEmails().includes(email) || !(await checkPassword(String(b.password || ''), a.password_hash))) bad('That email and password don\'t match an admin account.', 401);
      attempts.delete('admin:' + req.socket.remoteAddress); audit(a, 'sign-in');
      send(res, 200, { admin: { email: a.email } }, { 'Set-Cookie': await startAdminSession(req, a) });
    },
    'POST /api/admin/logout': (req, res) => { const m = (req.headers.cookie || '').match(/kp_admin=([A-Za-z0-9_-]+)/); if (m) D.q('DELETE FROM admin_sessions WHERE token_hash = ?').run(sha(m[1])); send(res, 200, { ok: true }, { 'Set-Cookie': adminCookie(req, '', 0) }); },
    // First time, or a forgotten password: a one-hour link is emailed, only ever to an address in ADMIN_EMAILS. The reply is the same either way.
    'POST /api/admin/setup': async req => {
      const b = await json(req); throttle(req.socket.remoteAddress, 'admin-setup'); const email = String(b.email || '').trim().toLowerCase(); const now = Date.now();
      if (adminEmails().includes(email)) {
        let a = D.q('SELECT * FROM admins WHERE email = ?').get(email);
        if (!a) { D.q('INSERT INTO admins (id, email, created_at) VALUES (?, ?, ?)').run(id('a_'), email, now); a = D.q('SELECT * FROM admins WHERE email = ?').get(email); }
        if (!(a.setup_expires && a.setup_expires - 3600e3 > now - 60e3)) { // at most one link a minute
          const t = randomBytes(32).toString('base64url'); D.q('UPDATE admins SET setup_hash = ?, setup_expires = ? WHERE id = ?').run(sha(t), now + 3600e3, a.id);
          await mail('admin-setup', { to: email, ...adminSetupEmail({ url: linkFor(req, '/admin/set/' + t) }) });
        }
      }
      return { ok: true };
    },
    'POST /api/admin/set-password': async (req, res) => {
      const b = await json(req); throttle(req.socket.remoteAddress, 'admin-setup'); const pw = String(b.password || '');
      if (pw.length < 12) bad('Please use at least 12 characters for the admin password.');
      const a = D.q('SELECT * FROM admins WHERE setup_hash = ? AND setup_expires > ?').get(sha(String(b.token || '')), Date.now());
      if (!a || !adminEmails().includes(a.email)) bad('This link has expired or was already used. Ask for a new one on the admin sign-in page.', 400);
      D.q('UPDATE admins SET password_hash = ?, setup_hash = NULL, setup_expires = NULL WHERE id = ?').run(await hashPassword(pw), a.id);
      D.q('DELETE FROM admin_sessions WHERE admin_id = ?').run(a.id); audit(a, 'set password');
      send(res, 200, { admin: { email: a.email } }, { 'Set-Cookie': await startAdminSession(req, a) });
    },
    /* ---- admin actions ---- */
    'POST /api/admin/family/:id/trial-reminder': async (req, res, [fid]) => { const a = needAdmin(req); const f = adminFamily(fid);
      if (f.plan_status !== 'trial') bad('Only families on the free trial get a trial reminder.'); if (!f.email_verified_at) bad('This family hasn\'t confirmed their email address yet.');
      const out = await sendTrialEnding(f); audit(a, 'trial reminder', f.email, out.sent ? 'sent' : out.reason); return { ok: true, sent: !!out.sent, reason: out.reason, to: f.email }; },
    'GET /api/admin/trial-reminders': req => { needAdmin(req); return { due: trialsDue().map(f => ({ id: f.id, name: f.parent_name, email: f.email, trialEnds: f.trial_ends, reminded: mailedAlready('trial-ending', f.id) })) }; },
    'POST /api/admin/trial-reminders': async req => { const a = needAdmin(req); let sent = 0, skipped = 0;
      for (const f of trialsDue()) { if (mailedAlready('trial-ending', f.id)) { skipped++; continue; } const r = await sendTrialEnding(f); if (r.sent) sent++; else skipped++; }
      audit(a, 'trial reminders (all due)', null, `${sent} sent, ${skipped} skipped`); return { ok: true, sent, skipped }; },
    'POST /api/admin/voices/:who': async (req, res, [who]) => { const a = needAdmin(req); if (!CAST[who]) bad('Unknown tutor', 404);
      const v = String((await json(req)).voiceId || '').trim(); if (v && !/^[A-Za-z0-9]{10,40}$/.test(v)) bad('That doesn\'t look like an ElevenLabs voice ID (letters and numbers, from the voice\'s page in ElevenLabs).');
      if (v) D.q('INSERT INTO settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by').run('voice.' + who, v, Date.now(), a.email);
      else D.q('DELETE FROM settings WHERE key = ?').run('voice.' + who);
      setVoiceOverride(who, v || null); audit(a, v ? 'voice changed' : 'voice reset', who, v || 'back to the server setting'); return voiceLog(); },
    'POST /api/admin/voice-sample': async (req, res) => { needAdmin(req); const b = await json(req); const who = String(b.who || ''); if (!CAST[who]) bad('Unknown tutor', 404);
      const out = await speech(who, String(b.text || `Hello, I'm ${CAST[who].name}.`).slice(0, 300), { fetchImpl: voiceFetch });
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': out.audio.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(out.audio); },
    'GET /api/admin/email/:id': (req, res, [eid]) => { needAdmin(req); const e = D.q('SELECT e.*, f.parent_name FROM email_log e LEFT JOIN families f ON f.id = e.family_id WHERE e.id = ?').get(Number(eid)); if (!e) bad('Email not found', 404); return { email: e }; },
    'GET /api/admin/activity': req => { needAdmin(req); return { events: activity() }; },
    'GET /api/admin/overview': req => { needAdmin(req); return adminMetrics(adminInput()); },
    'GET /api/admin/all': req => { needAdmin(req); return adminAll(); },
    'GET /api/admin/health': req => { needAdmin(req); return adminHealth(); },
    'GET /api/admin/voices': req => { needAdmin(req); return voiceLog(); },
    'GET /api/voice': req => { need(req); return voiceStatus(); },
    'POST /api/voice': async (req, res) => {
      const u = need(req); const b = await json(req); const who = String(b.who || ''); const text = String(b.text || '');
      const out = await speech(who, text, { guard: () => voiceGuard(u), fetchImpl: voiceFetch });
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': out.audio.length, 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'X-Voice-Cached': out.cached ? '1' : '0' }); res.end(out.audio);
    },
    'GET /api/admin/family/:id': (req, res, [fid]) => { needAdmin(req); const f = adminFamily(fid); const input = adminInput(); const x = members(input).find(m => m.id === fid);
      return { member: x, family: { id: f.id, name: f.parent_name, email: f.email, created: f.created_at, demo: !!f.is_demo, tier: f.plan_tier, cycle: f.plan_cycle, status: f.plan_status, trialEnds: f.trial_ends, renewsAt: f.renews_at, cancelAt: f.cancel_at, extraSeats: f.extra_seats, addOns: JSON.parse(f.add_ons || '[]'), payment: f.payment_label, stripe: !!f.stripe_customer_id, verified: !!f.email_verified_at, lastSeen: f.last_seen_at },
        children: D.q('SELECT id, name, year, created_at, doc FROM children WHERE family_id = ? ORDER BY created_at').all(fid).map(k => { const d = JSON.parse(k.doc); const lg = d.log || [];
          return { id: k.id, name: k.name, year: k.year, created: k.created_at, exams: d.exams || [], setting: d.schedule?.setting || null, answers: lg.length, correct: lg.filter(l => l.c).length, mins: Math.round(lg.reduce((t, l) => t + (l.s || 0), 0) / 60), last: lg.length ? Math.max(...lg.map(l => l.d)) : null, streak: d.streak?.n || d.streak || 0, level: d.trial?.report?.level || null }; }),
        invoices: D.q('SELECT number, created_at, amount_pence, status, description FROM invoices WHERE family_id = ? ORDER BY created_at DESC LIMIT 24').all(fid),
        emails: D.q('SELECT kind, subject, status, created_at FROM email_log WHERE family_id = ? ORDER BY id DESC LIMIT 40').all(fid),
        skillReports: D.q('SELECT COUNT(*) n FROM skill_reports WHERE family_id = ?').get(fid).n,
        errors: D.q('SELECT source, message, url, created_at FROM errors WHERE user_id = ? ORDER BY id DESC LIMIT 15').all(f.uid) };
    },
    'POST /api/admin/family/:id/reset-link': async (req, res, [fid]) => { needAdmin(req); const f = adminFamily(fid); if (f.is_demo) bad('Not for the demo family.');
      const t = newToken(f.uid, 'reset', 3600e3); const out = await mail('reset', { to: f.email, ...resetEmail({ name: f.uname, url: linkFor(req, '/reset/' + t) }), familyId: fid }); audit(adminAuth(req), 'password reset link', f.email); return { ok: true, sent: !!out.sent, to: f.email }; },
    'POST /api/admin/family/:id/verify-link': async (req, res, [fid]) => { needAdmin(req); const f = adminFamily(fid); if (f.email_verified_at) return { ok: true, already: true };
      const out = await sendVerify(req, D.q('SELECT * FROM users WHERE id = ?').get(f.uid)); return { ok: true, sent: !!out.sent, to: f.email }; },
    'POST /api/admin/family/:id/extend-trial': async (req, res, [fid]) => { needAdmin(req); const f = adminFamily(fid); const days = Math.round(Number((await json(req)).days));
      if (!(days >= 1 && days <= 14)) bad('Choose between 1 and 14 days.'); if (!['trial'].includes(f.plan_status)) bad('Only families on the free trial can have it extended.');
      const ends = Math.max(f.trial_ends || 0, Date.now()) + days * DAY; D.q('UPDATE families SET trial_ends = ?, renews_at = ?, updated_at = ? WHERE id = ?').run(ends, ends, Date.now(), fid); audit(adminAuth(req), 'trial extended', f.email, `${days} day${days > 1 ? 's' : ''}`); return { ok: true, trialEnds: ends }; },
    'GET /api/admin/emails': req => { needAdmin(req); const u = new URL(req.url, 'http://x'); const kind = u.searchParams.get('kind') || ''; const q = (u.searchParams.get('q') || '').toLowerCase(); const failed = u.searchParams.get('failed') === '1';
      const rows = D.q(`SELECT id, kind, to_addr, subject, status, created_at, family_id FROM email_log WHERE (? = '' OR kind = ?) ${failed ? "AND status != 'sent'" : ''} AND (? = '' OR lower(to_addr) LIKE ? OR lower(subject) LIKE ?) ORDER BY id DESC LIMIT 300`).all(kind, kind, q, '%' + q + '%', '%' + q + '%');
      return { emails: rows, kinds: D.q('SELECT kind, COUNT(*) n FROM email_log GROUP BY kind ORDER BY n DESC').all() }; },
    'POST /api/ai/hint': async req => {
      const u = need(req); aiGuard(u); const b = await json(req);
      if (typeof b.prompt !== 'string' || !b.prompt.trim()) bad('Missing question');
      const q = { topic: String(b.topic || '').slice(0, 80), subject: String(b.subject || '').slice(0, 20), prompt: b.prompt.slice(0, 1500), passage: b.passage ? String(b.passage).slice(0, 3000) : null,
        choices: Array.isArray(b.choices) ? b.choices.slice(0, 6).map(x => String(x).slice(0, 200)) : null, answer: b.answer ? String(b.answer).slice(0, 200) : null, method: Array.isArray(b.method) ? b.method.slice(0, 6).map(x => String(x).slice(0, 400)) : null };
      return { hint: await aiHint(q) };
    },
    'POST /api/ai/insights': async req => {
      const u = need(req); aiGuard(u); const b = await json(req); const facts = b.facts && typeof b.facts === 'object' ? b.facts : bad('Missing facts');
      const kind = facts.kind === 'plan' ? 'plan' : 'report'; const text = JSON.stringify(facts); if (text.length > 12000) bad('Too much data');
      const out = await aiInsights(kind, facts); return { summary: String(out.summary || ''), actions: (out.actions || []).map(String).slice(0, 6) };
    },
    'POST /api/signup': async (req, res) => {
      const b = await json(req); throttle(req.socket.remoteAddress);
      const email = String(b.email || '').trim().toLowerCase(); const name = String(b.name || '').trim().slice(0, 80);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad('Please enter a valid email address.');
      if (!name) bad('Please enter your name.');
      if (String(b.password || '').length < 8) bad('Please use a password of at least 8 characters.');
      if (D.q('SELECT 1 FROM users WHERE email = ?').get(email)) bad('An account with that email already exists. Try logging in.', 409);
      const fid = id('f_'), uid = id('u_'), now = Date.now(), demo = email === DEMO_EMAIL ? 1 : 0;
      const pwHash = await hashPassword(String(b.password));
      D.tx(() => {
        D.q('INSERT INTO families (id, parent_name, created_at, is_demo, plan_tier, plan_cycle, plan_status, trial_ends, renews_at, extra_seats) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(fid, name, now, demo, demo ? 'family' : 'solo', demo ? 'yearly' : 'monthly', demo ? 'active' : 'trial', trialEndFrom(now), demo ? now + 200 * DAY : trialEndFrom(now), demo ? 1 : 0);
        D.q('INSERT INTO users (id, email, name, password_hash, family_id, created_at, email_verified_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(uid, email, name, pwHash, fid, now, demo ? now : null);
      });
      const user = D.q('SELECT * FROM users WHERE id = ?').get(uid);
      send(res, 201, me(user), { 'Set-Cookie': await startSession(req, user) });
      if (!demo) { // after the response: a slow email provider never delays sign-up
        const w = welcomeEmail({ parentName: name, trialEnds: trialEndFrom(now), appUrl: linkFor(req, '/parent/add'), verifyUrl: linkFor(req, '/verify/' + newToken(uid, 'verify', 7 * DAY)), email, loginUrl: linkFor(req, '/login'), forgotUrl: linkFor(req, '/forgot') }); mail('welcome', { to: email, ...w, familyId: fid }).catch(() => {});
        const total = D.q('SELECT COUNT(*) n FROM families WHERE is_demo = 0').get().n; const a = adminSignupEmail({ parentName: name, email, at: now, totalFamilies: total });
        for (const to of adminEmails()) mail('admin-signup', { to, ...a, familyId: fid }).catch(() => {});
      }
    },
    'POST /api/login': async (req, res) => {
      const b = await json(req); throttle(req.socket.remoteAddress);
      const user = D.q('SELECT * FROM users WHERE email = ?').get(String(b.email || '').trim().toLowerCase());
      if (!user || !(await checkPassword(String(b.password || ''), user.password_hash))) bad('That email and password don\'t match an account.', 401);
      attempts.delete('login:' + req.socket.remoteAddress);
      send(res, 200, me(user), { 'Set-Cookie': await startSession(req, user) });
    },
    'POST /api/logout': (req, res) => { const m = (req.headers.cookie || '').match(/sw_session=([A-Za-z0-9_-]+)/); if (m) D.q('DELETE FROM sessions WHERE token_hash = ?').run(sha(m[1])); send(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, '', 0) }); },
    'POST /api/verify-password': async req => { const u = need(req); const b = await json(req); if (!(await checkPassword(String(b.password || ''), u.password_hash))) bad('That password isn\'t right.', 401); return { ok: true }; },
    // Practice papers (PDF). Paper 1 of each subject is free for anyone; the rest need a signed-in family with a live
    // trial or plan. Files live outside the public folders (papers/ is blocked from static serving) and only come through here.
    'GET /api/papers/:subject/:file': async (req, res, [key, file]) => {
      const s = paperSubject(key), m = /^(\d{2})(-answers)?$/.exec(file || ''); const no = m ? +m[1] : 0;
      if (!s || !m || no < 1 || no > PAPER_COUNT) bad('Not found', 404);
      if (!isFreePaper(no)) {
        const u = auth(req); const go = to => { res.writeHead(303, { Location: to, 'Cache-Control': 'no-store' }); res.end(); };
        if (!u) return go('/app.html#/login');
        const f = fam(u); const now = Date.now();
        const live = f.is_demo || ['active', 'cancelling', 'past_due'].includes(f.plan_status) || (f.plan_status === 'trial' && f.trial_ends > now);
        if (!live) return go('/app.html#/parent/billing');
      }
      const name = paperFileName(s, no, !!m[2]); let data;
      try { data = await readFile(join(ROOT, 'papers', s.key, name)); } catch { bad('That paper is not available yet.', 404); }
      res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': data.length, 'Content-Disposition': `inline; filename="${name}"`,
        'Cache-Control': isFreePaper(no) ? 'public, max-age=86400' : 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
      res.end(data);
    },
    'GET /api/me': req => me(need(req)),
    /* ---------- account: verify email, reset/change password, export, delete ---------- */
    'POST /api/email/verify': async req => { const b = await json(req); throttle(req.socket.remoteAddress, 'verify'); const u = useToken(b.token, 'verify'); D.q('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?').run(Date.now(), u.id); return { ok: true, email: u.email }; },
    'POST /api/email/verify/send': async req => {
      const u = need(req); if (verified(u)) return { ok: true, already: true };
      if (recentToken(u.id, 'verify', 60e3)) bad('We\'ve just sent one. Please check your inbox (and spam folder), or try again in a minute.', 429);
      const out = await sendVerify(req, u); return { ok: true, sent: !!out.sent, to: u.email };
    },
    'POST /api/password/forgot': async req => {
      const b = await json(req); throttle(req.socket.remoteAddress, 'reset');
      const u = D.q('SELECT * FROM users WHERE email = ?').get(String(b.email || '').trim().toLowerCase());
      // The same answer whether or not the account exists, so this can't be used to find out who has an account.
      if (u && u.email !== DEMO_EMAIL && !recentToken(u.id, 'reset', 60e3)) { const t = newToken(u.id, 'reset', 3600e3); await mail('reset', { to: u.email, ...resetEmail({ name: u.name, url: linkFor(req, '/reset/' + t) }), familyId: u.family_id }); }
      return { ok: true };
    },
    'POST /api/password/reset': async (req, res) => {
      const b = await json(req); throttle(req.socket.remoteAddress, 'reset'); if (String(b.password || '').length < 8) bad('Please use a password of at least 8 characters.');
      const u = useToken(b.token, 'reset'); const now = Date.now();
      // Opening the emailed link proves the address is theirs, so it also counts as confirming the email.
      D.q('UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?').run(await hashPassword(String(b.password)), now, u.id);
      D.q('DELETE FROM sessions WHERE user_id = ?').run(u.id); D.q("UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND kind = 'reset' AND used_at IS NULL").run(now, u.id);
      mail('password-changed', { to: u.email, ...passwordChangedEmail({ name: u.name }), familyId: u.family_id }).catch(() => {});
      const fresh = D.q('SELECT * FROM users WHERE id = ?').get(u.id); send(res, 200, me(fresh), { 'Set-Cookie': await startSession(req, fresh) });
    },
    'POST /api/password/change': async req => {
      const u = need(req); const b = await json(req); throttle(u.id, 'change');
      if (!(await checkPassword(String(b.current || ''), u.password_hash))) bad('Your current password isn\'t right.', 401);
      if (String(b.password || '').length < 8) bad('Please use a password of at least 8 characters.');
      D.q('UPDATE users SET password_hash = ? WHERE id = ?').run(await hashPassword(String(b.password)), u.id);
      const m = (req.headers.cookie || '').match(/(?:^|;\s*)sw_session=([A-Za-z0-9_-]+)/); D.q('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(u.id, m ? sha(m[1]) : '');
      mail('password-changed', { to: u.email, ...passwordChangedEmail({ name: u.name }), familyId: u.family_id }).catch(() => {});
      return { ok: true };
    },
    'GET /api/account/export': (req, res) => {
      const u = need(req); const f = fam(u); const kids = D.q('SELECT * FROM children WHERE family_id = ? ORDER BY created_at').all(f.id); const ids = kids.map(k => k.id);
      const per = (sql, map = x => x) => ids.flatMap(cid => D.q(sql).all(cid)).map(map);
      const out = { exportedAt: new Date().toISOString(), about: 'Everything KitePrep stores about your family. Payment card details are held by Stripe, not by us. Whiteboard pictures are listed here; download them from each whiteboard.',
        account: { name: u.name, email: u.email, created: new Date(u.created_at).toISOString(), emailVerified: verified(u) }, family: familyDoc(D, f, u),
        children: kids.map(k => ({ id: k.id, name: k.name, year: k.year, created: new Date(k.created_at).toISOString(), learningRecord: JSON.parse(k.doc) })),
        answers: per('SELECT child_id, topic, correct, seconds, answered_at FROM answers WHERE child_id = ? ORDER BY answered_at'),
        mocks: per('SELECT child_id, exam, correct, total, pct, seconds, taken_at FROM mocks WHERE child_id = ? ORDER BY taken_at'),
        monthlyReports: per('SELECT child_id, month, created_at, emailed_at, data FROM reports WHERE child_id = ?', r => ({ ...r, data: JSON.parse(r.data) })),
        readinessReports: per('SELECT child_id, created_at, emailed_at, data FROM trial_reports WHERE child_id = ?', r => ({ ...r, data: JSON.parse(r.data) })),
        whiteboards: D.q('SELECT id, child_id, title, mode, created_at, updated_at, doc FROM boards WHERE family_id = ?').all(f.id).map(b => ({ ...b, doc: JSON.parse(b.doc), pictures: D.q('SELECT id, mime, bytes, created_at FROM board_assets WHERE board_id = ?').all(b.id) })),
        skillsStudioReports: D.q('SELECT * FROM skill_reports WHERE family_id = ? ORDER BY created_at').all(f.id).map(skillJson),
        aiWorkingChecks: per('SELECT child_id, topic, status, misconceptions, source, corrected, created_at FROM board_checks WHERE child_id = ?', r => ({ ...r, misconceptions: JSON.parse(r.misconceptions) })),
        emailsSent: D.q('SELECT kind, subject, status, created_at FROM email_log WHERE family_id = ? ORDER BY id').all(f.id) };
      send(res, 200, out, { 'Content-Disposition': `attachment; filename="kiteprep-data-${new Date().toISOString().slice(0, 10)}.json"` });
    },
    'POST /api/account/delete': async (req, res) => {
      const u = need(req); const b = await json(req); throttle(u.id, 'delete'); const f = fam(u);
      if (f.is_demo) bad('The demo account can\'t be deleted.', 403);
      if (String(b.confirm || '') !== 'DELETE') bad('Please type DELETE to confirm.');
      if (!(await checkPassword(String(b.password || ''), u.password_hash))) bad('That password isn\'t right.', 401);
      if (f.stripe_subscription_id && stripeEnabled()) { try { await stripe('DELETE', `subscriptions/${f.stripe_subscription_id}`); } catch (e) { if (e.status !== 404) bad('We couldn\'t cancel your subscription with our payment provider, so nothing has been deleted. Please try again, or contact us.', 502); } }
      D.tx(() => { D.q('DELETE FROM email_log WHERE family_id = ?').run(f.id); D.q('UPDATE errors SET user_id = NULL WHERE user_id = ?').run(u.id); D.q('DELETE FROM families WHERE id = ?').run(f.id); });
      if (verified(u)) sendEmail({ to: u.email, ...accountDeletedEmail({ name: u.name }) }).catch(() => {}); // not logged: we keep no record of the address
      send(res, 200, { ok: true, deleted: true }, { 'Set-Cookie': cookie(req, '', 0) });
    },
    // Live library questions, for every signed-in family (pupils practise them alongside the built-in questions).
    'GET /api/questions': req => { need(req); return { questions: D.q("SELECT * FROM library_questions WHERE status = 'live' ORDER BY created_at").all().map(libRow).map(({ author, ...q }) => q) }; },
    'GET /api/admin/questions': req => { needAdmin(req); return { questions: D.q('SELECT * FROM library_questions ORDER BY updated_at DESC').all().map(libRow) }; },
    'POST /api/admin/questions': async req => { const u = needAdmin(req); const id = libSave(libCheck(await json(req)), u.email); return { question: libRow(D.q('SELECT * FROM library_questions WHERE id = ?').get(id)) }; },
    'PUT /api/admin/questions/:id': async (req, res, [qid]) => { const u = needAdmin(req); if (!D.q('SELECT 1 FROM library_questions WHERE id = ?').get(qid)) bad('Question not found', 404); libSave(libCheck(await json(req)), u.email, qid); return { question: libRow(D.q('SELECT * FROM library_questions WHERE id = ?').get(qid)) }; },
    'DELETE /api/admin/questions/:id': (req, res, [qid]) => { needAdmin(req); D.q('DELETE FROM library_questions WHERE id = ?').run(qid); return { ok: true }; },
    // Spreadsheet import: each row is checked on its own; good rows are saved (or update the row with the same id), bad rows are reported.
    'POST /api/admin/questions/import': async req => {
      const u = needAdmin(req); const b = JSON.parse(await rawBody(req, 8e6) || '{}'); const rows = Array.isArray(b.questions) ? b.questions.slice(0, 3000) : bad('No questions to import.');
      let added = 0, updated = 0; const errors = [];
      D.tx(() => { for (const [i, r] of rows.entries()) { try { const q = validateQuestion(r, { topics: TOPICS, subtopics: SUBTOPICS }); const exists = r.id && D.q('SELECT 1 FROM library_questions WHERE id = ?').get(r.id); libSave(q, u.email, r.id || null); exists ? updated++ : added++; } catch (e) { errors.push({ row: r.row || i + 2, message: e.message }); } } });
      return { added, updated, errors };
    },
    // Free readiness check: email the report to a parent who asked for it. The score is recomputed from the answers on
    // the server, so the email never contains text sent by the browser.
    'POST /api/leads': async req => {
      const b = await json(req); throttle(req.socket.remoteAddress, 'lead');
      const email = String(b.email || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) bad('Please enter a valid email address.');
      if (b.consent !== true) bad('Please tick the box to say we can email you the report.');
      const r = resultFromSummary(b.result, Object.keys(TOPICS)); if (!r) bad('Missing results.');
      const recent = D.q('SELECT COUNT(*) n FROM leads WHERE email = ? AND created_at > ?').get(email, Date.now() - DAY).n; if (recent >= 3) bad('We\'ve already sent a few reports to this address today. Please try again tomorrow.', 429);
      const token = randomBytes(18).toString('base64url'); const lid = 'ld_' + randomBytes(9).toString('base64url');
      D.q('INSERT INTO leads (id, email, tips, year, exam, overall, result, unsub_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(lid, email, b.tips === true ? 1 : 0, r.year, r.exam, r.overall, JSON.stringify(r), sha(token), Date.now());
      const focus = [...new Set(r.subjects.flatMap(x => x.missed))].filter(t => TOPICS[t]).slice(0, 5).map(t => ({ title: TOPICS[t].title, tip: TOPICS[t].lesson.tip }));
      const e = checkReportEmail(r, { steps: nextSteps(r), focus, appUrl: `${origin(req)}/app.html#/signup`, checkUrl: `${origin(req)}/check.html`, unsubUrl: `${origin(req)}/api/leads/unsubscribe?t=${token}` });
      const out = await mail('check-report', { to: email, ...e }); return { ok: true, sent: !!out.sent };
    },
    'GET /api/leads/unsubscribe': (req, res, _, url) => {
      const t = String(url.searchParams.get('t') || ''); const hit = t && D.q('SELECT id, email FROM leads WHERE unsub_hash = ?').get(sha(t));
      if (hit) D.q('UPDATE leads SET tips = 0, unsubscribed_at = ? WHERE email = ?').run(Date.now(), hit.email);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Unsubscribed · KitePrep</title><body style="font-family:system-ui,sans-serif;max-width:520px;margin:60px auto;padding:0 16px;line-height:1.5"><h1>${hit ? 'You won\'t hear from us again' : 'This link has expired'}</h1><p>${hit ? 'We won\'t send any more emails to this address about the readiness check.' : 'If you keep receiving emails, write to hello@kiteprep.com.'}</p><p><a href="/">Back to KitePrep</a></p></body>`);
    },
    'GET /api/admin/leads': req => { needAdmin(req); const since = Date.now() - 30 * DAY; return { total: D.q('SELECT COUNT(*) n FROM leads').get().n, last30: D.q('SELECT COUNT(*) n FROM leads WHERE created_at > ?').get(since).n, tips: D.q('SELECT COUNT(*) n FROM leads WHERE tips = 1').get().n, signedUp: D.q('SELECT COUNT(DISTINCT l.email) n FROM leads l JOIN users u ON u.email = l.email').get().n, recent: D.q('SELECT email, year, exam, overall, tips, created_at FROM leads ORDER BY created_at DESC LIMIT 50').all() }; },
    'POST /api/errors': async req => {
      const ip = req.socket.remoteAddress; const now = Date.now(); const h = (errHits.get(ip) || []).filter(t => now - t < 3600e3); if (h.length >= 30) return { ok: true, dropped: true }; h.push(now); errHits.set(ip, h);
      const b = JSON.parse(await rawBody(req, 16e3) || '{}'); logError('browser', b.message || 'Unknown error', { detail: b.detail, url: b.url, agent: req.headers['user-agent'], userId: auth(req)?.id || null }); return { ok: true };
    },
    'GET /api/admin/errors': req => { needAdmin(req); const since = Date.now() - 7 * DAY; return { errors: D.q('SELECT id, source, message, detail, url, agent, created_at FROM errors ORDER BY id DESC LIMIT 100').all(), week: D.q('SELECT source, COUNT(*) n FROM errors WHERE created_at > ? GROUP BY source').all(since) }; },
    'PUT /api/family': async req => {
      const u = need(req); const b = await json(req);
      if (Array.isArray(b.rewardGoals)) D.q('UPDATE families SET reward_goals = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(b.rewardGoals.slice(0, 50)), Date.now(), u.family_id);
      if (b.parentName) D.q('UPDATE families SET parent_name = ? WHERE id = ?').run(String(b.parentName).slice(0, 80), u.family_id);
      if (typeof b.emailReports === 'boolean') D.q('UPDATE families SET email_reports = ? WHERE id = ?').run(b.emailReports ? 1 : 0, u.family_id);
      return { family: familyDoc(D, fam(u), u) };
    },
    'PUT /api/children/:id': async (req, res, [cid]) => {
      const u = need(req); const b = await json(req); const doc = b.doc; const f = fam(u);
      if (!doc || doc.id !== cid || !/^c_[A-Za-z0-9_-]{4,40}$/.test(cid)) bad('Invalid child record');
      const name = String(doc.name || '').trim().slice(0, 30) || bad('Child needs a name'); const year = Math.max(1, Math.min(8, doc.year | 0));
      doc.familyId = f.id; const now = Date.now(); const existing = D.q('SELECT family_id FROM children WHERE id = ?').get(cid);
      if (existing && existing.family_id !== f.id) bad('Child not found', 404);
      if (!existing) {
        const n = D.q('SELECT COUNT(*) n FROM children WHERE family_id = ?').get(f.id).n;
        if (n >= seats(f)) bad(`Your plan has ${seats(f)} child place${seats(f) > 1 ? 's' : ''}. Add a sibling place first.`, 402);
        D.q('INSERT INTO children (id, family_id, name, year, exam_key, doc, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(cid, f.id, name, year, examKey(doc.exams), JSON.stringify(doc), now, now);
      } else D.q('UPDATE children SET name = ?, year = ?, exam_key = ?, doc = ?, updated_at = ? WHERE id = ?').run(name, year, examKey(doc.exams), JSON.stringify(doc), now, cid);
      return { ok: true, updatedAt: now };
    },
    'DELETE /api/children/:id': (req, res, [cid]) => { const u = need(req); childOf(u, cid); D.q('DELETE FROM children WHERE id = ?').run(cid); return { ok: true }; },
    'POST /api/answers': async req => {
      const u = need(req); const b = await json(req); const list = Array.isArray(b.answers) ? b.answers.slice(0, 500) : []; let saved = 0;
      const kids = new Map(D.q('SELECT id, year, exam_key FROM children WHERE family_id = ?').all(u.family_id).map(k => [k.id, k]));
      D.tx(() => { for (const a of list) { const k = kids.get(a.childId); if (!k || typeof a.topic !== 'string') continue;
        const r = D.q('INSERT OR IGNORE INTO answers (child_id, topic, correct, seconds, answered_at, year, exam_key, client_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .run(k.id, a.topic.slice(0, 40), a.correct ? 1 : 0, Math.max(0, Math.min(3600, +a.seconds || 0)), +a.at || Date.now(), k.year, k.exam_key, String(a.id || id('a_'))); saved += r.changes; } });
      return { saved };
    },
    'POST /api/mocks': async req => {
      const u = need(req); const b = await json(req); const k = childOf(u, b.childId);
      D.q('INSERT OR IGNORE INTO mocks (id, child_id, exam, exam_key, year, correct, total, pct, seconds, taken_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(String(b.id), k.id, String(b.exam), k.exam_key, k.year, b.correct | 0, Math.max(1, b.total | 0), Math.round((b.correct | 0) / Math.max(1, b.total | 0) * 1000) / 10, +b.seconds || 0, Date.now());
      return { ok: true };
    },
    // Real cohort statistics: other children (not demo accounts) in the same school year preparing for the same exam.
    'GET /api/cohort': (req, res, _, url) => {
      const u = need(req); const k = childOf(u, url.searchParams.get('childId'));
      const rows = D.q(`SELECT a.topic, a.child_id, AVG(a.correct) * 100 acc, AVG(a.seconds) secs, COUNT(*) n FROM answers a JOIN children c ON c.id = a.child_id JOIN families f ON f.id = c.family_id
        WHERE a.exam_key = ? AND a.year = ? AND f.is_demo = 0 AND a.answered_at > ? GROUP BY a.topic, a.child_id HAVING COUNT(*) >= 5`).all(k.exam_key, k.year, Date.now() - 365 * DAY);
      const topics = {};
      for (const r of rows) (topics[r.topic] ||= []).push(r);
      const out = {}; for (const [t, list] of Object.entries(topics)) { const accs = list.map(r => r.acc); const mean = accs.reduce((a, b) => a + b, 0) / accs.length; const sd = Math.sqrt(accs.reduce((a, b) => a + (b - mean) ** 2, 0) / accs.length) || 12;
        out[t] = { n: list.length, mean: Math.round(mean), sd: Math.max(6, Math.round(sd)), time: Math.round(list.reduce((a, r) => a + r.secs, 0) / list.length) }; }
      const m = D.q(`SELECT COUNT(*) n, AVG(pct) mean, AVG(pct * pct) sq FROM mocks m JOIN children c ON c.id = m.child_id JOIN families f ON f.id = c.family_id WHERE m.exam_key = ? AND m.year = ? AND f.is_demo = 0`).get(k.exam_key, k.year);
      const size = D.q(`SELECT COUNT(DISTINCT c.id) n FROM children c JOIN families f ON f.id = c.family_id WHERE c.exam_key = ? AND c.year = ? AND f.is_demo = 0`).get(k.exam_key, k.year).n;
      return { examKey: k.exam_key, year: k.year, size, topics: out, mock: m.n ? { n: m.n, mean: m.mean, sd: Math.max(8, Math.sqrt(Math.max(0, m.sq - m.mean * m.mean))) } : null, minChildren: 20 };
    },
    'POST /api/billing/checkout': async req => {
      needStripe(); const u = need(req); const f = fam(u); const choice = validChoice(await json(req));
      if (f.is_demo) bad('The demo family can\'t buy a plan. Create your own account to subscribe.', 403);
      if (f.stripe_subscription_id && f.plan_status !== 'cancelled') bad('You already have a subscription. Change it from Plan & billing.', 409);
      const n = D.q('SELECT COUNT(*) n FROM children WHERE family_id = ?').get(f.id).n;
      if (PLANS[choice.tier].seats + choice.extraSeats < n) bad(`You have ${n} children: choose a plan with enough places.`);
      const { recurring, oneOff } = wantedItems(choice); const P = await prices([...recurring, ...oneOff].map(x => x.key));
      const trialDays = f.plan_status === 'trial' ? Math.floor((f.trial_ends - Date.now()) / DAY) : 0;
      const s = await stripe('POST', 'checkout/sessions', {
        mode: 'subscription', customer: await ensureCustomer(f, u), client_reference_id: f.id,
        line_items: [...recurring, ...oneOff].map(x => ({ price: P[x.key].id, quantity: x.quantity })),
        subscription_data: { metadata: { family_id: f.id }, ...(trialDays >= 1 ? { trial_period_days: trialDays } : {}) },
        metadata: { family_id: f.id }, allow_promotion_codes: true, billing_address_collection: 'auto', customer_update: { address: 'auto', name: 'auto' },
        success_url: `${origin(req)}/app.html#/parent/billing?checkout={CHECKOUT_SESSION_ID}`, cancel_url: `${origin(req)}/app.html#/parent/billing?checkout=cancelled`
      });
      return { url: s.url, id: s.id };
    },
    'POST /api/billing/sync': async req => {
      const u = need(req); const b = await json(req); const f = fam(u);
      if (stripeEnabled() && b.sessionId) {
        const s = await stripe('GET', `checkout/sessions/${encodeURIComponent(b.sessionId)}`);
        if (s.client_reference_id !== f.id) bad('That checkout belongs to another account.', 403);
        if (s.subscription) D.q('UPDATE families SET stripe_subscription_id = ?, stripe_customer_id = ? WHERE id = ?').run(s.subscription, s.customer, f.id);
      }
      if (stripeEnabled()) await syncFamily(f.id);
      return me(u);
    },
    'POST /api/billing/change': async req => {
      needStripe(); const u = need(req); const f = fam(u); const choice = validChoice(await json(req));
      if (!f.stripe_subscription_id) bad('No subscription yet. Choose a plan to start one.', 409);
      const n = D.q('SELECT COUNT(*) n FROM children WHERE family_id = ?').get(f.id).n;
      if (PLANS[choice.tier].seats + choice.extraSeats < n) bad(`You have ${n} children: choose a plan with enough places.`);
      await changeSubscription(f, choice); return me(u);
    },
    // Add a child place: free while in trial (charged when the plan starts), pro rata on an active subscription.
    'POST /api/billing/seats': async req => {
      const u = need(req); const f = fam(u);
      const next = f.plan_tier === 'solo' ? { tier: 'family', extraSeats: 0 } : { tier: 'family', extraSeats: f.extra_seats + 1 };
      if (PLANS.family.seats + next.extraSeats > SIBLING.max) bad(`The Family plan allows up to ${SIBLING.max} children.`);
      if (f.stripe_subscription_id && f.plan_status !== 'cancelled') { needStripe(); await changeSubscription(f, { ...next, cycle: f.plan_cycle, addOns: JSON.parse(f.add_ons).filter(a => ['tutor', 'writing', 'interview'].includes(a)) }); }
      else D.q('UPDATE families SET plan_tier = ?, extra_seats = ? WHERE id = ?').run(next.tier, next.extraSeats, f.id);
      return me(u);
    },
    'POST /api/billing/cancel': async req => { needStripe(); const u = need(req); const f = fam(u); if (!f.stripe_subscription_id) bad('No subscription to cancel.', 409); await stripe('POST', `subscriptions/${f.stripe_subscription_id}`, { cancel_at_period_end: true }); await syncFamily(f.id); return me(u); },
    'POST /api/billing/resume': async req => { needStripe(); const u = need(req); const f = fam(u); if (!f.stripe_subscription_id) bad('No subscription to resume.', 409); await stripe('POST', `subscriptions/${f.stripe_subscription_id}`, { cancel_at_period_end: false }); await syncFamily(f.id); return me(u); },
    'POST /api/billing/portal': async req => {
      needStripe(); const u = need(req); const f = fam(u); if (!f.stripe_customer_id) bad('Choose a plan first.', 409);
      const s = await stripe('POST', 'billing_portal/sessions', { customer: f.stripe_customer_id, return_url: `${origin(req)}/app.html#/parent/billing?checkout=portal` });
      return { url: s.url };
    },
    'POST /api/stripe/webhook': async (req, res) => {
      const raw = await rawBody(req, 1e6);
      if (!verifyWebhook(raw, req.headers['stripe-signature'], webhookSecret)) return send(res, 400, { error: 'Bad signature' });
      const ev = JSON.parse(raw);
      if (D.q('SELECT 1 FROM stripe_events WHERE id = ?').get(ev.id)) return send(res, 200, { duplicate: true });
      const o = ev.data.object; let fid = o.metadata?.family_id || o.client_reference_id;
      if (ev.type === 'checkout.session.completed' && o.subscription && fid) D.q('UPDATE families SET stripe_subscription_id = ?, stripe_customer_id = ? WHERE id = ?').run(o.subscription, o.customer, fid);
      if (!fid && o.customer) fid = D.q('SELECT id FROM families WHERE stripe_customer_id = ?').get(o.customer)?.id;
      if (ev.type === 'customer.subscription.created' && fid && o.id) D.q('UPDATE families SET stripe_subscription_id = COALESCE(stripe_subscription_id, ?) WHERE id = ?').run(o.id, fid);
      if (fid && /^(checkout\.session\.completed|customer\.subscription\.|invoice\.)/.test(ev.type) && stripeEnabled()) await syncFamily(fid);
      D.q('INSERT INTO stripe_events (id, type, received_at) VALUES (?, ?, ?)').run(ev.id, ev.type, Date.now());
      return send(res, 200, { received: true });
    }
  };
  const compiled = Object.entries(routes).map(([k, fn]) => { const [method, path] = k.split(' '); return { method, re: new RegExp('^' + path.replace(/:[a-z]+/g, '([^/]+)') + '$'), fn }; });

  const zcache = new Map();
  async function serveStatic(req, res, url) {
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    if (STATIC_DENY.test(p)) { res.writeHead(404); return res.end('Not found'); }
    const file = normalize(join(ROOT, p)); if (!file.startsWith(ROOT + sep)) { res.writeHead(403); return res.end(); }
    try {
      const data = await readFile(file);
      // Compress text files (brotli or gzip): the app's JavaScript and CSS shrink to about a quarter. Cached in memory until the file changes.
      let body = data, enc = null; const ae = String(req.headers['accept-encoding'] || '');
      if (/\.(js|css|html|svg|json|webmanifest)$/.test(file) && data.length > 1024 && /\b(br|gzip)\b/.test(ae)) {
        const m = (await stat(file)).mtimeMs; let c = zcache.get(file); if (!c || c.m !== m) zcache.set(file, c = { m });
        if (/\bbr\b/.test(ae)) { c.br ||= brotliCompressSync(data, { params: { [ZC.BROTLI_PARAM_QUALITY]: 9 } }); body = c.br; enc = 'br'; } else { c.gz ||= gzipSync(data, { level: 9 }); body = c.gz; enc = 'gzip'; }
      }
      res.writeHead(200, { ...(enc ? { 'Content-Encoding': enc } : {}), Vary: 'Accept-Encoding', 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': extname(file) === '.html' || file.endsWith('sw.js') ? 'no-cache' : 'public, max-age=300',
        'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com; worker-src 'self' blob: https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; form-action 'self' https://checkout.stripe.com" });
      res.end(body);
    } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
  }

  handlerMonthly = monthlyRun; handlerLifecycle = lifecycleRun;
  return async function handler(req, res) {
    const url = new URL(req.url, 'http://local');
    try {
      if (!url.pathname.startsWith('/api/')) return await serveStatic(req, res, url);
      const t0 = performance.now(); res.on('finish', () => { reqLog.push({ t: Date.now(), ms: Math.round(performance.now() - t0), status: res.statusCode }); if (reqLog.length > 5000) reqLog.splice(0, reqLog.length - 5000); });
      const r = compiled.find(c => c.method === req.method && c.re.test(url.pathname)); if (!r) bad('Not found', 404);
      // CSRF guard: browsers can't send this header cross-site without a CORS preflight, which we never allow.
      if (req.method !== 'GET' && url.pathname !== '/api/stripe/webhook' && req.headers['x-studywise'] !== '1') bad('Missing request header', 403);
      const out = await r.fn(req, res, url.pathname.match(r.re).slice(1).map(decodeURIComponent), url);
      if (!res.headersSent && out !== undefined) send(res, 200, out);
    } catch (e) {
      if (e instanceof Anthropic.APIError) { console.error(new Date().toISOString(), 'Anthropic', e.status, e.message); return send(res, e instanceof Anthropic.RateLimitError ? 429 : 503, { error: 'Pip\'s AI helper is busy right now. Please try again in a minute.' }); }
      if (!(e instanceof HttpError) && e.status && (url.pathname.startsWith('/api/ai/') || url.pathname === '/api/voice')) return send(res, e.status, { error: e.message });
      const status = e.status && e.status < 600 ? (e instanceof HttpError ? e.status : 502) : 500;
      if (status >= 500) { console.error(new Date().toISOString(), req.method, url.pathname, e.stripe ? `Stripe: ${e.stripe.message}` : e); logError('server', `${req.method} ${url.pathname}: ${e.stripe ? 'Stripe: ' + e.stripe.message : e.message}`, { detail: e.stack, url: url.pathname }); }
      if (!res.headersSent) send(res, status, { error: e instanceof HttpError ? e.message : status === 502 ? 'We couldn\'t complete that with our payment provider. You have not been charged. Please try again in a few minutes, or contact us if it keeps happening.' : 'Something went wrong on our side. Please try again.' });
    }
  };
}
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
