// Studywise HTTP API + static file server (no framework, no dependencies).
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { familyDoc, examKey } from './db.js';
import { stripe, stripeEnabled, prices, wantedItems, planFromSubscription, verifyWebhook } from './stripe.js';
import { PLANS, SIBLING } from '../assets/js/pricing.js';
import { aiEnabled, aiHint, aiInsights, checkWorking, mockCheck, Anthropic } from './ai.js';
import { validateDoc, docBytes, LIMITS, createDoc } from '../assets/js/whiteboard/model.js';
import { sendEmail, emailEnabled } from './email.js';
import { trialEndFrom, renderTrialReportHTML, trialReportSubject, buildTrialReport, buildDaySummary, renderDaySummaryHTML, daySummarySubject, TRIAL_DAYS } from '../assets/js/trial.js';
import { welcomeEmail, adminSignupEmail, adminDailyEmail, dateReminderEmail, withFooter } from '../assets/js/emails.js';
import { dueReminders } from '../assets/js/dates.js';
import { adminMetrics } from '../assets/js/admin.js';
import { buildMonthlyReport, renderReportHTML, reportSubject, reportText, prevMonthKey, monthKey } from '../assets/js/report.js';

const scrypt = promisify(_scrypt);
const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const DAY = 864e5, SESSION_DAYS = 30;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const STATIC_DENY = /^\/(server|scripts|tests|tools|data|node_modules|\.git|docs)(\/|$)|\/\.|package(-lock)?\.json$/;
const DEMO_EMAIL = 'demo@studywise.app';
const id = (p = '') => p + randomBytes(9).toString('base64url');
const sha = s => createHash('sha256').update(s).digest('hex');

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const bad = (m, s = 400) => { throw new HttpError(s, m); };

async function hashPassword(pw) { const salt = randomBytes(16); const h = await scrypt(pw, salt, 64); return `scrypt$${salt.toString('base64')}$${h.toString('base64')}`; }
async function checkPassword(pw, stored) { const [, s, h] = stored.split('$'); const got = await scrypt(pw, Buffer.from(s, 'base64'), 64); const want = Buffer.from(h, 'base64'); return got.length === want.length && timingSafeEqual(got, want); }

export let handlerMonthly = null, handlerLifecycle = null;
export function createApp(D, { publicUrl = process.env.PUBLIC_URL, webhookSecret = process.env.STRIPE_WEBHOOK_SECRET } = {}) {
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
    if (!s || s.expires_at < Date.now()) return null; return s;
  }
  const need = req => auth(req) || bad('Please log in.', 401);
  // Admins: the email addresses listed in ADMIN_EMAILS (comma separated). They also get sign-up alerts and the daily summary.
  const adminEmails = () => String(process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const isAdmin = user => !!user && adminEmails().includes(user.email);
  const needAdmin = req => { const u = need(req); if (!isAdmin(u)) bad('Admins only.', 403); return u; };
  const appLink = path => publicUrl ? `${publicUrl}/app.html#${path}` : '';
  /** Send an email and record it in email_log (whether or not it was delivered). */
  async function mail(kind, { to, subject, html, text, familyId = null, childId = null, at = Date.now() }) {
    let out; try { out = await sendEmail({ to, subject, html, text }); } catch (e) { out = { sent: false, reason: e.message }; }
    D.q('INSERT INTO email_log (kind, family_id, child_id, to_addr, subject, status, provider_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(kind, familyId, childId, to, subject, out.sent ? 'sent' : String(out.reason || 'failed').slice(0, 200), out.id || null, at);
    return out;
  }
  const mailedAlready = (kind, familyId, childId = null) => !!D.q(`SELECT 1 FROM email_log WHERE kind = ? AND family_id = ? AND ${childId ? 'child_id = ?' : 'child_id IS NULL'} AND status = 'sent'`).get(...[kind, familyId, ...(childId ? [childId] : [])]);
  const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const trialOf = f => { const start = dayStart(f.trial_ends - TRIAL_DAYS * DAY); return { start, end: f.trial_ends, day: Math.min(TRIAL_DAYS, Math.max(1, Math.floor((dayStart(Date.now()) - start) / DAY) + 1)) }; };
  /** Store a readiness report and email it to the parent once. */
  async function storeAndSendReport(k, f, email, report, source) {
    const cur = D.q('SELECT * FROM trial_reports WHERE child_id = ?').get(k.id);
    if (!cur || (cur.no_test && !report.noTest)) D.q('INSERT INTO trial_reports (child_id, family_id, data, level, no_test, source, created_at, emailed_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL) ON CONFLICT(child_id) DO UPDATE SET data = excluded.data, level = excluded.level, no_test = excluded.no_test, source = excluded.source, created_at = excluded.created_at, emailed_at = NULL')
      .run(k.id, f.id, JSON.stringify(report), report.level?.lvl || null, report.noTest ? 1 : 0, source, Date.now());
    const row = D.q('SELECT * FROM trial_reports WHERE child_id = ?').get(k.id); if (row.emailed_at) return { sent: false, reason: 'already-sent', to: email };
    const r = JSON.parse(row.data);
    const out = await mail('readiness', { to: email, subject: trialReportSubject(r), html: withFooter(renderTrialReportHTML(r, { parentName: f.parent_name, appUrl: appLink(`/parent/child/${k.id}/trial`) })), text: `${r.verdict}\n\nOpen Studywise to see ${r.child.name}'s full readiness report.`, familyId: f.id, childId: k.id });
    if (out.sent) D.q('UPDATE trial_reports SET emailed_at = ? WHERE child_id = ?').run(Date.now(), k.id);
    return { ...out, to: email };
  }
  /** Hourly: day-1 summaries at 7pm on day 1, readiness reports when a trial ends, and the admins' 8am summary. */
  async function lifecycleRun(now = Date.now()) {
    const out = { day1: 0, reports: 0, admin: 0 };
    const fams = D.q("SELECT f.*, u.email FROM families f JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0 AND f.plan_status = 'trial' AND f.trial_ends > ?").all(now - 3 * DAY);
    for (const f of fams) {
      const t = trialOf(f); const kids = D.q('SELECT * FROM children WHERE family_id = ? ORDER BY created_at').all(f.id);
      // End of day 1 (from 7pm, and until the end of day 2 if the server was off)
      if (now >= t.start + 19 * 3600e3 && now < t.start + 2 * DAY && now < f.trial_ends) for (const k of kids) {
        if (mailedAlready('day1', f.id, k.id)) continue; const doc = JSON.parse(k.doc); const sum = buildDaySummary(doc, 1, { start: t.start });
        const r = await mail('day1', { to: f.email, subject: daySummarySubject(sum), html: withFooter(renderDaySummaryHTML(sum, { parentName: f.parent_name, appUrl: appLink(`/parent/child/${k.id}/trial`) })), text: `${sum.child.name}: ${sum.questions} questions today. Open Studywise for the full summary.`, familyId: f.id, childId: k.id });
        if (r.sent) out.day1++;
      }
      // Trial over: every child gets a readiness report (built from the trial if the day-3 test wasn't taken)
      if (now >= f.trial_ends) for (const k of kids) {
        const row = D.q('SELECT emailed_at FROM trial_reports WHERE child_id = ?').get(k.id); if (row && row.emailed_at) continue;
        if (D.q("SELECT 1 FROM email_log WHERE kind = 'readiness' AND child_id = ? AND created_at > ?").get(k.id, now - 20 * 3600e3)) continue; // tried recently
        const doc = JSON.parse(k.doc); let rep = doc.trial?.report; let source = 'test';
        if (!row && !rep) { rep = buildTrialReport(doc, null, { start: t.start }, { now }); source = 'server'; }
        const r = await storeAndSendReport(k, f, f.email, rep || JSON.parse(D.q('SELECT data FROM trial_reports WHERE child_id = ?').get(k.id).data), source); if (r.sent) out.reports++;
      }
    }
    // Key-date reminders (deadlines, test days, the times tables check), from 9am, once per event and stage
    if (new Date(now).getHours() >= 9) {
      const rows = D.q("SELECT c.id, c.doc, f.id fid, f.parent_name, f.email_reports, f.plan_status, f.trial_ends, u.email FROM children c JOIN families f ON f.id = c.family_id JOIN users u ON u.family_id = f.id WHERE f.is_demo = 0").all();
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
    // Admins' daily summary at 8am
    const today = dayStart(now);
    if (new Date(now).getHours() >= 8 && adminEmails().length && !D.q("SELECT 1 FROM email_log WHERE kind = 'admin-daily' AND created_at >= ? AND created_at < ?").get(today, today + DAY)) {
      const m = adminMetrics(adminInput(), now); const e = adminDailyEmail(m, { appUrl: appLink('/admin') });
      for (const to of adminEmails()) { const r = await mail('admin-daily', { to, ...e, at: now }); if (r.sent) out.admin++; }
    }
    return out;
  }
  /** Everything the admin metrics need, read from the database. */
  function adminInput() {
    const families = D.q('SELECT f.*, u.email, u.name uname FROM families f JOIN users u ON u.family_id = f.id').all().map(f => ({ id: f.id, name: f.parent_name, email: f.email, created: f.created_at, demo: !!f.is_demo, plan: { tier: f.plan_tier, cycle: f.plan_cycle, status: f.plan_status, trialEnds: f.trial_ends }, extraSeats: f.extra_seats, addOns: JSON.parse(f.add_ons || '[]') }));
    const reports = new Map(D.q('SELECT child_id, data FROM trial_reports').all().map(r => [r.child_id, JSON.parse(r.data)]));
    const children = D.q('SELECT * FROM children').all().map(k => { const doc = JSON.parse(k.doc); if (!doc.trial?.report && reports.has(k.id)) doc.trial = { ...(doc.trial || {}), report: reports.get(k.id) }; return { id: k.id, familyId: k.family_id, name: k.name, year: k.year, created: k.created_at, doc }; });
    return { families, children, emails: D.q('SELECT kind, status, created_at at FROM email_log').all(), checks: D.q('SELECT source, created_at at FROM board_checks').all(), invoices: D.q('SELECT amount_pence, status, created_at at FROM invoices').all().map(i => ({ amount: i.amount_pence / 100, status: i.status, at: i.at })) };
  }
  const fam = user => D.q('SELECT * FROM families WHERE id = ?').get(user.family_id);
  const childOf = (user, cid) => D.q('SELECT * FROM children WHERE id = ? AND family_id = ?').get(cid, user.family_id) || bad('Child not found', 404);
  const seats = f => PLANS[f.plan_tier].seats + (f.plan_tier === 'family' ? f.extra_seats : 0);
  async function startSession(req, user) {
    const token = randomBytes(32).toString('base64url');
    D.q('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(sha(token), user.id, Date.now(), Date.now() + SESSION_DAYS * DAY);
    D.q('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
    return cookie(req, token, SESSION_DAYS * 86400);
  }
  function me(user) {
    const f = fam(user);
    return { user: { email: user.email, name: user.name, admin: isAdmin(user) }, family: familyDoc(D, f, user), children: D.q('SELECT doc FROM children WHERE family_id = ? ORDER BY created_at').all(f.id).map(r => JSON.parse(r.doc)), stripe: stripeEnabled() };
  }
  function throttle(ip) { const now = Date.now(); const a = (attempts.get(ip) || []).filter(t => now - t < 15 * 60e3); if (a.length >= 10) bad('Too many attempts. Please wait 15 minutes and try again.', 429); a.push(now); attempts.set(ip, a); }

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
      const desc = i.lines?.data?.map(l => l.description).filter(Boolean).join(' + ') || i.description || 'Studywise subscription';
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
      WHERE f.is_demo = 0 AND c.created_at < ? AND NOT EXISTS (SELECT 1 FROM reports r WHERE r.child_id = c.id AND r.month = ? AND r.emailed_at IS NOT NULL)`).all(new Date(now.getFullYear(), now.getMonth(), 1).getTime(), key);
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
      const rep = await saveReport(k, key); const out = await emailReport(u, fam(u), k, rep); return { ...out, to: u.email }; },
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
      return storeAndSendReport(k, fam(u), u.email, r, 'test'); },
    'GET /api/trial/report': (req, res, _, url) => { const u = need(req); const k = childOf(u, url.searchParams.get('childId')); const row = D.q('SELECT * FROM trial_reports WHERE child_id = ?').get(k.id);
      return { report: row ? JSON.parse(row.data) : null, emailedAt: row?.emailed_at || null }; },
    'POST /api/trial/email': async req => {
      const u = need(req); const b = await json(req); const k = childOf(u, b.childId); const row = D.q('SELECT data FROM trial_reports WHERE child_id = ?').get(k.id); const r = row ? JSON.parse(row.data) : JSON.parse(k.doc).trial?.report;
      if (!r || !r.level || !r.child) bad('No readiness report yet: it is made after the day-3 readiness test.', 404);
      const f = fam(u); const out = await mail('readiness-resend', { to: u.email, subject: trialReportSubject(r), html: withFooter(renderTrialReportHTML(r, { parentName: f.parent_name, appUrl: appLink(`/parent/child/${k.id}/trial`) })), text: `${r.verdict}\n\nOpen Studywise to see ${r.child.name}'s full readiness report.`, familyId: f.id, childId: k.id });
      return { ...out, to: u.email }; },
    // Admin dashboard (ADMIN_EMAILS only)
    'GET /api/admin/overview': req => { needAdmin(req); return adminMetrics(adminInput()); },
    'GET /api/admin/emails': req => { needAdmin(req); return { emails: D.q('SELECT id, kind, to_addr, subject, status, created_at FROM email_log ORDER BY id DESC LIMIT 100').all() }; },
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
        D.q('INSERT INTO users (id, email, name, password_hash, family_id, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(uid, email, name, pwHash, fid, now);
      });
      const user = D.q('SELECT * FROM users WHERE id = ?').get(uid);
      send(res, 201, me(user), { 'Set-Cookie': await startSession(req, user) });
      if (!demo) { // after the response: a slow email provider never delays sign-up
        const w = welcomeEmail({ parentName: name, trialEnds: trialEndFrom(now), appUrl: appLink('/parent/add') }); mail('welcome', { to: email, ...w, familyId: fid }).catch(() => {});
        const total = D.q('SELECT COUNT(*) n FROM families WHERE is_demo = 0').get().n; const a = adminSignupEmail({ parentName: name, email, at: now, totalFamilies: total });
        for (const to of adminEmails()) mail('admin-signup', { to, ...a, familyId: fid }).catch(() => {});
      }
    },
    'POST /api/login': async (req, res) => {
      const b = await json(req); throttle(req.socket.remoteAddress);
      const user = D.q('SELECT * FROM users WHERE email = ?').get(String(b.email || '').trim().toLowerCase());
      if (!user || !(await checkPassword(String(b.password || ''), user.password_hash))) bad('That email and password don\'t match an account.', 401);
      attempts.delete(req.socket.remoteAddress);
      send(res, 200, me(user), { 'Set-Cookie': await startSession(req, user) });
    },
    'POST /api/logout': (req, res) => { const m = (req.headers.cookie || '').match(/sw_session=([A-Za-z0-9_-]+)/); if (m) D.q('DELETE FROM sessions WHERE token_hash = ?').run(sha(m[1])); send(res, 200, { ok: true }, { 'Set-Cookie': cookie(req, '', 0) }); },
    'POST /api/verify-password': async req => { const u = need(req); const b = await json(req); if (!(await checkPassword(String(b.password || ''), u.password_hash))) bad('That password isn\'t right.', 401); return { ok: true }; },
    'GET /api/me': req => me(need(req)),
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

  async function serveStatic(req, res, url) {
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    if (STATIC_DENY.test(p)) { res.writeHead(404); return res.end('Not found'); }
    const file = normalize(join(ROOT, p)); if (!file.startsWith(ROOT + sep)) { res.writeHead(403); return res.end(); }
    try {
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': extname(file) === '.html' || file.endsWith('sw.js') ? 'no-cache' : 'public, max-age=300',
        'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com; worker-src 'self' blob: https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; form-action 'self' https://checkout.stripe.com" });
      res.end(data);
    } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
  }

  handlerMonthly = monthlyRun; handlerLifecycle = lifecycleRun;
  return async function handler(req, res) {
    const url = new URL(req.url, 'http://local');
    try {
      if (!url.pathname.startsWith('/api/')) return await serveStatic(req, res, url);
      const r = compiled.find(c => c.method === req.method && c.re.test(url.pathname)); if (!r) bad('Not found', 404);
      // CSRF guard: browsers can't send this header cross-site without a CORS preflight, which we never allow.
      if (req.method !== 'GET' && url.pathname !== '/api/stripe/webhook' && req.headers['x-studywise'] !== '1') bad('Missing request header', 403);
      const out = await r.fn(req, res, url.pathname.match(r.re).slice(1).map(decodeURIComponent), url);
      if (!res.headersSent && out !== undefined) send(res, 200, out);
    } catch (e) {
      if (e instanceof Anthropic.APIError) { console.error(new Date().toISOString(), 'Anthropic', e.status, e.message); return send(res, e instanceof Anthropic.RateLimitError ? 429 : 503, { error: 'Pip\'s AI helper is busy right now. Please try again in a minute.' }); }
      if (!(e instanceof HttpError) && e.status && url.pathname.startsWith('/api/ai/')) return send(res, e.status, { error: e.message });
      const status = e.status && e.status < 600 ? (e instanceof HttpError ? e.status : 502) : 500;
      if (status >= 500) console.error(new Date().toISOString(), req.method, url.pathname, e.stripe ? `Stripe: ${e.stripe.message}` : e);
      if (!res.headersSent) send(res, status, { error: e instanceof HttpError ? e.message : status === 502 ? 'We couldn\'t complete that with our payment provider. You have not been charged. Please try again in a few minutes, or contact us if it keeps happening.' : 'Something went wrong on our side. Please try again.' });
    }
  };
}
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
