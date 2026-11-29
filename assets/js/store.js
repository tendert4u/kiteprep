// Studywise data layer. Runs entirely in the browser (localStorage) so the app works offline and
// can be hosted as static files. Swap `persist()`/`load()` for API calls to move to a server database.
import { uid, seeded, R, pick } from './util.js';
import { TOPICS, SYLLABUS } from './data/syllabus.js';
import { EXAMS, profileFor } from './data/exams.js';

const KEY = 'studywise:v1';
const DAY = 864e5;
const blank = () => ({ v: 1, users: {}, families: {}, children: {}, session: null });
let S = load();

function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* private mode */ } return blank(); }
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* quota / private mode: keep in memory */ } }
export const state = () => S;
export function resetAll() { S = blank(); persist(); }

/* ---------------- pricing ---------------- */
export const PLANS = {
  solo: { name: 'Solo', seats: 1, monthly: 24.99, yearly: 199, blurb: 'One child, everything included' },
  family: { name: 'Family', seats: 2, monthly: 34.99, yearly: 279, blurb: 'Two children, plus add more siblings' }
};
export const SIBLING = { monthly: 9.99, yearly: 79, max: 6 };
export const ADDONS = [
  { id: 'tutor', name: 'Live 1:1 tutor sessions', price: 119, per: 'month', detail: '4 × 45-minute online sessions a month with a qualified 11+ tutor, booked around your diary.' },
  { id: 'writing', name: 'Creative writing marking', price: 19.99, per: 'month', detail: '4 pieces of writing marked each month by an English specialist, with detailed feedback within 72 hours.' },
  { id: 'mocks', name: 'School-specific mock exam pack', price: 14.99, per: 'one-off', detail: '6 full-length timed mocks in your target school\'s exact format, with national ranking.' },
  { id: 'interview', name: 'Interview & scholarship prep', price: 29.99, per: 'month', detail: 'Independent-school interview practice, scholarship stretch papers and a mock interview video call.' },
  { id: 'books', name: 'Printed workbook bundle', price: 24.99, per: 'one-off', detail: 'Four printed practice books (one per subject) posted to your door for offline practice.' },
  { id: 'coach', name: 'Parent strategy call', price: 39, per: 'one-off', detail: '30-minute call with an 11+ consultant: school choices, timeline and a personal study plan.' }
];
export const PAY_METHODS = [
  { id: 'card', name: 'Debit / credit card', icons: 'Visa · Mastercard · Amex' },
  { id: 'apple', name: 'Apple Pay', icons: '' }, { id: 'google', name: 'Google Pay', icons: '' },
  { id: 'paypal', name: 'PayPal', icons: '' }, { id: 'dd', name: 'Direct Debit', icons: 'UK bank account' },
  { id: 'klarna', name: 'Klarna — pay yearly in 3', icons: 'Yearly plans only' }
];
export function quote(tier, cycle, extraSeats = 0, addOns = []) {
  const p = PLANS[tier]; const base = p[cycle]; const sib = (tier === 'family' ? extraSeats : 0) * SIBLING[cycle];
  const recurring = ADDONS.filter(a => addOns.includes(a.id) && a.per === 'month').reduce((t, a) => t + a.price * (cycle === 'yearly' ? 12 : 1), 0);
  const oneOff = ADDONS.filter(a => addOns.includes(a.id) && a.per === 'one-off').reduce((t, a) => t + a.price, 0);
  const total = base + sib + recurring + oneOff;
  const saving = cycle === 'yearly' ? (p.monthly * 12 + (tier === 'family' ? extraSeats * SIBLING.monthly * 12 : 0)) - (base + sib) : 0;
  return { base, sib, recurring, oneOff, total: Math.round(total * 100) / 100, saving: Math.round(saving * 100) / 100, seats: p.seats + (tier === 'family' ? extraSeats : 0) };
}
export const money = n => '£' + Number(n).toFixed(2).replace(/\.00$/, '');

/* ---------------- accounts ---------------- */
async function hash(pw) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('studywise:' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 0; for (const c of pw) h = Math.imul(h ^ c.charCodeAt(0), 2654435761); return 'f' + (h >>> 0).toString(16); }
}
export async function signup({ name, email, password }) {
  email = email.trim().toLowerCase();
  if (S.users[email]) throw new Error('An account with that email already exists. Try logging in.');
  if (password.length < 8) throw new Error('Please use a password of at least 8 characters.');
  const fid = uid('f_');
  S.families[fid] = { id: fid, parentName: name.trim(), email, created: Date.now(), children: [], rewardGoals: [], notices: [],
    plan: { tier: 'solo', cycle: 'monthly', status: 'trial', trialEnds: Date.now() + 7 * DAY, renews: Date.now() + 7 * DAY, extraSeats: 0, addOns: [], method: null, reminders: true }, invoices: [] };
  S.users[email] = { email, name: name.trim(), hash: await hash(password), familyId: fid };
  S.session = { email, role: 'parent' }; persist(); return S.families[fid];
}
export async function login(email, password) {
  const u = S.users[email.trim().toLowerCase()];
  if (!u || u.hash !== await hash(password)) throw new Error('That email and password don\'t match an account.');
  S.session = { email: u.email, role: 'parent' }; persist();
}
export function logout() { S.session = null; persist(); }
export const me = () => S.session && S.users[S.session.email];
export const family = () => { const u = me(); return u && S.families[u.familyId]; };
export const child = id => S.children[id];
export const kids = () => { const f = family(); return f ? f.children.map(id => S.children[id]).filter(Boolean) : []; };
export function enterChild(id, pin) {
  const c = S.children[id]; if (!c) throw new Error('Child not found');
  if (c.pin && pin !== c.pin) throw new Error('That PIN isn\'t right. Ask a grown-up!');
  S.session.role = 'child'; S.session.childId = id; touchStreak(c); ensureHomework(c); persist(); return c;
}
export function exitChild() { if (S.session) { S.session.role = 'parent'; delete S.session.childId; persist(); } }
export const activeChild = () => S.session && S.session.role === 'child' ? S.children[S.session.childId] : null;

export function seatInfo(f = family()) { const p = f.plan; const seats = PLANS[p.tier].seats + (p.tier === 'family' ? p.extraSeats : 0); return { used: f.children.length, seats, free: seats - f.children.length }; }

export const AVATARS = ['🦊', '🐼', '🦁', '🐯', '🐨', '🐸', '🦉', '🐙', '🦄', '🐲', '🐵', '🐧'];
export const HOUSES = [{ id: 'ember', name: 'Ember', color: '#E8553A' }, { id: 'tide', name: 'Tide', color: '#1677C9' }, { id: 'grove', name: 'Grove', color: '#1D8F52' }, { id: 'summit', name: 'Summit', color: '#7A4FD6' }];

export function addChild({ name, year, avatar, pin, exams, schools }) {
  const f = family(); const id = uid('c_');
  const house = HOUSES[Object.keys(S.children).length % 4].id;
  S.children[id] = { id, familyId: f.id, name: name.trim(), year: +year, avatar: avatar || pick(AVATARS), pin: pin || '', exams: exams && exams.length ? exams : ['universal'], schools: schools || [], house,
    created: Date.now(), coins: 50, xp: 0, housePoints: 0, streak: 0, lastDay: null, progress: {}, log: [], homework: [], certificates: [], badges: [], mocks: [], owned: ['bg-sky'], equipped: { bg: 'bg-sky', hat: null }, writing: [], dailyMins: 30 };
  f.children.push(id); ensureHomework(S.children[id]); persist(); return S.children[id];
}
export function updateChild(id, patch) { Object.assign(S.children[id], patch); persist(); }
export function removeChild(id) { const f = family(); f.children = f.children.filter(x => x !== id); delete S.children[id]; persist(); }
export const profile = c => profileFor(c.exams.filter(e => e !== 'universal').length ? c.exams.filter(e => e !== 'universal') : ['universal']);

/* ---------------- learning analytics ---------------- */
const WINDOW = 15;
export function topicStats(c, topicId) {
  const p = c.progress[topicId] || { a: [], n: 0, k: 0, t: 0 };
  const t = TOPICS[topicId]; const recent = p.a.slice(-WINDOW);
  // Gentle, recency-weighted accuracy: one slip never wipes out progress (fixes the "SmartScore drop" pain point).
  let w = 0, sc = 0; recent.forEach((x, i) => { const wt = 1 + i / WINDOW; w += wt; sc += x.c ? wt : 0; });
  const acc = recent.length ? Math.round(sc / w * 100) : 0;
  const times = recent.map(x => x.s); const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  const target = p.target || 40;
  const speed = !avg ? null : avg <= target * .8 ? 'Fast' : avg <= target * 1.15 ? 'On pace' : 'Needs speed';
  const speedPct = avg ? Math.min(100, Math.round(target / avg * 100)) : 0;
  const perf = recent.length ? Math.round(acc * .75 + speedPct * .25) : 0;
  const complete = p.done || (p.n >= 12 && acc >= 80);
  const status = !p.n ? 'new' : complete ? 'complete' : acc >= 65 ? 'secure-ish' : 'learning';
  const medal = !complete ? null : acc >= 95 ? 'Gold' : acc >= 88 ? 'Silver' : 'Bronze';
  return { answered: p.n, correct: p.k, lifetimeAcc: p.n ? Math.round(p.k / p.n * 100) : 0, acc, avgTime: Math.round(avg), target, speed, speedPct, perf, complete, status, medal, lastAt: p.last || null, title: t.title, subject: t.subject, sessions: p.sessions || 0, doneAt: p.doneAt || null };
}
export function recordAnswer(c, q, correct, seconds) {
  const p = c.progress[q.topic] ||= { a: [], n: 0, k: 0, t: 0, sessions: 0 };
  const wasComplete = topicStats(c, q.topic).complete;
  p.a.push({ c: correct ? 1 : 0, s: Math.round(seconds), d: Date.now() }); if (p.a.length > 60) p.a.shift();
  p.n++; p.k += correct ? 1 : 0; p.t += seconds; p.target = q.target || 40; p.last = Date.now();
  c.log.push({ d: Date.now(), topic: q.topic, c: correct ? 1 : 0, s: Math.round(seconds) }); if (c.log.length > 3000) c.log.shift();
  const events = [];
  if (correct) { const bonus = seconds <= (q.target || 40) * .8 ? 5 : 0; c.coins += 10 + bonus; c.xp += 10 + bonus; c.housePoints += 1; events.push({ coins: 10 + bonus, speedBonus: !!bonus }); }
  const st = topicStats(c, q.topic);
  if (st.complete && !wasComplete) { p.done = true; p.doneAt = Date.now(); c.coins += 100; c.xp += 100; c.housePoints += 10; const cert = award(c, { type: 'topic', title: `${st.title} — ${st.medal}`, detail: `Completed with ${st.acc}% accuracy, ${st.avgTime}s average per question (${st.speed}).`, medal: st.medal, topic: q.topic }); events.push({ topicComplete: true, cert }); checkSubject(c, TOPICS[q.topic].subject, events); }
  checkBadges(c, events); persist(); return events;
}
function checkSubject(c, subject, events) {
  const list = SYLLABUS[subject].filter(t => !t.writing);
  if (list.every(t => topicStats(c, t.id).complete) && !c.certificates.some(x => x.type === 'subject' && x.subject === subject)) {
    const avg = Math.round(list.reduce((s, t) => s + topicStats(c, t.id).acc, 0) / list.length);
    events.push({ cert: award(c, { type: 'subject', subject, title: `${({ maths: 'Maths', english: 'English', vr: 'Verbal Reasoning', nvr: 'Non-Verbal Reasoning' })[subject]} syllabus complete`, detail: `Every topic mastered with ${avg}% average accuracy.`, medal: avg >= 92 ? 'Gold' : avg >= 85 ? 'Silver' : 'Bronze' }) });
    c.coins += 500;
  }
}
export function award(c, cert) { const x = { id: uid('cert_'), date: Date.now(), name: c.name, ...cert }; c.certificates.unshift(x); return x; }
export const BADGES = [
  { id: 'first10', name: 'First Steps', icon: '👣', test: c => c.log.length >= 10, text: 'Answer 10 questions' },
  { id: 'q100', name: 'Century', icon: '💯', test: c => c.log.length >= 100, text: 'Answer 100 questions' },
  { id: 'q500', name: 'Unstoppable', icon: '🚀', test: c => c.log.length >= 500, text: 'Answer 500 questions' },
  { id: 'streak3', name: 'On a Roll', icon: '🔥', test: c => c.streak >= 3, text: '3-day learning streak' },
  { id: 'streak7', name: 'Week Warrior', icon: '🗓️', test: c => c.streak >= 7, text: '7-day learning streak' },
  { id: 'topic1', name: 'Topic Tamer', icon: '🎯', test: c => c.certificates.some(x => x.type === 'topic'), text: 'Complete your first topic' },
  { id: 'gold', name: 'Golden Brain', icon: '🥇', test: c => c.certificates.some(x => x.medal === 'Gold' && x.type === 'topic'), text: 'Earn a Gold topic medal' },
  { id: 'hw5', name: 'Homework Hero', icon: '📚', test: c => c.homework.filter(h => h.status === 'done' && h.completedAt <= h.due).length >= 5, text: '5 homeworks on time' },
  { id: 'mock1', name: 'Exam Ready', icon: '📝', test: c => c.mocks.length >= 1, text: 'Finish a mock exam' },
  { id: 'all4', name: 'All-Rounder', icon: '🌈', test: c => ['maths', 'english', 'vr', 'nvr'].every(s => c.log.some(l => TOPICS[l.topic]?.subject === s)), text: 'Practise all four subjects' },
  { id: 'speedy', name: 'Lightning', icon: '⚡', test: c => c.log.slice(-10).length === 10 && c.log.slice(-10).every(l => l.c), text: '10 correct in a row' }
];
function checkBadges(c, events) { for (const b of BADGES) if (!c.badges.includes(b.id) && b.test(c)) { c.badges.push(b.id); c.coins += 25; events.push({ badge: b }); } }
function touchStreak(c) {
  const today = new Date().toDateString(); if (c.lastDay === today) return;
  const y = new Date(Date.now() - DAY).toDateString(); c.streak = c.lastDay === y ? c.streak + 1 : 1; c.lastDay = today; checkBadges(c, []);
}
export function subjectSummary(c, subject) {
  const list = SYLLABUS[subject].filter(t => !t.writing); const st = list.map(t => topicStats(c, t.id)); const started = st.filter(s => s.answered);
  return { total: list.length, complete: st.filter(s => s.complete).length, acc: started.length ? Math.round(started.reduce((a, s) => a + s.acc, 0) / started.length) : 0, perf: started.length ? Math.round(started.reduce((a, s) => a + s.perf, 0) / started.length) : 0, answered: st.reduce((a, s) => a + s.answered, 0) };
}
export function readiness(c) {
  const pr = profile(c); let tot = 0, wsum = 0;
  for (const s of pr.subjects) { const sm = subjectSummary(c, s); const cover = sm.complete / sm.total; const score = sm.answered ? (sm.perf * .6 + cover * 100 * .4) : 0; tot += score * (pr.weights[s] || 25); wsum += pr.weights[s] || 25; }
  const mockBoost = c.mocks.length ? Math.min(10, c.mocks.slice(0, 3).reduce((a, m) => a + m.pct, 0) / 3 / 10) : 0;
  return Math.min(100, Math.round(tot / wsum * .92 + mockBoost));
}
export function weakest(c, n = 3) {
  const pr = profile(c); return pr.subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)).map(t => ({ t, st: topicStats(c, t.id) }))
    .sort((a, b) => (a.st.complete - b.st.complete) || ((a.st.answered ? a.st.perf : 50) - (b.st.answered ? b.st.perf : 50)) || (a.t.order - b.t.order)).slice(0, n);
}
export function activity(c, days = 14) {
  const out = []; for (let i = days - 1; i >= 0; i--) { const d0 = new Date(); d0.setHours(0, 0, 0, 0); const s = d0.getTime() - i * DAY, e = s + DAY; const l = c.log.filter(x => x.d >= s && x.d < e); out.push({ day: new Date(s), n: l.length, ok: l.filter(x => x.c).length, mins: Math.round(l.reduce((a, x) => a + x.s, 0) / 60) }); }
  return out;
}

/* ---------------- cohort comparison ---------------- */
// In production these figures come from anonymised results of Studywise users in the same school year
// sitting the same exam. Locally we model the cohort deterministically so comparisons are stable.
const ncdf = z => { const t = 1 / (1 + .2316419 * Math.abs(z)); const d = .3989423 * Math.exp(-z * z / 2); const p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
export function cohort(c, topicId) {
  const ex = profile(c).ids.join('+'); const rnd = seeded(`${ex}|${c.year}|${topicId}`);
  const t = TOPICS[topicId]; const mean = Math.round(62 + rnd() * 16 - (t.subject === 'nvr' ? 4 : 0) + (c.year - 5) * 4), sd = 13 + Math.round(rnd() * 4);
  const time = Math.round((c.progress[topicId]?.target || 40) * (1 + rnd() * .3)); const size = 800 + Math.floor(rnd() * 3400);
  const st = topicStats(c, topicId); const pct = st.answered ? Math.max(1, Math.min(99, Math.round(ncdf((st.acc - mean) / sd) * 100))) : null;
  return { mean, sd, time, size, pct, band: pct == null ? '—' : pct >= 90 ? 'Top 10%' : pct >= 75 ? 'Above average' : pct >= 40 ? 'Average' : pct >= 20 ? 'Below average' : 'Needs support' };
}
export function cohortOverall(c) {
  const pr = profile(c); const ids = pr.subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing).map(t => t.id)).filter(id => topicStats(c, id).answered);
  if (!ids.length) return null; const p = Math.round(ids.reduce((a, id) => a + cohort(c, id).pct, 0) / ids.length); const r = seeded(pr.ids.join('+') + c.year);
  return { pct: p, size: 2400 + Math.floor(r() * 5200), label: pr.name, year: c.year };
}
/** Estimated standardised score (mean 100, SD 15, typical 11+ scale 69–141). */
export const stdScore = pct => Math.max(69, Math.min(141, Math.round(100 + 15 * zFromP(pct / 100))));
function zFromP(p) { p = Math.min(.995, Math.max(.005, p)); const a = [-39.69683, 220.9461, -275.9285, 138.3578, -30.66480, 2.506628], b = [-54.47610, 161.5858, -155.6990, 66.80131, -13.28068]; const q = p - .5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }

/* ---------------- homework ---------------- */
export function hwStatus(h) { if (h.status === 'done') return h.completedAt <= h.due ? 'On time' : 'Late'; return Date.now() > h.due ? 'Overdue' : 'Due'; }
export function setHomework(c, { title, topics, n = 10, dueDays = 3, mins = 20, setBy = 'parent', note = '' }) {
  const due = new Date(Date.now() + dueDays * DAY); due.setHours(19, 0, 0, 0);
  const h = { id: uid('hw_'), title, topics, n, setAt: Date.now(), due: due.getTime(), mins, setBy, note, status: 'open' }; c.homework.unshift(h); persist(); return h;
}
export function ensureHomework(c) {
  const open = c.homework.filter(h => h.status !== 'done');
  if (open.length >= 2) return;
  const w = weakest(c, 6).filter(x => !open.some(h => h.topics.includes(x.t.id)));
  for (const x of w.slice(0, 2 - open.length)) setHomework(c, { title: `${x.t.title}`, topics: [x.t.id], n: 10, dueDays: 3, mins: Math.max(10, Math.round((x.t.gen ? 10 * 45 : 600) / 60)), setBy: 'auto', note: 'Set by your Studywise teacher based on your progress.' });
}
export function completeHomework(c, hwId, { correct, total, seconds }) {
  const h = c.homework.find(x => x.id === hwId); h.status = 'done'; h.completedAt = Date.now(); h.score = correct; h.total = total; h.seconds = Math.round(seconds); h.withinTime = seconds <= h.mins * 60;
  const onTime = h.completedAt <= h.due; const ev = [];
  if (onTime) { c.coins += 30; c.housePoints += 5; }
  if (onTime && h.withinTime && correct / total >= .8) ev.push({ cert: award(c, { type: 'homework', title: `Homework star: ${h.title}`, detail: `${correct}/${total} correct, finished in ${Math.round(seconds / 60)} min, before the deadline.`, medal: correct === total ? 'Gold' : 'Silver' }) });
  checkBadges(c, ev); ensureHomework(c); persist(); return { onTime, ev };
}

/* ---------------- mocks ---------------- */
export function saveMock(c, m) {
  const pct = Math.round(m.correct / m.total * 100); const rnd = seeded(profile(c).ids.join('+') + c.year + 'mock');
  const cohortMean = 58 + rnd() * 10; const sd = 15; const cp = Math.round(ncdf((pct - cohortMean) / sd) * 100);
  const rec = { id: uid('mock_'), date: Date.now(), ...m, pct, std: stdScore(cp), cohortPct: cp };
  c.mocks.unshift(rec); c.coins += 150; c.housePoints += 15;
  // Certificates are earned: a mock certificate needs at least 50%.
  const cert = pct >= 50 ? award(c, { type: 'mock', title: `${m.examName} mock exam`, detail: `Scored ${m.correct}/${m.total} (${pct}%) — estimated standardised score ${rec.std}.`, medal: pct >= 85 ? 'Gold' : pct >= 70 ? 'Silver' : 'Bronze' }) : null;
  checkBadges(c, []); persist(); return { rec, cert };
}

/* ---------------- rewards shop ---------------- */
export const SHOP = [
  { id: 'bg-sky', kind: 'bg', name: 'Sky', cost: 0, css: 'linear-gradient(135deg,#8ec5ff,#c2e9fb)' },
  { id: 'bg-sunset', kind: 'bg', name: 'Sunset', cost: 150, css: 'linear-gradient(135deg,#ff9a8b,#ffd36e)' },
  { id: 'bg-forest', kind: 'bg', name: 'Forest', cost: 200, css: 'linear-gradient(135deg,#5ec28a,#c9f2b0)' },
  { id: 'bg-galaxy', kind: 'bg', name: 'Galaxy', cost: 400, css: 'linear-gradient(135deg,#2b1055,#7597de)' },
  { id: 'bg-candy', kind: 'bg', name: 'Candy', cost: 300, css: 'linear-gradient(135deg,#f6a6ff,#9ee6ff)' },
  { id: 'hat-crown', kind: 'hat', name: 'Crown', cost: 500, emoji: '👑' },
  { id: 'hat-cap', kind: 'hat', name: 'Grad cap', cost: 250, emoji: '🎓' },
  { id: 'hat-party', kind: 'hat', name: 'Party hat', cost: 120, emoji: '🥳' },
  { id: 'hat-wizard', kind: 'hat', name: 'Wizard', cost: 350, emoji: '🧙' },
  { id: 'hat-tophat', kind: 'hat', name: 'Top hat', cost: 200, emoji: '🎩' }
];
export function buy(c, id) { const it = SHOP.find(x => x.id === id); if (c.owned.includes(id)) return equip(c, id); if (c.coins < it.cost) throw new Error(`You need ${it.cost - c.coins} more coins.`); c.coins -= it.cost; c.owned.push(id); equip(c, id); }
export function equip(c, id) { const it = SHOP.find(x => x.id === id); c.equipped[it.kind] = id; persist(); }
export function addRewardGoal(f, g) { f.rewardGoals.push({ id: uid('g_'), ...g, created: Date.now(), claimed: false }); persist(); }

/* ---------------- billing ---------------- */
export function subscribe(f, { tier, cycle, extraSeats, addOns, method }) {
  const q = quote(tier, cycle, extraSeats, addOns); const now = Date.now();
  const inTrial = f.plan.status === 'trial' && f.plan.trialEnds > now;
  f.plan = { ...f.plan, tier, cycle, extraSeats: tier === 'family' ? extraSeats : 0, addOns, method, status: 'active', started: f.plan.started || now, renews: (inTrial ? f.plan.trialEnds : now) + (cycle === 'yearly' ? 365 : 30) * DAY, cancelAt: null };
  f.invoices.unshift({ id: 'INV-' + String(1000 + f.invoices.length + 1), date: now, amount: inTrial ? q.oneOff : q.total, desc: `${PLANS[tier].name} plan (${cycle})${f.plan.extraSeats ? ` + ${f.plan.extraSeats} sibling${f.plan.extraSeats > 1 ? 's' : ''}` : ''}${addOns.length ? ' + add-ons' : ''}${inTrial ? ' — first charge after free trial' : ''}`, method: method.label, status: 'Paid' });
  persist(); return q;
}
export function cancelPlan(f) { f.plan.cancelAt = f.plan.renews; f.plan.status = 'cancelling'; persist(); }
export function resumePlan(f) { f.plan.cancelAt = null; f.plan.status = 'active'; persist(); }

/* ---------------- demo family ---------------- */
export async function seedDemo() {
  const email = 'demo@studywise.app';
  if (S.users[email]) { S.session = { email, role: 'parent' }; persist(); return; }
  await signup({ name: 'Alex Morgan', email, password: 'demo-password' });
  const f = family(); f.plan = { ...f.plan, tier: 'family', cycle: 'yearly', status: 'active', extraSeats: 1, addOns: ['writing'], method: { type: 'card', label: 'Visa •••• 4242' }, renews: Date.now() + 200 * DAY };
  f.invoices.push({ id: 'INV-1001', date: Date.now() - 165 * DAY, amount: quote('family', 'yearly', 1, ['writing']).total, desc: 'Family plan (yearly) + 1 sibling + add-ons', method: 'Visa •••• 4242', status: 'Paid' });
  const a = addChild({ name: 'Maya', year: 5, avatar: '🦊', pin: '1234', exams: ['kent'], schools: ['Tonbridge Grammar School'] });
  const b = addChild({ name: 'Leo', year: 4, avatar: '🐼', pin: '', exams: ['universal'], schools: [] });
  const sim = (c, skill, days) => {
    for (const s of profile(c).subjects) for (const t of SYLLABUS[s]) { if (t.writing) continue; const n = R(0, 3) ? R(8, 28) : 0; const sk = skill + R(-15, 12) / 100;
      for (let i = 0; i < n; i++) { const q = { topic: t.id, target: 40 }; const corr = Math.random() < sk; const d = Date.now() - R(0, days) * DAY; const p = c.progress[t.id] ||= { a: [], n: 0, k: 0, t: 0, sessions: 0 }; const sec = R(18, 60);
        p.a.push({ c: corr ? 1 : 0, s: sec, d }); p.n++; p.k += corr; p.t += sec; p.target = 40; p.last = d; c.log.push({ d, topic: t.id, c: corr ? 1 : 0, s: sec }); void q; }
      const st = topicStats(c, t.id); if (st.complete) { c.progress[t.id].done = true; c.progress[t.id].doneAt = Date.now() - R(1, days) * DAY; award(c, { type: 'topic', title: `${st.title} — ${st.medal}`, detail: `Completed with ${st.acc}% accuracy, ${st.avgTime}s average per question (${st.speed}).`, medal: st.medal, topic: t.id }); } }
    c.log.sort((x, y) => x.d - y.d); c.coins = R(300, 900); c.xp = c.log.length * 10; c.housePoints = Math.round(c.log.length / 2); c.streak = R(2, 9); c.lastDay = new Date(Date.now() - DAY).toDateString();
    checkBadges(c, []);
  };
  sim(a, .82, 40); sim(b, .7, 20);
  saveMock(a, { exam: 'kent', examName: EXAMS.kent.name, correct: 24, total: 32, seconds: 1500, sections: [] });
  const done = setHomework(a, { title: 'Fractions', topics: ['m-fractions'], setBy: 'parent', dueDays: -2 }); Object.assign(done, { status: 'done', completedAt: done.due - 3600e3, score: 9, total: 10, seconds: 840, withinTime: true });
  setHomework(a, { title: 'Hidden words + analogies', topics: ['v-hidden-words', 'v-analogies'], setBy: 'parent', dueDays: 2, note: 'Do this before football on Thursday please!' });
  addRewardGoal(f, { childId: a.id, title: 'Cinema trip', coins: 1500 });
  S.session = { email, role: 'parent' }; persist();
}
export const DAYMS = DAY;
