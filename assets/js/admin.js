// Admin metrics: one pure function used by the server (from the database) and by the app's local demo mode.
// input = { families, children, emails, checks, invoices } (shapes below); everything is computed, nothing is stored.
//   families: [{ id, name, email, created, demo, plan: { tier, cycle, status, trialEnds }, extraSeats, addOns }]
//   children: [{ id, familyId, name, year, created, doc }]   doc = the child's learning record
//   emails:   [{ kind, status, at }]    checks: [{ source, at }]    invoices: [{ amount, status, at }]
import { PLANS, SIBLING, ADDONS } from './pricing.js';

const DAY = 864e5;
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const pct = (a, b) => b ? Math.round(a / b * 100) : null;
const PAID = ['active', 'cancelling', 'past_due'];
export const AI_CHECK_COST_USD = 0.04;

/** Monthly recurring revenue for one family in £ (yearly plans spread over 12 months). */
export function mrrOf(f) {
  if (!PAID.includes(f.plan.status) || f.plan.status === 'past_due') return 0;
  const p = PLANS[f.plan.tier]; if (!p) return 0; const y = f.plan.cycle === 'yearly';
  const base = y ? p.yearly / 12 : p.monthly; const sib = f.plan.tier === 'family' ? (f.extraSeats || 0) * (y ? SIBLING.yearly / 12 : SIBLING.monthly) : 0;
  const add = ADDONS.filter(a => (f.addOns || []).includes(a.id) && a.per === 'month').reduce((t, a) => t + a.price, 0);
  return Math.round((base + sib + add) * 100) / 100;
}
/** Which trial day a family is on (1–3), or null. */
const trialDay = (f, now) => f.plan.status === 'trial' && f.plan.trialEnds > now ? Math.min(3, Math.max(1, Math.floor((sod(now) - sod(f.plan.trialEnds - 3 * DAY)) / DAY) + 1)) : null;

export function adminMetrics({ families = [], children = [], emails = [], checks = [], invoices = [] }, now = Date.now()) {
  const fams = families.filter(f => !f.demo); const ids = new Set(fams.map(f => f.id));
  const kids = children.filter(c => ids.has(c.familyId)); const today = sod(now);
  const lastActive = c => (c.doc.log || []).reduce((m, l) => Math.max(m, l.d), 0);
  const activeSince = (c, t) => (c.doc.log || []).some(l => l.d >= t);
  const famKids = f => kids.filter(c => c.familyId === f.id);
  // revenue and plans
  const paying = fams.filter(f => PAID.includes(f.plan.status)); const trials = fams.filter(f => f.plan.status === 'trial' && f.plan.trialEnds > now);
  const ended = fams.filter(f => f.plan.status === 'trial' && f.plan.trialEnds <= now);
  const recent60 = fams.filter(f => f.created >= now - 60 * DAY);
  const conv = recent60.filter(f => PAID.includes(f.plan.status)).length, convBase = recent60.filter(f => PAID.includes(f.plan.status) || (f.plan.status === 'trial' && f.plan.trialEnds <= now)).length;
  const mrr = Math.round(paying.reduce((t, f) => t + mrrOf(f), 0) * 100) / 100;
  // pupils and activity
  const active7 = kids.filter(c => activeSince(c, now - 7 * DAY));
  const mins7 = active7.length ? Math.round(active7.reduce((t, c) => t + (c.doc.log || []).filter(l => l.d >= now - 7 * DAY).reduce((s, l) => s + (l.s || 0), 0), 0) / 60 / active7.length) : 0;
  // trial funnel: families who signed up in the last 30 days
  const cohort = fams.filter(f => f.created >= now - 30 * DAY);
  const cohortKids = f => famKids(f);
  const step = test => cohort.filter(f => cohortKids(f).some(test)).length;
  const trialStart = f => sod((f.plan.trialEnds || f.created + 3 * DAY) - 3 * DAY);
  const funnel = [
    { key: 'signup', label: 'Signed up', n: cohort.length },
    { key: 'child', label: 'Added a child', n: cohort.filter(f => cohortKids(f).length).length },
    { key: 'checkup', label: 'Started the check-up', n: step(c => !!c.doc.model?.diags?.length) },
    { key: 'day2', label: 'Learned on day 2', n: cohort.filter(f => cohortKids(f).some(c => (c.doc.log || []).some(l => l.d >= trialStart(f) + DAY && l.d < trialStart(f) + 2 * DAY))).length },
    { key: 'test', label: 'Took the readiness test', n: step(c => !!c.doc.trial?.report && !c.doc.trial.report.noTest) },
    { key: 'paid', label: 'Chose a paid plan', n: cohort.filter(f => PAID.includes(f.plan.status)).length }
  ];
  // readiness levels from trial reports
  const levels = [5, 4, 3, 2, 1].map(l => ({ lvl: l, n: kids.filter(c => c.doc.trial?.report?.level?.lvl === l).length }));
  // sign-ups per day, last 30 days
  const signups = Array.from({ length: 30 }, (_, i) => { const d = today - (29 - i) * DAY; return { day: d, n: fams.filter(f => f.created >= d && f.created < d + DAY).length }; });
  // AI and email
  const checks7 = checks.filter(k => k.at >= now - 7 * DAY); const ai7 = checks7.filter(k => k.source === 'ai').length;
  const emails7 = emails.filter(e => e.at >= now - 7 * DAY); const byKind = {}; for (const e of emails7) { const k = byKind[e.kind] ||= { kind: e.kind, sent: 0, failed: 0 }; e.status === 'sent' ? k.sent++ : k.failed++; }
  // families to look at
  const atRisk = [
    ...paying.filter(f => famKids(f).length && !famKids(f).some(c => activeSince(c, now - 7 * DAY))).map(f => ({ family: f.name, email: f.email, why: 'Paying, but no learning in 7 days' })),
    ...trials.filter(f => now - f.created > DAY && !famKids(f).some(c => activeSince(c, f.created))).map(f => ({ family: f.name, email: f.email, why: famKids(f).length ? 'In trial, child hasn\'t started' : 'In trial, no child added' })),
    ...ended.filter(f => f.plan.trialEnds >= now - 7 * DAY).map(f => ({ family: f.name, email: f.email, why: 'Trial ended this week, not converted' }))
  ];
  const recent = fams.slice().sort((a, b) => b.created - a.created).slice(0, 25).map(f => ({ id: f.id, name: f.name, email: f.email, created: f.created, status: f.plan.status === 'trial' && f.plan.trialEnds <= now ? 'trial ended' : f.plan.status, plan: PAID.includes(f.plan.status) ? `${PLANS[f.plan.tier]?.name || f.plan.tier} ${f.plan.cycle}` : '—', trialDay: trialDay(f, now), mrr: mrrOf(f),
    kids: famKids(f).map(c => ({ name: c.name, year: c.year, level: c.doc.trial?.report?.level?.lvl || null, levelName: c.doc.trial?.report?.level?.name || null, lastActive: lastActive(c) || null, answers: (c.doc.log || []).length })) }));
  const paidRevenue30 = invoices.filter(i => i.status === 'paid' && i.at >= now - 30 * DAY).reduce((t, i) => t + i.amount, 0);
  return {
    at: now,
    kpis: { families: fams.length, signupsToday: fams.filter(f => f.created >= today).length, signups7: fams.filter(f => f.created >= now - 7 * DAY).length, signups30: cohort.length,
      trialsActive: trials.length, trialsEndedUnpaid: ended.length, paying: paying.length, conversion: pct(conv, convBase), mrr, revenue30: Math.round(paidRevenue30 * 100) / 100,
      pupils: kids.length, activeToday: kids.filter(c => activeSince(c, today)).length, active7: active7.length, minsPerActivePupil7: mins7 },
    plans: ['solo', 'family'].flatMap(t => ['monthly', 'yearly'].map(cy => ({ plan: `${PLANS[t].name} ${cy}`, n: paying.filter(f => f.plan.tier === t && f.plan.cycle === cy).length }))),
    funnel, levels, signups,
    ai: { checks7: checks7.length, ai7, estCostUsd7: Math.round(ai7 * AI_CHECK_COST_USD * 100) / 100 },
    email: { sent7: emails7.filter(e => e.status === 'sent').length, failed7: emails7.filter(e => e.status !== 'sent').length, byKind: Object.values(byKind) },
    atRisk, recent
  };
}
