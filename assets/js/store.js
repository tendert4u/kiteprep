// KitePrep data layer.
// Two modes, chosen automatically at start-up by init():
//  • server mode — a KitePrep server is present: accounts, children, answers, mocks and billing live in the
//    server database; the app keeps working copies in memory and syncs changes in the background.
//  • local mode — static hosting / preview: everything is kept in this browser's localStorage (demo only).
import { uid, seeded, R, pick, strip } from './util.js';
import * as api from './api.js';
import * as L from './learner.js';
export { L };
import { TOPICS, SYLLABUS } from './data/syllabus.js';
import { EXAMS, profileFor } from './data/exams.js';
import { SUBTOPICS } from './data/skills.js';
import * as T from './trial.js';
import * as LIB from './library.js';

const KEY = 'studywise:v1';
const DAY = 864e5;
const blank = () => ({ v: 1, users: {}, families: {}, children: {}, session: null });
let S = load();

function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* private mode */ } return blank(); }
let MODE = 'local'; let SERVER = null;
export const serverMode = () => MODE === 'server';
export const serverInfo = () => SERVER;
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };

/** Decide the mode and load the signed-in family (server) or the local copy. Call once before rendering. */
export async function init() {
  SERVER = await api.probe(); if (!SERVER) { MODE = 'local'; S = load(); LIB.setLibrary(ls.get(LIB_KEY) || []); return MODE; }
  MODE = 'server'; S = blank();
  try { hydrate(await api.call('GET', 'api/me')); } catch (e) { if (e.status !== 401) throw e; }
  const r = ls.get('studywise:role'); if (S.session && r && r.email === S.session.email && r.role === 'child' && S.children[r.childId]) { S.session.role = 'child'; S.session.childId = r.childId; }
  outbox = ls.get('studywise:outbox') || { answers: [], mocks: [] }; flushSoon();
  await loadLibrary();
  return MODE;
}
const synced = { children: {}, family: '' };
function hydrate(d) {
  S.users = { [d.user.email]: { email: d.user.email, name: d.user.name, familyId: d.family.id, admin: !!d.user.admin, emailVerified: d.user.emailVerified !== false } };
  S.families = { [d.family.id]: d.family }; S.children = {};
  for (const c of d.children) { S.children[c.id] = c; synced.children[c.id] = JSON.stringify(c); }
  synced.family = JSON.stringify(d.family.rewardGoals || []);
  S.session = { email: d.user.email, role: 'parent' };
}
function hydrateFamily(d) { const f = d.family; const old = S.families[f.id]; S.families[f.id] = { ...f, children: old ? [...new Set([...f.children, ...old.children])] : f.children, rewardGoals: old ? old.rewardGoals : f.rewardGoals }; return S.families[f.id]; }

/* Background sync (server mode) */
let outbox = { answers: [], mocks: [] }; let syncTimer = null; let syncing = false;
const emit = (type, detail) => { try { window.dispatchEvent(new CustomEvent('studywise:sync', { detail: { type, ...detail } })); } catch (e) { /* node */ } };
function flushSoon(ms = 700) { clearTimeout(syncTimer); syncTimer = setTimeout(flush, ms); }
export async function flush() {
  if (MODE !== 'server' || syncing || !S.session) return; syncing = true;
  try {
    for (const c of Object.values(S.children)) {
      const j = JSON.stringify(c); if (synced.children[c.id] === j) continue;
      try { await api.call('PUT', `api/children/${encodeURIComponent(c.id)}`, { doc: c }); synced.children[c.id] = j; }
      catch (e) { if (e.status === 402 || e.status === 400) { emit('rejected', { message: e.message, childId: c.id }); synced.children[c.id] = j; } else throw e; }
    }
    const f = family(); if (f) { const g = JSON.stringify(f.rewardGoals || []); if (g !== synced.family) { await api.call('PUT', 'api/family', { rewardGoals: f.rewardGoals }); synced.family = g; } }
    if (outbox.answers.length) { const batch = outbox.answers.slice(0, 500); await api.call('POST', 'api/answers', { answers: batch }); outbox.answers = outbox.answers.slice(batch.length); }
    while (outbox.mocks.length) { await api.call('POST', 'api/mocks', outbox.mocks[0]); outbox.mocks.shift(); }
    ls.set('studywise:outbox', outbox); emit('ok', {});
    if (outbox.answers.length) flushSoon(50);
  } catch (e) { ls.set('studywise:outbox', outbox); emit('error', { message: e.message, offline: !!e.offline }); if (e.status === 401) { S.session = null; emit('signedout', {}); } else flushSoon(e.offline ? 15000 : 5000); }
  finally { syncing = false; }
}
if (typeof window !== 'undefined') { window.addEventListener('online', () => flushSoon(100)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); }); }

export function persist() {
  if (MODE === 'server') { const s = S.session; ls.set('studywise:role', s ? { email: s.email, role: s.role, childId: s.childId } : null); ls.set('studywise:outbox', outbox); flushSoon(); return; }
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* quota / private mode: keep in memory */ }
}
export const state = () => S;
export function resetAll() { S = blank(); persist(); }
/* ---------------- pricing (shared with the server) ---------------- */
export { PLANS, SIBLING, ADDONS, PAY_METHODS, quote, money, readyAddOns } from './pricing.js';
import { PLANS, SIBLING, quote } from './pricing.js';
/* ---------------- accounts ---------------- */
async function hash(pw) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('studywise:' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 0; for (const c of pw) h = Math.imul(h ^ c.charCodeAt(0), 2654435761); return 'f' + (h >>> 0).toString(16); }
}
export async function signup({ name, email, password }) {
  if (MODE === 'server') { hydrate(await api.call('POST', 'api/signup', { name, email, password })); persist(); await loadLibrary(); return family(); }
  email = email.trim().toLowerCase();
  if (S.users[email]) throw new Error('An account with that email already exists. Try logging in.');
  if (password.length < 8) throw new Error('Please use a password of at least 8 characters.');
  const fid = uid('f_');
  S.families[fid] = { id: fid, parentName: name.trim(), email, created: Date.now(), children: [], rewardGoals: [], notices: [],
    plan: { tier: 'solo', cycle: 'monthly', status: 'trial', trialEnds: T.trialEndFrom(Date.now()), renews: T.trialEndFrom(Date.now()), extraSeats: 0, addOns: [], method: null, reminders: true }, invoices: [] };
  S.users[email] = { email, name: name.trim(), hash: await hash(password), familyId: fid };
  S.session = { email, role: 'parent' }; persist(); return S.families[fid];
}
export async function login(email, password) {
  if (MODE === 'server') { await flush(); hydrate(await api.call('POST', 'api/login', { email, password })); persist(); await loadLibrary(); return; }
  const u = S.users[email.trim().toLowerCase()];
  if (!u || u.hash !== await hash(password)) throw new Error('That email and password don\'t match an account.');
  S.session = { email: u.email, role: 'parent' }; persist();
}
export async function logout() { if (MODE === 'server') { await flush().catch(() => {}); await api.call('POST', 'api/logout').catch(() => {}); S = blank(); ls.set('studywise:role', null); return; } S.session = null; persist(); }
/** Parental gate: check the parent password without changing who is signed in. */
export async function verifyParent(password) {
  if (MODE === 'server') { await api.call('POST', 'api/verify-password', { password }); return true; }
  const u = me(); if (!u || u.hash !== await hash(password)) throw new Error('That password isn\'t right.'); return true;
}
export const me = () => S.session && S.users[S.session.email];
/* ---------------- question library (written in the admin dashboard) ---------------- */
const LIB_KEY = 'studywise:library';
/** Load the live library questions so they are mixed into practice (server: every family; preview: this browser's). */
export async function loadLibrary() { if (MODE !== 'server' || !S.session) return; try { LIB.setLibrary((await api.call('GET', 'api/questions')).questions); } catch (e) { /* practice works without them */ } }
const libLocal = () => ls.get(LIB_KEY) || [];
const libStoreLocal = list => { ls.set(LIB_KEY, list); LIB.setLibrary(list); };
const libCheck = q => LIB.validateQuestion(q, { topics: TOPICS, subtopics: SUBTOPICS });
export async function libraryAll() { if (MODE === 'server') return (await api.call('GET', 'api/admin/questions')).questions; return libLocal(); }
export async function librarySave(q, id = null) {
  if (MODE === 'server') { const r = id ? await api.call('PUT', `api/admin/questions/${encodeURIComponent(id)}`, q) : await api.call('POST', 'api/admin/questions', q); await loadLibrary(); return r.question; }
  const c = libCheck(q); const list = libLocal(); const now = Date.now(); const i = id ? list.findIndex(x => x.id === id) : -1;
  const row = { ...c, id: i > -1 ? id : uid('lq_'), author: me()?.email || '', created: i > -1 ? list[i].created : now, updated: now }; if (i > -1) list[i] = row; else list.unshift(row); libStoreLocal(list); return row;
}
export async function libraryDelete(id) { if (MODE === 'server') { await api.call('DELETE', `api/admin/questions/${encodeURIComponent(id)}`); await loadLibrary(); return; } libStoreLocal(libLocal().filter(x => x.id !== id)); }
export async function libraryImport(rows) {
  if (MODE === 'server') { const r = await api.call('POST', 'api/admin/questions/import', { questions: rows }); await loadLibrary(); return r; }
  let added = 0, updated = 0; const errors = []; for (const r of rows) { try { const had = r.id && libLocal().some(x => x.id === r.id); await librarySave(r, had ? r.id : null); had ? updated++ : added++; } catch (e) { errors.push({ row: r.row, message: e.message }); } }
  return { added, updated, errors };
}
/* ---------------- account: confirm email, passwords, your data ---------------- */
const needServer = what => { if (MODE !== 'server') throw new Error(`${what} needs the KitePrep server. In this preview, accounts live only in this browser.`); };
export const emailVerified = () => MODE !== 'server' || me()?.emailVerified !== false;
export async function resendVerify() { needServer('Confirming your email'); return api.call('POST', 'api/email/verify/send'); }
export async function confirmEmail(token) { needServer('Confirming your email'); const r = await api.call('POST', 'api/email/verify', { token }); const u = me(); if (u && u.email === r.email) u.emailVerified = true; return r; }
export async function forgotPassword(email) { needServer('Resetting a password'); return api.call('POST', 'api/password/forgot', { email }); }
export async function resetPassword(token, password) { needServer('Resetting a password'); hydrate(await api.call('POST', 'api/password/reset', { token, password })); persist(); }
export async function changePassword(current, password) {
  if (MODE === 'server') return api.call('POST', 'api/password/change', { current, password });
  const u = me(); if (!u || u.hash !== await hash(current)) throw new Error('Your current password isn\'t right.'); if (String(password).length < 8) throw new Error('Please use a password of at least 8 characters.'); u.hash = await hash(password); persist(); return { ok: true };
}
/** Everything we hold about this family, as a JSON file (UK GDPR right of access). */
export async function exportData() {
  if (MODE === 'server') { await flush().catch(() => {}); const r = await fetch('api/account/export', { credentials: 'same-origin', cache: 'no-store' }); if (!r.ok) throw new Error('Couldn\'t prepare your data. Please try again.'); return r.blob(); }
  const f = family(); const u = me(); const { hash: _h, ...user } = u;
  return new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), about: 'Everything this browser stores about your family (preview mode).', account: user, family: f, children: kids() }, null, 2)], { type: 'application/json' });
}
/** Remove the account and every child's data (UK GDPR right to erasure). */
export async function deleteAccount(password) {
  if (MODE === 'server') { await api.call('POST', 'api/account/delete', { password, confirm: 'DELETE' }); S = blank(); ls.set('studywise:role', null); ls.set('studywise:outbox', null); return; }
  const u = me(); if (!u || u.hash !== await hash(password)) throw new Error('That password isn\'t right.');
  const f = family(); for (const id of f.children) delete S.children[id]; delete S.families[f.id]; delete S.users[u.email]; S.session = null; persist();
}
/** Error monitoring: send unexpected app errors to the server (no personal data; at most 10 per page load). */
const reported = new Set();
export function reportError(message, detail = '') {
  if (MODE !== 'server' || reported.size >= 10) return; const key = String(message).slice(0, 200); if (reported.has(key)) return; reported.add(key);
  api.call('POST', 'api/errors', { message: key, detail: String(detail || '').slice(0, 3000), url: location.pathname + location.hash.replace(/\/(verify|reset)\/.*/, '/$1/…') }, { keepalive: true }).catch(() => {});
}
export const family = () => { const u = me(); const f = u && S.families[u.familyId]; if (!f) return f;
  // When the free trial ends, the pupil area locks until a plan is chosen (the server decides in server mode; the demo can preview it).
  if (f.trialPreview === 'ended') f.access = false; else if (MODE !== 'server') f.access = !(f.plan.status === 'trial' && f.plan.trialEnds <= Date.now() && !f.trialPreview); else if (f.trialPreview && f.access === false && f.demo) f.access = true;
  return f; };
// The demo login. A separate address from the public contact inbox (hello@), because the demo password is shared publicly.
export const DEMO_EMAIL = 'demo@kiteprep.com'; const OLD_DEMO = 'demo@studywise.app';
export const isDemo = () => { const f = family(); return !!f && (!!f.demo || f.email === DEMO_EMAIL || f.email === OLD_DEMO); };
/** Admins see #/admin: ADMIN_EMAILS on the server; in the local demo, the demo family can preview it. */
export const isAdmin = () => false; // admins sign in separately on #/admin (adminauth.js); a family account is never an admin
export const child = id => S.children[id];
export const kids = () => { const f = family(); return f ? f.children.map(id => S.children[id]).filter(Boolean) : []; };
export function enterChild(id, pin) {
  const c = S.children[id]; if (!c) throw new Error('Child not found');
  if (c.pin && pin !== c.pin) throw new Error('That PIN isn\'t right. Ask a grown-up!');
  if (family().access === false) throw new Error('The free trial has ended. Ask a grown-up to choose a plan in Plan & billing.');
  syncYear(c); S.session.role = 'child'; S.session.childId = id; touchStreak(c); ensureHomework(c); persist(); return c;
}
export function exitChild() { if (S.session) { S.session.role = 'parent'; delete S.session.childId; persist(); } }
export const activeChild = () => S.session && S.session.role === 'child' ? S.children[S.session.childId] : null;

export function seatInfo(f = family()) { const p = f.plan; const seats = PLANS[p.tier].seats + (p.tier === 'family' ? p.extraSeats : 0); return { used: f.children.length, seats, free: seats - f.children.length }; }

/** UK school year from date of birth: Year N = age on 1 September of the current school year − 4. */
export function yearFromDob(dob, now = new Date()) {
  if (!dob) return null; const b = new Date(dob); if (isNaN(b)) return null;
  const start = new Date(now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1, 8, 1);
  let age = start.getFullYear() - b.getFullYear(); if (b.getMonth() > 8 || (b.getMonth() === 8 && b.getDate() > 1)) age--;
  return age - 4;
}
export function ageOf(dob) { if (!dob) return null; const b = new Date(dob), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; }
/** Keep the year group current: from date of birth when known (moves up every September). */
function syncYear(c) { const y = yearFromDob(c.dob); if (y && y >= 2 && y <= 7 && y !== c.year) { c.year = y; c.today = null; } }
export const AVATARS = ['🦊', '🐼', '🦁', '🐯', '🐨', '🐸', '🦉', '🐙', '🦄', '🐲', '🐵', '🐧'];
export const HOUSES = [{ id: 'ember', name: 'Ember', color: '#E8553A' }, { id: 'tide', name: 'Tide', color: '#1677C9' }, { id: 'grove', name: 'Grove', color: '#1D8F52' }, { id: 'summit', name: 'Summit', color: '#7A4FD6' }];

export function addChild({ name, year, avatar, pin, exams, schools, dob }) {
  const f = family(); const id = uid('c_');
  const house = HOUSES[Object.keys(S.children).length % 4].id;
  S.children[id] = { id, familyId: f.id, name: name.trim(), year: +year, avatar: avatar || pick(AVATARS), pin: pin || '', exams: exams && exams.length ? exams : ['universal'], schools: schools || [], house,
    dailyMins: 40, dob: dob || null, created: Date.now(), coins: 50, xp: 0, housePoints: 0, streak: 0, lastDay: null, progress: {}, log: [], homework: [], certificates: [], badges: [], mocks: [], owned: ['bg-sky'], equipped: { bg: 'bg-sky', hat: null }, writing: [] };
  f.children.push(id); ensureHomework(S.children[id]); persist(); return S.children[id];
}
export function updateChild(id, patch) { Object.assign(S.children[id], patch); persist(); }
export async function removeChild(id) { if (MODE === 'server') await api.call('DELETE', `api/children/${encodeURIComponent(id)}`); const f = family(); f.children = f.children.filter(x => x !== id); delete S.children[id]; delete synced.children[id]; persist(); }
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
  const stg = L.stage(c, topicId); const complete = stg.key === 'mastered';
  const status = !p.n ? 'new' : complete ? 'complete' : acc >= 65 ? 'secure-ish' : 'learning';
  const medal = !complete ? null : acc >= 95 ? 'Gold' : acc >= 88 ? 'Silver' : 'Bronze';
  const mp = c.model?.topics?.[topicId];
  return { stage: stg, mastery: mp && mp.n ? Math.round(mp.p * 100) : (complete ? 85 : 0), confidence: L.confidence(c, topicId), checkReady: L.readyForCheck(c, topicId), answered: p.n, correct: p.k, lifetimeAcc: p.n ? Math.round(p.k / p.n * 100) : 0, acc, avgTime: Math.round(avg), target, speed, speedPct, perf, complete, status, medal, lastAt: p.last || null, title: t.title, subject: t.subject, sessions: p.sessions || 0, doneAt: p.doneAt || null };
}
export function recordAnswer(c, q, correct, seconds, meta = {}) {
  const p = c.progress[q.topic] ||= { a: [], n: 0, k: 0, t: 0, sessions: 0 };
  p.a.push({ c: correct ? 1 : 0, s: Math.round(seconds), d: Date.now() }); if (p.a.length > 60) p.a.shift();
  p.n++; p.k += correct ? 1 : 0; p.t += seconds; p.target = q.target || 40; p.last = Date.now();
  c.log.push({ d: Date.now(), topic: q.topic, c: correct ? 1 : 0, s: Math.round(seconds) }); if (c.log.length > 3000) c.log.shift();
  if (MODE === 'server') outbox.answers.push({ id: uid('a_'), childId: c.id, topic: q.topic, correct: !!correct, seconds: Math.round(seconds * 10) / 10, at: Date.now() });
  const events = [];
  const obs = L.observe(c, q, { correct, seconds, level: meta.level || q.level || 2, hints: meta.hints || 0, given: meta.given ?? null, conf: meta.conf || null, mode: meta.mode || 'practice', misLabel: meta.misLabel || null });
  if (obs.misconception) events.push({ misconception: obs.misconception });
  if (obs.levelUp) events.push({ levelUp: obs.levelUp });
  if (obs.after !== obs.before && ['improving', 'confident'].includes(obs.after) && L.STAGES[obs.after].step > L.STAGES[obs.before].step) events.push({ stageUp: L.STAGES[obs.after] });
  if (correct && meta.mode !== 'diagnostic') { const bonus = !meta.hints && seconds <= (q.target || 40) * .8 ? 5 : 0; const base = meta.hints ? 5 : 10; earn(c, base, meta.hints ? 'Correct answers with a hint' : 'Correct answers', 1); if (bonus) earn(c, bonus, 'Speed bonuses'); c.xp += base + bonus; events.push({ coins: base + bonus, speedBonus: !!bonus }); }
  L.snapshot(c); checkBadges(c, events); persist(); return events;
}
/** Called after a mastery check. Passing confirms mastery: tick, certificate, coins and spaced reviews. */
export function finishCheck(c, topicId, correct, total, hintsUsed = 0) {
  const passed = L.completeCheck(c, topicId, correct, total, hintsUsed); const events = [];
  if (passed) {
    const p = c.progress[topicId] ||= { a: [], n: 0, k: 0, t: 0, sessions: 0 }; const first = !p.done; p.done = true; p.doneAt = p.doneAt || Date.now();
    if (first) { const st = topicStats(c, topicId); const medal = correct === total && st.speed !== 'Needs speed' ? 'Gold' : correct === total ? 'Silver' : 'Bronze';
      earn(c, 100, `Mastered ${TOPICS[topicId].title}`, 10); c.xp += 100;
      events.push({ topicComplete: true, cert: award(c, { type: 'topic', title: `${st.title} — ${medal}`, detail: `Mastered: ${correct}/${total} on the mastery check with no hints, ${st.acc}% recent accuracy, ${st.avgTime}s per question.`, medal, topic: topicId }) });
      checkSubject(c, TOPICS[topicId].subject, events); }
  }
  L.snapshot(c); checkBadges(c, events); persist(); return { passed, events };
}
export function finishReview(c, topicId, correct, total) { const r = L.completeReview(c, topicId, correct, total); if (r.ok) earn(c, 20, `Review passed: ${TOPICS[topicId].title}`); L.snapshot(c); persist(); return r; }
export function finishFix(c, topicId) { L.markFixed(c, topicId); earn(c, 15, `Fixed a mix-up: ${TOPICS[topicId].title}`); persist(); }
/** Keep the study plan current: rebuilt every few days and whenever the exam date changes. */
export function refreshPlan(c, force = false) { if (force || L.planStale(c)) { c.plan = L.buildPlan(c); persist(); } return c.plan; }
export function savePlanSettings(c, settings) { c.planSettings = { ...(c.planSettings || {}), ...settings }; c.plan = L.buildPlan(c); persist(); return c.plan; }
function checkSubject(c, subject, events) {
  const list = SYLLABUS[subject].filter(t => !t.writing);
  if (list.every(t => topicStats(c, t.id).complete) && !c.certificates.some(x => x.type === 'subject' && x.subject === subject)) {
    const avg = Math.round(list.reduce((s, t) => s + topicStats(c, t.id).acc, 0) / list.length);
    events.push({ cert: award(c, { type: 'subject', subject, title: `${({ maths: 'Maths', english: 'English', vr: 'Verbal Reasoning', nvr: 'Non-Verbal Reasoning' })[subject]} syllabus complete`, detail: `Every topic mastered with ${avg}% average accuracy.`, medal: avg >= 92 ? 'Gold' : avg >= 85 ? 'Silver' : 'Bronze' }) });
    earn(c, 500, `Completed the ${subject} syllabus`);
  }
}
/** Every coin and house point is recorded in a ledger (grouped by day and reason) so the totals can be explained. */
export function earn(c, coins, reason, hp = 0, d = L.dayKey()) {
  c.coins += coins; if (hp) c.housePoints += hp; const led = c.ledger ||= [];
  const last = led.findLast ? led.findLast(x => x.d === d && x.r === reason) : [...led].reverse().find(x => x.d === d && x.r === reason);
  if (last) { last.c += coins; last.h += hp; last.n++; } else led.push({ d, r: reason, c: coins, h: hp, n: 1 });
  if (led.length > 800) led.splice(0, led.length - 800);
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
function checkBadges(c, events) { for (const b of BADGES) if (!c.badges.includes(b.id) && b.test(c)) { c.badges.push(b.id); earn(c, 25, `Badge: ${b.name}`); events.push({ badge: b }); } }
function touchStreak(c) {
  const today = new Date().toDateString(); if (c.lastDay === today) return;
  const y = new Date(Date.now() - DAY).toDateString(); c.streak = c.lastDay === y ? c.streak + 1 : 1; c.bestStreak = Math.max(c.bestStreak || 0, c.streak); c.lastDay = today; checkBadges(c, []);
}
export function subjectSummary(c, subject) {
  const list = SYLLABUS[subject].filter(t => !t.writing); const st = list.map(t => topicStats(c, t.id)); const started = st.filter(s => s.answered);
  return { total: list.length, complete: st.filter(s => s.complete).length, acc: started.length ? Math.round(started.reduce((a, s) => a + s.acc, 0) / started.length) : 0, perf: started.length ? Math.round(started.reduce((a, s) => a + s.perf, 0) / started.length) : 0, answered: st.reduce((a, s) => a + s.answered, 0) };
}
export function readiness(c) { return L.readinessModel(c).readiness; }
export function readinessOld(c) {
  const pr = profile(c); let tot = 0, wsum = 0;
  for (const s of pr.subjects) { const sm = subjectSummary(c, s); const cover = sm.complete / sm.total; const score = sm.answered ? (sm.perf * .6 + cover * 100 * .4) : 0; tot += score * (pr.weights[s] || 25); wsum += pr.weights[s] || 25; }
  const mockBoost = c.mocks.length ? Math.min(10, c.mocks.slice(0, 3).reduce((a, m) => a + m.pct, 0) / 3 / 10) : 0;
  return Math.min(100, Math.round(tot / wsum * .92 + mockBoost));
}
export function weakest(c, n = 3) {
  const pr = profile(c); return pr.subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)).map(t => ({ t, st: topicStats(c, t.id) }))
    .sort((a, b) => (a.st.complete - b.st.complete) || ((a.st.answered ? a.st.mastery : 30) - (b.st.answered ? b.st.mastery : 30)) || (a.t.order - b.t.order)).slice(0, n);
}
export function activity(c, days = 14) {
  const out = []; for (let i = days - 1; i >= 0; i--) { const d0 = new Date(); d0.setHours(0, 0, 0, 0); const s = d0.getTime() - i * DAY, e = s + DAY; const l = c.log.filter(x => x.d >= s && x.d < e); out.push({ day: new Date(s), n: l.length, ok: l.filter(x => x.c).length, mins: Math.round(l.reduce((a, x) => a + x.s, 0) / 60) }); }
  return out;
}

/* ---------------- cohort comparison ---------------- */
// In production these figures come from anonymised results of KitePrep users in the same school year
// sitting the same exam. Locally we model the cohort deterministically so comparisons are stable.
const ncdf = z => { const t = 1 / (1 + .2316419 * Math.abs(z)); const d = .3989423 * Math.exp(-z * z / 2); const p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const cohortCache = {};
/** Server mode: fetch real cohort statistics for this child's year group and exam. */
export async function loadCohort(c) {
  if (MODE !== 'server' || !c) return null; const hit = cohortCache[c.id]; if (hit && Date.now() - hit.at < 300e3) return hit.data;
  try { const data = await api.call('GET', `api/cohort?childId=${encodeURIComponent(c.id)}`); cohortCache[c.id] = { at: Date.now(), data }; return data; } catch (e) { return null; }
}
/** Where comparison figures come from: real pupils, or the model while a cohort is still small. */
export function cohortSource(c) {
  const d = cohortCache[c.id]?.data; if (!d) return { live: false, size: 0, min: 20 };
  const live = Object.values(d.topics).filter(t => t.n >= d.minChildren).length; return { live: live > 0, liveTopics: live, size: d.size, min: d.minChildren };
}
export function cohort(c, topicId) {
  const real = cohortCache[c.id]?.data; const rt = real && real.topics[topicId];
  if (rt && rt.n >= real.minChildren) { const st = topicStats(c, topicId); const pct = st.answered ? Math.max(1, Math.min(99, Math.round(ncdf((st.acc - rt.mean) / rt.sd) * 100))) : null;
    return { mean: rt.mean, sd: rt.sd, time: rt.time, size: rt.n, pct, live: true, band: bandOf(pct) }; }
  // On the real service we never invent comparison figures: until enough real pupils have done a topic, there is no comparison.
  if (MODE === 'server') return { mean: null, sd: null, time: null, size: 0, pct: null, live: false, pending: true, band: '—' };
  const ex = profile(c).ids.join('+'); const rnd = seeded(`${ex}|${c.year}|${topicId}`);
  const t = TOPICS[topicId]; const mean = Math.round(62 + rnd() * 16 - (t.subject === 'nvr' ? 4 : 0) + (c.year - 5) * 4), sd = 13 + Math.round(rnd() * 4);
  const time = Math.round((c.progress[topicId]?.target || 40) * (1 + rnd() * .3)); const size = 800 + Math.floor(rnd() * 3400);
  const st = topicStats(c, topicId); const pct = st.answered ? Math.max(1, Math.min(99, Math.round(ncdf((st.acc - mean) / sd) * 100))) : null;
  return { mean, sd, time, size, pct, live: false, band: bandOf(pct) };
}
const bandOf = pct => pct == null ? '—' : pct >= 90 ? 'Top 10%' : pct >= 75 ? 'Above average' : pct >= 40 ? 'Average' : pct >= 20 ? 'Below average' : 'Needs support';
export function cohortOverall(c) {
  const pr = profile(c); const ids = pr.subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing).map(t => t.id)).filter(id => topicStats(c, id).answered);
  if (!ids.length) return null; if (MODE === 'server') { ids.splice(0, ids.length, ...ids.filter(id => cohort(c, id).live)); if (!ids.length) return null; } const p = Math.round(ids.reduce((a, id) => a + cohort(c, id).pct, 0) / ids.length); const r = seeded(pr.ids.join('+') + c.year);
  const src = cohortSource(c);
  return { pct: p, size: src.live ? src.size : 2400 + Math.floor(r() * 5200), live: src.live, label: pr.name, year: c.year };
}
/** Estimated standardised score (mean 100, SD 15, typical 11+ scale 69–141). */
/** Estimated KS2 scaled score from a raw percentage: roughly 57% of marks reaches 100 (the expected standard). */
export const satsScaled = pct => Math.max(80, Math.min(120, Math.round(pct < 57 ? 80 + pct / 57 * 20 : 100 + (pct - 57) / 43 * 20)));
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
  for (const x of w.slice(0, 2 - open.length)) setHomework(c, { title: `${x.t.title}`, topics: [x.t.id], n: 10, dueDays: 3, mins: 15, setBy: 'auto', note: 'Set by your KitePrep teacher based on your progress.' });
}
export function completeHomework(c, hwId, { correct, total, seconds, answers = [] }) {
  const h = c.homework.find(x => x.id === hwId); h.status = 'done'; h.completedAt = Date.now(); h.score = correct; h.total = total; h.seconds = Math.round(seconds); h.withinTime = seconds <= h.mins * 60;
  h.review = answers.map(a => ({ t: a.q.topic, c: a.correct ? 1 : 0, s: Math.round(a.secs), h: a.hints || 0, q: strip(a.q.prompt).slice(0, 220), a: a.q.pics ? 'the correct figure' : strip(a.q.answer).slice(0, 80), g: a.q.pics ? (a.correct ? 'the correct figure' : 'a different figure') : strip(a.given ?? '').slice(0, 80) }));
  const onTime = h.completedAt <= h.due; const ev = [];
  if (onTime) earn(c, 30, `Homework on time: ${h.title}`, 5);
  if (onTime && h.withinTime && correct / total >= .8) ev.push({ cert: award(c, { type: 'homework', title: `Homework star: ${h.title}`, detail: `${correct}/${total} correct, finished in ${Math.round(seconds / 60)} min, before the deadline.`, medal: correct === total ? 'Gold' : 'Silver' }) });
  checkBadges(c, ev); ensureHomework(c); persist(); return { onTime, ev };
}

/* ---------------- mocks ---------------- */
export function saveMock(c, m) {
  const pct = Math.round(m.correct / m.total * 100); const rnd = seeded(profile(c).ids.join('+') + c.year + 'mock');
  const rm = cohortCache[c.id]?.data?.mock; const useReal = rm && rm.n >= 20;
  const cohortMean = useReal ? rm.mean : 58 + rnd() * 10; const sd = useReal ? rm.sd : 15; const cp = Math.round(ncdf((pct - cohortMean) / sd) * 100);
  // SATs mocks: an estimated scaled score (80–120) from the raw percentage; the real conversion table changes every year.
  const sats = m.exam === 'sats'; const std = sats ? satsScaled(pct) : stdScore(cp);
  const rec = { id: uid('mock_'), date: Date.now(), ...m, pct, std, scale: sats ? 'sats' : 'elevenplus', cohortPct: cp, liveCohort: !!useReal };
  if (MODE === 'server') outbox.mocks.push({ id: rec.id, childId: c.id, exam: m.exam, correct: m.correct, total: m.total, seconds: Math.round(m.seconds) });
  c.mocks.unshift(rec); earn(c, 150, `Mock exam: ${m.examName}`, 15);
  // Certificates are earned: a mock certificate needs at least 50%.
  const cert = pct >= 50 ? award(c, { type: 'mock', title: `${m.examName} mock exam`, detail: `Scored ${m.correct}/${m.total} (${pct}%) — estimated ${sats ? 'scaled' : 'standardised'} score ${rec.std}${sats ? (rec.std >= 100 ? ' (expected standard met)' : ' (working towards the expected standard)') : ''}.`, medal: pct >= 85 ? 'Gold' : pct >= 70 ? 'Silver' : 'Bronze' }) : null;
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
export function buy(c, id) { const it = SHOP.find(x => x.id === id); if (c.owned.includes(id)) return equip(c, id); if (c.coins < it.cost) throw new Error(`You need ${it.cost - c.coins} more coins.`); earn(c, -it.cost, `Shop: ${it.name}`); c.owned.push(id); equip(c, id); }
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
/* AI (server with ANTHROPIC_API_KEY): Socratic hints and a coach's summary. No names or personal details are sent. */
export async function aiHint(q) {
  const r = await api.call('POST', 'api/ai/hint', { topic: TOPICS[q.topic].title, subject: TOPICS[q.topic].subject, prompt: strip(q.prompt).slice(0, 1200), passage: q.passage ? strip(q.passage.text).slice(0, 2500) : null, choices: q.pics ? null : q.choices, answer: q.pics ? null : strip(q.answer), method: q.explain.map(strip) });
  return r.hint;
}
export async function aiInsights(c, kind = 'report') {
  const r = L.readinessModel(c); const pr = profile(c);
  const facts = { kind, yearGroup: c.year, exam: pr.name, examDate: c.planSettings?.examDate || null, daysLeft: r.daysLeft, readiness: r.readiness, predictedScore: r.predictedStd, targetScore: r.target, trendPerWeek: r.slopePerWeek, onTrack: r.onTrack,
    subjects: Object.fromEntries(pr.subjects.map(s => [s, r.bySubject[s]])), pace: L.pace(c).label, independence: L.independence(c), calibration: L.calibration(c),
    gaps: L.gaps(c, { limit: 6 }).map(g => (TOPICS[g.topic].title + (g.name ? ' — ' + g.name : '')) + ` (${Math.round(g.p * 100)}%)`), misconceptions: L.misconceptions(c).slice(0, 4).map(m => m.label + ` (${TOPICS[m.topic].title}, ×${m.count})`),
    strengths: Object.keys(c.model?.topics || {}).filter(id => L.stage(c, id).key === 'mastered').map(id => TOPICS[id].title).slice(0, 8), next: L.recommend(c, 5).map(x => `${x.verb}: ${x.title || ''}`),
    plan: c.plan ? { phases: c.plan.phases.map(p => `${p.label} (${p.weeks} wk)`), sessionsPerWeek: c.plan.stats.sessionsPerWeek, fits: c.plan.stats.fits } : null };
  const res = await api.call('POST', 'api/ai/insights', { facts }); c.ai = { ...(c.ai || {}), [kind]: { ...res, at: Date.now() } }; persist(); return res;
}
/* Monthly reports: built in the browser (preview) or on the server, where they are also saved and emailed. */
export async function listReports(c) { if (MODE !== 'server') return { reports: [], email: false }; await flush(); return api.call('GET', `api/reports?childId=${encodeURIComponent(c.id)}`); }
export async function generateReport(c, month) { await flush(); return (await api.call('POST', 'api/reports/generate', { childId: c.id, month })).report; }
export async function emailReport(c, month) { await flush(); return api.call('POST', 'api/reports/email', { childId: c.id, month }); }
export async function setEmailReports(on) { const f = family(); f.emailReports = on; if (MODE === 'server') await api.call('PUT', 'api/family', { emailReports: on }); else persist(); }
export const emailReportsOn = () => family()?.emailReports !== false;
/* Server billing — Stripe Checkout, subscription changes and the customer portal. */
export async function billingCheckout(choice) { await flush(); return api.call('POST', 'api/billing/checkout', choice); }
export async function billingChange(choice) { return hydrateFamily(await api.call('POST', 'api/billing/change', choice)); }
export async function billingCancel() { return hydrateFamily(await api.call('POST', 'api/billing/cancel')); }
export async function billingResume() { return hydrateFamily(await api.call('POST', 'api/billing/resume')); }
export async function billingPortal() { return api.call('POST', 'api/billing/portal'); }
export async function billingSync(sessionId) { return hydrateFamily(await api.call('POST', 'api/billing/sync', sessionId ? { sessionId } : {})); }
export async function addSeat() { return hydrateFamily(await api.call('POST', 'api/billing/seats')); }
export function cancelPlan(f) { f.plan.cancelAt = f.plan.renews; f.plan.status = 'cancelling'; persist(); }
export function resumePlan(f) { f.plan.cancelAt = null; f.plan.status = 'active'; persist(); }

/* ---------------- demo family ---------------- */
export async function seedDemo() {
  const email = DEMO_EMAIL;
  // Browsers that already hold the old demo family keep it, under the new address.
  if (MODE === 'local' && S.users[OLD_DEMO] && !S.users[email]) { const u = S.users[email] = { ...S.users[OLD_DEMO], email }; delete S.users[OLD_DEMO]; const f = S.families[u.familyId || u.family]; if (f && f.email === OLD_DEMO) f.email = email; }
  if (MODE === 'server') {
    try { await login(email, 'demo-password'); } catch (e) { if (e.status !== 401) throw e; await signup({ name: 'Alex Morgan', email, password: 'demo-password' }); }
    if (kids().length) return;
  } else if (S.users[email]) { S.session = { email, role: 'parent' }; persist(); return; }
  else await signup({ name: 'Alex Morgan', email, password: 'demo-password' });
  const f = family();
  if (MODE === 'local') f.plan = { ...f.plan, tier: 'family', cycle: 'yearly', status: 'active', extraSeats: 1, addOns: ['writing'], method: { type: 'card', label: 'Visa •••• 4242' }, renews: Date.now() + 200 * DAY };
  if (MODE === 'local') f.invoices.push({ id: 'INV-1001', date: Date.now() - 165 * DAY, amount: quote('family', 'yearly', 1, ['writing']).total, desc: 'Family plan (yearly) + 1 sibling + add-ons', method: 'Visa •••• 4242', status: 'Paid' });
  const a = addChild({ name: 'Maya', year: 5, avatar: '🦊', pin: '1234', exams: ['kent'], schools: ['Tonbridge Grammar School'] });
  const b = addChild({ name: 'Leo', year: 4, avatar: '🐼', pin: '', exams: ['universal'], schools: [] });
  const z = addChild({ name: 'Zara', year: 6, avatar: '🦉', pin: '', exams: ['sats'], schools: [] });
  const sim = (c, skill, days) => {
    for (const s of profile(c).subjects) for (const t of SYLLABUS[s]) { if (t.writing) continue; const n = R(0, 3) ? R(8, 28) : 0; const sk = skill + R(-15, 12) / 100;
      const subs = Object.keys(SUBTOPICS[t.id] || { core: 1 });
      for (let i = 0; i < n; i++) { const q = { topic: t.id, target: 40, sub: subs[i % subs.length], choices: [1, 2, 3, 4, 5] }; const corr = Math.random() < sk; const d = Date.now() - R(0, days) * DAY; const p = c.progress[t.id] ||= { a: [], n: 0, k: 0, t: 0, sessions: 0 }; const sec = R(18, 60);
        p.a.push({ c: corr ? 1 : 0, s: sec, d }); p.n++; p.k += corr; p.t += sec; p.target = 40; p.last = d; c.log.push({ d, topic: t.id, c: corr ? 1 : 0, s: sec }); L.observe(c, q, { correct: corr, seconds: sec, level: L.expectedLevel(c), hints: Math.random() < .15 ? 1 : 0 }); }
      const mt = c.model?.topics?.[t.id]; if (mt && mt.p >= 0.85 && mt.n >= 12) { mt.checked = Date.now() - R(2, days) * DAY; mt.review = { due: Date.now() + R(-3, 10) * DAY, interval: 7 }; }
      const st = topicStats(c, t.id); if (st.complete) { c.progress[t.id].done = true; c.progress[t.id].doneAt = Date.now() - R(1, days) * DAY; award(c, { type: 'topic', title: `${st.title} — ${st.medal}`, detail: `Completed with ${st.acc}% accuracy, ${st.avgTime}s average per question (${st.speed}).`, medal: st.medal, topic: t.id }); } }
    c.log.sort((x, y) => x.d - y.d); c.coins = 50; c.housePoints = 0; c.ledger = []; c.xp = c.log.length * 10;
    for (const l of c.log) if (l.c) earn(c, 10, 'Correct answers', 1, L.dayKey(l.d));
    for (const [id, p] of Object.entries(c.progress)) if (p.done) earn(c, 100, `Mastered ${TOPICS[id].title}`, 10, L.dayKey(p.doneAt || Date.now()));
    c.ledger.sort((x, y) => x.d < y.d ? -1 : 1); earn(c, -Math.min(c.coins - 300, 650), 'Shop: Galaxy background, Crown', 0, L.dayKey(Date.now() - 3 * DAY)); c.streak = R(2, 9); c.lastDay = new Date(Date.now() - DAY).toDateString();
    checkBadges(c, []);
  };
  sim(a, .82, 40); sim(b, .7, 20); sim(z, .66, 25);
  saveMock(z, { exam: 'sats', examName: EXAMS.sats.name, correct: 21, total: 36, seconds: 2500, sections: [] });
  // Reading corner (Maya) and times tables history (Leo, Year 4)
  const ex = { id: uid('bk_'), title: 'The Explorer', author: 'Katherine Rundell', status: 'reading', pages: 142, rating: 5, summary: 'Four children survive a plane crash in the Amazon rainforest. They find a map that leads them to a mysterious explorer.', quote: '"The world is wider than you think." I liked it because it made me want to explore.', notes: [{ id: uid('n_'), text: 'Piranhas mostly eat fish and plants: they are not as dangerous as people think.', at: Date.now() - 2 * DAY }, { id: uid('n_'), text: 'Fred changes from wanting to win at everything to caring about the others.', at: Date.now() - DAY }], added: Date.now() - 9 * DAY, started: Date.now() - 9 * DAY, finished: null };
  const mt = { id: uid('bk_'), title: 'Matilda', author: 'Roald Dahl', status: 'finished', pages: 240, rating: 4, summary: 'Matilda is a brilliant girl with awful parents who discovers she has special powers.', quote: '', notes: [{ id: uid('n_'), text: 'Reading lots of books made Matilda clever and brave.', at: Date.now() - 20 * DAY }], added: Date.now() - 30 * DAY, started: Date.now() - 30 * DAY, finished: Date.now() - 16 * DAY, rewarded: true };
  a.reading = { books: [ex, mt], earned: {}, words: [['canopy', 'the top layer of branches in a forest', 'The monkeys swung through the canopy.', ex.id], ['bewildered', 'very confused', 'I was bewildered by the maze.', ex.id], ['ferocious', 'fierce and violent', 'The ferocious storm shook the house.', mt.id], ['triumphant', 'happy and proud after winning', 'She gave a triumphant shout.', mt.id], ['desolate', 'empty and lonely', 'The island felt desolate at night.', ex.id]].map(([word, meaning, sentence, bookId], i) => ({ id: uid('w_'), word, meaning, sentence, bookId, at: Date.now() - (i + 1) * 2 * DAY, score: i % 3, seen: 2 })) };
  b.mtc = { attempts: [{ date: Date.now() - 2 * DAY, score: 19, total: 25, avg: 3.4 }, { date: Date.now() - 9 * DAY, score: 15, total: 25, avg: 4.1 }], facts: {} };
  for (let x = 2; x <= 12; x++) for (let y = x; y <= 12; y++) { const hardOne = [7, 8, 12].includes(x) || [7, 8, 12].includes(y); const n = R(2, 5); b.mtc.facts[`${x}x${y}`] = { n, k: hardOne ? R(0, n - 1) : n, ms: n * (hardOne ? 4200 : 2300) }; }
  // Maya: completed check-up 6 weeks ago (baseline lower than now), daily readiness history, a misconception, exam date and plan
  const d0 = L.startDiagnostic(a); d0.at = Date.now() - 42 * DAY; d0.completedAt = d0.at + 3 * DAY; d0.done = true;
  for (const s of Object.keys(d0.parts)) d0.parts[s] = { done: true, at: d0.at, correct: R(8, 14), total: 20, speed: 1.1, topics: {} };
  for (const [id, t] of Object.entries(a.model.topics)) d0.baseline[id] = Math.max(0.1, t.p - 0.2 - Math.random() * 0.2);
  for (const sj of Object.keys(d0.parts)) { const tops = {}; let cr = 0, tt = 0; for (const t of SYLLABUS[sj]) { if (t.writing) continue; const bp = d0.baseline[t.id] ?? 0.2; const k = bp > 0.6 ? 2 : bp > 0.35 ? 1 : 0; tops[t.id] = { correct: k, total: 2 }; cr += k; tt += 2; } Object.assign(d0.parts[sj], { topics: tops, correct: cr, total: tt }); }
  const now = L.readinessModel(a).readiness; a.model.history = Array.from({ length: 42 }, (_, i) => ({ d: L.dayKey(Date.now() - (41 - i) * DAY), r: Math.round(now - 18 + i * 0.43 + (Math.random() * 3 - 1.5)), s: {} }));
  const pv = a.model.topics['m-place-value'] ||= { p: 0.4, p0: 0.2, n: 6, subs: {}, mis: {}, recent: [], target: 40 }; pv.mis['Rounds the wrong way: check the digit to the right'] = { n: 3, last: Date.now() - DAY }; pv.subs.decimal = { p: 0.3, n: 5, k: 1 }; pv.p = Math.min(pv.p, 0.55); pv.checked = null; if (a.progress['m-place-value']) a.progress['m-place-value'].done = false;
  const cm = a.model.topics['e-comprehension']; if (cm) { cm.subs.inference = { p: 0.32, n: 6, k: 2 }; cm.p = Math.min(cm.p, 0.6); cm.checked = null; if (a.progress['e-comprehension']) a.progress['e-comprehension'].done = false; }
  a.planSettings = { examDate: '2027-09-09', daysPerWeek: 5, minsPerDay: 30, target: 115 }; a.plan = L.buildPlan(a);
  saveMock(a, { exam: 'kent', examName: EXAMS.kent.name, correct: 24, total: 32, seconds: 1500, sections: [] });
  const done = setHomework(a, { title: 'Fractions', topics: ['m-fractions'], setBy: 'parent', dueDays: -2 }); Object.assign(done, { status: 'done', completedAt: done.due - 3600e3, score: 9, total: 10, seconds: 840, withinTime: true });
  setHomework(a, { title: 'Hidden words + analogies', topics: ['v-hidden-words', 'v-analogies'], setBy: 'parent', dueDays: 2, note: 'Do this before football on Thursday please!' });
  addRewardGoal(f, { childId: a.id, title: 'Cinema trip', coins: 1500 });
  S.session = { email, role: 'parent' }; persist(); if (MODE === 'server') await flush();
}
export const DAYMS = DAY;

/* ---------- 3-day trial ---------- */
export { T as trial };
export const trialInfo = () => T.trialInfo(family());
/** Demo only: see the trial as a new family would on day 1, 2 or 3 (0 = off). */
export function setTrialPreview(day) { const f = family(); if (day) f.trialPreview = day; else delete f.trialPreview; if (day !== 'ended') delete f.access; for (const id of f.children) if (S.children[id]) S.children[id].today = null; persist(); }
export function saveTrialReport(c, report) { c.trial = { ...(c.trial || {}), report, testAt: Date.now() }; persist(); }
/** Email the readiness report to the parent (server mode). */
export async function emailTrialReport(c) {
  if (MODE !== 'server' || !c.trial?.report) return { sent: false, reason: 'local' };
  await flush(); return api.call('POST', 'api/trial/report', { childId: c.id, report: c.trial.report });
}
/** Send the report again (parent's "Email it to me" button). */
export async function resendTrialReport(c) { if (MODE !== 'server') return { sent: false, reason: 'local' }; await flush(); return api.call('POST', 'api/trial/email', { childId: c.id }); }
/** The readiness report for a child: from their record, from the server (built there if the trial ended without the test), or, in the local demo, built here. */
export async function ensureTrialReport(c) {
  if (c.trial?.report) return c.trial.report; const t = trialInfo();
  if (MODE === 'server') { try { const j = await api.call('GET', `api/trial/report?childId=${encodeURIComponent(c.id)}`); if (j.report) { c.trial = { ...(c.trial || {}), report: j.report }; persist(); } } catch (e) { /* offline */ } }
  if (!c.trial?.report && t.ended && t.start && (MODE !== 'server' || t.preview)) saveTrialReport(c, T.buildTrialReport(c, null, t));
  return c.trial?.report || null;
}
