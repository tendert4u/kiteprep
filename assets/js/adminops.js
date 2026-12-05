// Admin: members, trends, learning and "needs your attention". Pure functions used by the server (from the database)
// and by the app's local preview. Input is the same as adminMetrics (admin.js), with these extra family fields:
//   verified (email confirmed), lastSeen (last sign-in), cancelAt, renewsAt, updated
// `health` (server only) = { integrations: {stripe, email, ai}, errors24: {server, browser}, emailsFailed24, backup: {last, enabled},
//   requests: {n, errors, p95, avg}, memMB, dbMB, library: {draft}, leads7: {n, signedUp} }
import { PLANS } from './pricing.js';
import { mrrOf } from './admin.js';
import { TOPICS } from './data/syllabus.js';
import { SUBJECTS, EXAMS } from './data/exams.js';

const DAY = 864e5;
const PAID = ['active', 'cancelling', 'past_due'];
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const pct = (a, b) => b ? Math.round(a / b * 100) : null;
const real = input => { const fams = (input.families || []).filter(f => !f.demo); const ids = new Set(fams.map(f => f.id)); return { fams, kids: (input.children || []).filter(c => ids.has(c.familyId)) }; };
const log = c => c.doc?.log || [];
export const statusOf = (f, now = Date.now()) => f.plan.status === 'trial' ? (f.plan.trialEnds > now ? 'trial' : 'trial ended') : f.plan.status === 'active' && f.cancelAt ? 'cancelling' : f.plan.status;
export const STATUS_LABEL = { trial: 'In free trial', 'trial ended': 'Trial ended, not paying', active: 'Paying', cancelling: 'Paying, cancelling', past_due: 'Payment failing', cancelled: 'Cancelled' };

/** Every family, newest first, with what an admin needs at a glance. */
export function members(input, now = Date.now()) {
  const { fams, kids } = real(input);
  return fams.map(f => {
    const mine = kids.filter(c => c.familyId === f.id); const lastLearned = Math.max(0, ...mine.flatMap(c => log(c).map(l => l.d)));
    const mins30 = Math.round(mine.reduce((t, c) => t + log(c).filter(l => l.d >= now - 30 * DAY).reduce((s, l) => s + (l.s || 0), 0), 0) / 60);
    const status = statusOf(f, now); const days = Math.floor((now - f.created) / DAY);
    const activity = !mine.length ? 'no child' : !lastLearned ? 'not started' : now - lastLearned < 7 * DAY ? 'active' : now - lastLearned < 30 * DAY ? 'quiet' : 'inactive';
    return { id: f.id, name: f.name, email: f.email, created: f.created, days, status, plan: PAID.includes(f.plan.status) ? `${PLANS[f.plan.tier]?.name || f.plan.tier} ${f.plan.cycle}` : '', mrr: mrrOf(f),
      verified: f.verified !== false, lastSeen: f.lastSeen || null, lastLearned: lastLearned || null, mins30, activity, trialEnds: f.plan.trialEnds || null, cancelAt: f.cancelAt || null, renewsAt: f.renewsAt || null,
      kids: mine.map(c => ({ name: c.name, year: c.year, answers: log(c).length, last: Math.max(0, ...log(c).map(l => l.d)) || null, level: c.doc?.trial?.report?.level?.lvl || null, setting: c.doc?.schedule?.setting || null })) };
  }).sort((a, b) => b.created - a.created);
}

/** Week-by-week and month-by-month trends. */
export function trends(input, now = Date.now()) {
  const { fams, kids } = real(input); const w0 = sod(now) - 83 * DAY; // 12 weeks
  const weeks = Array.from({ length: 12 }, (_, i) => { const a = w0 + i * 7 * DAY, b = a + 7 * DAY; const entries = kids.flatMap(c => log(c).filter(l => l.d >= a && l.d < b).map(l => ({ ...l, k: c.id })));
    return { start: a, signups: fams.filter(f => f.created >= a && f.created < b).length, active: new Set(entries.map(e => e.k)).size, answers: entries.length, hours: Math.round(entries.reduce((t, e) => t + (e.s || 0), 0) / 360) / 10 }; });
  const d = new Date(now); const months = Array.from({ length: 12 }, (_, i) => { const m = new Date(d.getFullYear(), d.getMonth() - 11 + i, 1); const e = new Date(m.getFullYear(), m.getMonth() + 1, 1);
    return { start: m.getTime(), label: m.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), revenue: Math.round((input.invoices || []).filter(x => x.status === 'paid' && x.at >= m.getTime() && x.at < e.getTime()).reduce((t, x) => t + x.amount, 0) * 100) / 100, signups: fams.filter(f => f.created >= m.getTime() && f.created < e.getTime()).length }; });
  const st = {}; for (const f of fams) { const s = statusOf(f, now); st[s] = (st[s] || 0) + 1; }
  const old = fams.filter(f => f.created < now - 28 * DAY); const stillActive = old.filter(f => kids.some(c => c.familyId === f.id && log(c).some(l => l.d >= now - 7 * DAY)));
  const cancelled30 = fams.filter(f => f.plan.status === 'cancelled' && (f.updated || 0) >= now - 30 * DAY).length; const paying = fams.filter(f => PAID.includes(f.plan.status)).length;
  const last = weeks.at(-1), prev = weeks.at(-2);
  return { weeks, months, statuses: Object.entries(st).map(([k, n]) => ({ key: k, label: STATUS_LABEL[k] || k, n })).sort((a, b) => b.n - a.n),
    retention: { base: old.length, active: stillActive.length, pct: pct(stillActive.length, old.length) }, churn: { cancelled30, pct: pct(cancelled30, paying + cancelled30) },
    change: { signups: last.signups - prev.signups, active: last.active - prev.active, hours: Math.round((last.hours - prev.hours) * 10) / 10 } };
}

/** What pupils are learning, how well, and when. */
export function learning(input, now = Date.now()) {
  const { kids } = real(input); const since = now - 30 * DAY; const entries = kids.flatMap(c => log(c).filter(l => l.d >= since));
  const by = (key) => { const m = {}; for (const e of entries) { const k = key(e); if (!k) continue; const x = m[k] ||= { n: 0, ok: 0, s: 0 }; x.n++; x.ok += e.c ? 1 : 0; x.s += e.s || 0; } return m; };
  const subj = by(e => TOPICS[e.topic]?.subject); const top = by(e => TOPICS[e.topic] ? e.topic : null); const hrs = by(e => String(new Date(e.d).getHours()));
  const topics = Object.entries(top).map(([id, x]) => ({ id, title: TOPICS[id].title, subject: SUBJECTS[TOPICS[id].subject]?.short || TOPICS[id].subject, n: x.n, acc: pct(x.ok, x.n) }));
  const count = f => { const m = {}; for (const c of kids) for (const k of [].concat(f(c) ?? [])) m[k] = (m[k] || 0) + 1; return m; };
  return { answers30: entries.length, pupils30: new Set(kids.filter(c => log(c).some(l => l.d >= since)).map(c => c.id)).size,
    subjects: Object.entries(SUBJECTS).map(([k, s]) => ({ key: k, label: s.name, n: subj[k]?.n || 0, acc: subj[k] ? pct(subj[k].ok, subj[k].n) : null, hours: Math.round((subj[k]?.s || 0) / 360) / 10 })),
    weakest: topics.filter(t => t.n >= 20).sort((a, b) => a.acc - b.acc).slice(0, 8), busiest: topics.sort((a, b) => b.n - a.n).slice(0, 8),
    hours: Array.from({ length: 24 }, (_, h) => ({ h, n: hrs[h]?.n || 0 })),
    years: Object.entries(count(c => c.year)).map(([y, n]) => ({ label: `Year ${y}`, n })).sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true })),
    exams: Object.entries(count(c => c.doc?.exams || [])).map(([k, n]) => ({ label: EXAMS[k]?.name || k, n })).sort((a, b) => b.n - a.n),
    settings: (s => [{ label: 'Main school', n: s.school || 0 }, { label: 'Home school', n: s.home || 0 }, { label: 'Not chosen yet', n: s.none || 0 }])(count(c => c.doc?.schedule?.setting || 'none')) };
}

/** Everything that needs the admin's attention, most urgent first. Each: { level: urgent|warn|info, area, title, detail, link? } */
export function attention({ m, list, health = null }, now = Date.now()) {
  const out = []; const add = (level, area, title, detail, link) => out.push({ level, area, title, detail, ...(link ? { link } : {}) });
  const fam = x => ({ href: `#/admin/members/${x.id}`, label: 'Open' });
  // money
  for (const x of list.filter(x => x.status === 'past_due')) add('urgent', 'Payments', `Payment failing: ${x.name}`, `${x.email}: the last payment didn’t go through. Stripe retries it; a friendly email can help.`, fam(x));
  for (const x of list.filter(x => x.status === 'cancelling')) add('warn', 'Payments', `Cancelling: ${x.name}`, `${x.email}: their plan ends ${x.cancelAt ? new Date(x.cancelAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'soon'}. Worth asking why.`, fam(x));
  // the platform
  if (health) {
    const h = health; const ig = h.integrations || {};
    if (!ig.email) add('urgent', 'Platform', 'Emails are not being sent', 'RESEND_API_KEY isn’t set on the server, so welcome, password reset and report emails are only logged.');
    if (!ig.stripe) add('warn', 'Platform', 'Payments are not switched on', 'STRIPE_SECRET_KEY isn’t set, so families can’t choose a paid plan.');
    if (!ig.ai) add('info', 'Platform', 'AI helper is off', 'ANTHROPIC_API_KEY isn’t set: Pip’s AI hints and working checks use the built-in fallbacks.');
    if (h.errors24?.server) add(h.errors24.server >= 10 ? 'urgent' : 'warn', 'Platform', `${h.errors24.server} server error${h.errors24.server > 1 ? 's' : ''} in 24 hours`, 'See Health → Errors for the details.', { href: '#/admin/health', label: 'View errors' });
    if (h.errors24?.browser >= 5) add('warn', 'Platform', `${h.errors24.browser} errors in families’ browsers in 24 hours`, 'Something on a page may be broken for some devices.', { href: '#/admin/health', label: 'View errors' });
    if (h.emailsFailed24) add('urgent', 'Platform', `${h.emailsFailed24} email${h.emailsFailed24 > 1 ? 's' : ''} failed to send in 24 hours`, 'Check the email log for the reason.', { href: '#/admin/comms', label: 'Email log' });
    if (h.backup?.enabled && (!h.backup.last || now - h.backup.last > 26 * 3600e3)) add('urgent', 'Platform', 'No database backup in the last day', h.backup.last ? `The last one was ${new Date(h.backup.last).toLocaleString('en-GB')}.` : 'No backups found in the backups folder.');
    if (h.requests?.p95 > 1500) add('warn', 'Platform', 'The site is slow', `1 in 20 requests took over ${(h.requests.p95 / 1000).toFixed(1)} seconds in the last hour.`, { href: '#/admin/health', label: 'Health' });
    if (h.memMB > 450) add('warn', 'Platform', 'High memory use', `The server is using ${h.memMB} MB.`);
    if (h.library?.draft) add('info', 'Content', `${h.library.draft} question${h.library.draft > 1 ? 's' : ''} in draft`, 'Review them in the question library to make them live.', { href: '#/admin/library', label: 'Library' });
    if (h.leads7?.n) add('info', 'Growth', `${h.leads7.n} free readiness check${h.leads7.n > 1 ? 's' : ''} emailed this week`, `${h.leads7.signedUp} of them then started a trial.`, { href: '#/admin/comms', label: 'Leads' });
  }
  // families
  for (const x of list.filter(x => x.status === 'trial' && x.trialEnds - now < DAY && x.activity !== 'active')) add('warn', 'Families', `Trial ends within a day: ${x.name}`, x.activity === 'no child' ? 'No child added yet.' : 'Their child hasn’t been learning. A quick personal email can help.', fam(x));
  for (const x of list.filter(x => PAID.includes(x.status) && x.status !== 'past_due' && x.kids.length && x.activity !== 'active')) add('warn', 'Families', `Paying, but not learning: ${x.name}`, `No learning for ${x.lastLearned ? Math.floor((now - x.lastLearned) / DAY) + ' days' : 'a while'}. They may cancel.`, fam(x));
  for (const x of list.filter(x => x.status === 'trial' && x.days >= 1 && x.activity === 'no child')) add('info', 'Families', `No child added: ${x.name}`, 'Signed up but hasn’t added a child yet.', fam(x));
  for (const x of list.filter(x => !x.verified && x.days >= 3)) add('info', 'Families', `Email not confirmed: ${x.name}`, `${x.email}: reports can’t be emailed until it’s confirmed. You can resend the link.`, fam(x));
  if (m?.kpis?.signupsToday) add('info', 'Growth', `${m.kpis.signupsToday} new sign-up${m.kpis.signupsToday > 1 ? 's' : ''} today`, 'Say hello!', { href: '#/admin/members', label: 'Members' });
  const order = { urgent: 0, warn: 1, info: 2 }; return out.sort((a, b) => order[a.level] - order[b.level]);
}

/** Members as a CSV spreadsheet. */
export function membersCsv(list) {
  const q = v => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }; const day = t => t ? new Date(t).toISOString().slice(0, 10) : '';
  const rows = [['Joined', 'Parent', 'Email', 'Email confirmed', 'Status', 'Plan', 'Monthly £', 'Children', 'Last signed in', 'Last learned', 'Minutes (30 days)', 'Activity']]
    .concat(list.map(x => [day(x.created), x.name, x.email, x.verified ? 'yes' : 'no', STATUS_LABEL[x.status] || x.status, x.plan, x.mrr || '', x.kids.map(k => `${k.name} (Y${k.year})`).join('; '), day(x.lastSeen), day(x.lastLearned), x.mins30, x.activity]));
  return rows.map(r => r.map(q).join(',')).join('\n');
}
