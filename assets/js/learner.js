// KitePrep learner model — the "brain" behind personalisation.
// Pure functions over a child record (no DOM, no storage) so they run in the browser, on the server and in tests.
//
//  • Mastery: Bayesian Knowledge Tracing per topic and per subtopic, adjusted for difficulty level, hints and speed.
//  • Stages: New → Gap → Improving → Confident → Mastered (mastery is confirmed by a no-hints mastery check).
//  • Signals: misconceptions (which wrong answers), confidence (accuracy at level, speed, independence, self-rating),
//    learning pace (mastery gained per 10 questions), spaced-review schedule, exam readiness + trajectory.
//  • Decisions: next-best-step recommendations (root-cause first), diagnostic plan, and a study plan to the exam date.
import { TOPICS, SYLLABUS } from './data/syllabus.js';
import { SUBTOPICS, PREREQS, subName } from './data/skills.js';
import { profileFor } from './data/exams.js';
import { studyOff, dayInfo } from './schedule.js';
import { lastWeak, mockThisMonth, WEEKLY } from './progress-tests.js';

const DAY = 864e5;
const BKT = { init: 0.15, learn: 0.12 };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
export const dayKey = (d = Date.now()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const profile = c => profileFor((c.exams || []).filter(e => e !== 'universal').length ? c.exams.filter(e => e !== 'universal') : ['universal']);
const examTopics = c => profile(c).subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing));

/* ---------------- year-group standards ----------------
   Question difficulty levels map to school-year standards. Each child is taught and tested at their own
   year's standard and above. Only when the check-up shows a topic is below that standard do they start lower,
   and the plan then brings that topic up to (and beyond) their year's standard. */
// The goal: every child 11+ ready by the end of Year 5, whatever year they start in or level they start at.
export const LEVELS = { 1: { short: 'Foundation', name: 'Foundation standard (Years 2–3)' }, 2: { short: 'Year 4', name: 'Year 4 standard' }, 3: { short: '11+', name: '11+ exam standard' } };
export const expectedLevel = c => (c.year || 5) <= 3 ? 1 : c.year === 4 ? 2 : 3;
/** The date the plan works towards: 31 July of Year 5 (or the exam, if that comes first). */
/* ---------------- score scales ----------------
   11+ tests report standardised scores (69–141, average 100). KS2 SATs report scaled scores (80–120): 100 = expected standard,
   110+ = a high score. Readiness (0–100%) maps onto each scale; the SATs scale is used when SATs is the child's only target. */
export const SCALES = {
  elevenplus: { key: 'elevenplus', min: 69, max: 141, k: 0.72, target: 111, exam: '11+', name: 'standardised score', passName: 'pass mark', note: 'Standardised scale used by most 11+ tests (69 to 141, average 100).' },
  sats: { key: 'sats', min: 80, max: 120, k: 0.4, target: 100, high: 110, exam: 'SATs', name: 'scaled score', passName: 'expected standard', note: 'KS2 SATs scaled score (80 to 120): 100 meets the expected standard, 110 or more is a high score.' }
};
export const scaleFor = c => profile(c).sats ? SCALES.sats : SCALES.elevenplus;
/** How much evidence is behind a prediction: answers given (a mock counts as 20). Few answers → wide range. */
export function evidenceOf(c) { const n = Object.values(c.model?.topics || {}).reduce((a, t) => a + (t.n || 0), 0) + (c.mocks || []).length * 20; return { n, level: n < 150 ? 'low' : n < 600 ? 'medium' : 'good' }; }
export const CONFIDENCE = { low: 'Low: early days, so the range is wide', medium: 'Medium: the range narrows as your child does more', good: 'Good: based on plenty of answers and mocks' };
/** An estimated score is shown as a range, never as one exact number: our scores are not yet calibrated against real exam results. */
export function scoreRange(score, SC, level = 'medium') { const hw = Math.max(2, Math.round((SC.max - SC.min) * (level === 'low' ? .14 : level === 'medium' ? .1 : .07))); return [Math.max(SC.min, score - hw), Math.min(SC.max, score + hw)]; }
export const rangeText = ([lo, hi]) => `${lo}–${hi}`;
export const toScore = (c, r) => { const s = scaleFor(c); return Math.round(clamp(s.min + r * s.k, s.min, s.max)); };
/** SATs week: the second Monday in May of the child's Year 6 (confirm the exact dates on gov.uk each year). */
export function satsDate(c, now = new Date()) {
  const startYear = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1; const y = startYear + Math.max(0, 6 - (c.year || 6)) + 1;
  const d = new Date(y, 4, 1); d.setDate(1 + ((8 - d.getDay()) % 7) + 7); return d;
}
export function goalInfo(c) {
  if (scaleFor(c).key === 'sats') { const d = c.planSettings?.examDate ? new Date(c.planSettings.examDate) : satsDate(c); if (d > new Date()) return { date: d.getTime(), label: `KS2 SATs (${d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })})`, short: 'SATs', exam: d.getTime() }; }
  const now = new Date(); const startYear = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const endY5 = new Date(startYear + Math.max(0, 5 - (c.year || 5)) + 1, 6, 31);
  const exam = c.planSettings?.examDate ? new Date(c.planSettings.examDate) : null;
  if ((c.year || 5) <= 5 && endY5 > now && (!exam || exam > endY5)) return { date: endY5.getTime(), label: 'end of Year 5', short: 'end of Year 5', exam: exam ? exam.getTime() : null };
  if (exam && exam > now) return { date: exam.getTime(), label: 'the exam', short: 'exam', exam: exam.getTime() };
  return { date: now.getTime() + 16 * 7 * DAY, label: '16 weeks from now', short: 'goal', exam: null };
}
export const levelName = l => (LEVELS[l] || LEVELS[2]).name;
/** The lowest level a topic is practised at: the child's year standard, unless the check-up placed them below it. */
export function minLevel(c, id) { const E = expectedLevel(c); const t = c.model?.topics?.[id]; return t && t.floor && t.floor < E ? t.floor : E; }
export const belowExpected = (c, id) => minLevel(c, id) < expectedLevel(c);
export const belowList = c => examTopics(c).filter(t => belowExpected(c, t.id)).map(t => t.id);
/** Placement from the check-up: at/above/below the year standard for each topic. */
export function placement(c, id) { const t = c.model?.topics?.[id]; return t?.placement || null; }
/** Highest level answered reliably (≥ 70% of the last 6 answers at that level, at least 4 answers). */
export function workingLevel(c, id) {
  const t = c.model?.topics?.[id]; if (!t) return null; let best = null;
  for (const L of [1, 2, 3]) { const r = t.recent.filter(x => x.l === L && !x.x).slice(-6); if (r.length >= 4 && avg(r.map(x => x.c)) >= 0.7) best = L; }
  return best;
}

export function ensureModel(c) {
  c.model ||= { v: 1, topics: {}, diags: [], history: [], fixes: {} };
  c.model.fixes ||= {}; c.model.diags ||= []; c.model.history ||= [];
  return c.model;
}
const tm = (c, id) => { const m = ensureModel(c); return m.topics[id] ||= { p: BKT.init, p0: null, n: 0, subs: {}, mis: {}, recent: [], checked: null, review: null, target: 40, first: null }; };

/* ---------------- Bayesian Knowledge Tracing ---------------- */
function bkt(p, correct, { guess, slip, learn }) {
  const post = correct ? p * (1 - slip) / (p * (1 - slip) + (1 - p) * guess) : p * slip / (p * slip + (1 - p) * (1 - guess));
  return clamp(post + (1 - post) * learn, 0.01, 0.99);
}
function params(q, { hints = 0, seconds = 0, level = 2 } = {}) {
  let guess = q.choices ? 1 / q.choices.length : 0.04; guess = Math.min(0.6, guess + 0.18 * hints);
  const slip = level >= 3 ? 0.07 : level <= 1 ? 0.13 : 0.1;
  let learn = BKT.learn * (level >= 3 ? 1.2 : level <= 1 ? 0.8 : 1);
  if (seconds > (q.target || 40) * 2.2) learn *= 0.5; // correct but not yet fluent
  return { guess, slip, learn };
}

/** Feed one answer into the model. Returns what changed (for feedback, rewards and reports). */
export function observe(c, q, { correct, seconds = 0, level = 2, hints = 0, given = null, conf = null, mode = 'practice', misLabel = null } = {}) {
  const t = tm(c, q.topic); const before = stage(c, q.topic).key;
  if (t.p0 == null) t.p0 = t.p; if (!t.first) t.first = Date.now();
  const pr = params(q, { hints, seconds, level });
  const E = expectedLevel(c);
  t.p = bkt(t.p, correct, pr); t.n++; t.target = q.target || 40; t.last = Date.now();
  if (level < E) t.p = Math.min(t.p, 0.69); // confidence and mastery are measured at the child's own year standard
  if (q.sub) { const s = t.subs[q.sub] ||= { p: BKT.init, n: 0, k: 0 }; s.p = bkt(s.p, correct, pr); s.n++; s.k += correct ? 1 : 0; }
  let misconception = null;
  // misLabel: a misconception spotted in the pupil's written working (whiteboard check), otherwise the known one for this wrong answer
  if (!correct && (misLabel || (given != null && q.mis && q.mis[given]))) { misconception = String(misLabel || q.mis[given]).slice(0, 120); const m = t.mis[misconception] ||= { n: 0, last: 0 }; m.n++; m.last = Date.now(); }
  t.recent.push({ c: correct ? 1 : 0, l: level, h: hints, s: Math.round(seconds), f: conf, m: misconception ? 1 : 0, d: Date.now(), x: mode === 'diagnostic' ? 1 : 0, p: Math.round(t.p * 100), mo: mode, sb: q.sub || null });
  if (t.recent.length > 30) t.recent.shift();
  let levelUp = null; // catching up: once reliable at the year standard, the floor rises to it
  if (t.floor && t.floor < E) { const wl = workingLevel(c, q.topic); if (wl && wl > t.floor) { t.floor = Math.min(E, wl); levelUp = t.floor; if (t.floor >= E) t.reachedExpected = Date.now(); } }
  // A slip on a review means the topic is due again soon.
  if (t.review && !correct && mode === 'review') { t.review.interval = 2; }
  const after = stage(c, q.topic).key;
  return { misconception, before, after, p: t.p, levelUp };
}
export const mastery = (c, id) => (c.model?.topics?.[id]?.p) ?? 0;
export const topicN = (c, id) => c.model?.topics?.[id]?.n || 0;

/* ---------------- stages ---------------- */
export const STAGES = {
  new: { key: 'new', label: 'Not started', step: 0, chip: 'c-new', kid: 'Not started' },
  gap: { key: 'gap', label: 'Knowledge gap', step: 1, chip: 'c-bad', kid: 'Let\'s learn this' },
  improving: { key: 'improving', label: 'Improving', step: 2, chip: 'c-warn', kid: 'Getting better' },
  confident: { key: 'confident', label: 'Confident', step: 3, chip: 'c-prog', kid: 'Confident' },
  mastered: { key: 'mastered', label: 'Mastered', step: 4, chip: 'c-good', kid: 'Mastered' }
};
export function stage(c, id) {
  const t = c.model?.topics?.[id]; const legacy = c.progress?.[id]?.done;
  if (!t || !t.n) return legacy ? STAGES.mastered : STAGES.new;
  if ((t.checked && t.p >= 0.75) || (legacy && t.p >= 0.7)) return STAGES.mastered;
  return t.p < 0.4 ? STAGES.gap : t.p < 0.7 ? STAGES.improving : STAGES.confident;
}
export const readyForCheck = (c, id) => { const t = c.model?.topics?.[id]; return !!t && t.p >= 0.8 && t.n >= 8 && stage(c, id).key !== 'mastered'; };

/** Mastery check: 5 questions, no hints. 4/5 or better confirms mastery and starts spaced reviews. */
export function completeCheck(c, id, correct, total, hintsUsed = 0) {
  const t = tm(c, id); const passed = total > 0 && correct / total >= 0.8 && !hintsUsed;
  t.lastCheck = { at: Date.now(), correct, total, passed };
  if (passed) { t.checked = Date.now(); t.review = { due: Date.now() + 3 * DAY, interval: 3 }; t.p = Math.max(t.p, 0.85); }
  return passed;
}
/** Spaced review: success stretches the gap (3 → 7 → 15 → 33 days…), a slip brings it back. */
export function completeReview(c, id, correct, total) {
  const t = tm(c, id); const ok = total && correct / total >= 0.8; const iv = t.review?.interval || 3;
  const next = ok ? Math.min(60, Math.round(iv * 2.2)) : 2; t.review = { due: Date.now() + next * DAY, interval: next, last: Date.now() };
  if (!ok) t.p = Math.min(t.p, 0.7);
  return { ok, nextInDays: next };
}
export const reviewDue = c => Object.entries(c.model?.topics || {}).filter(([, t]) => t.review && t.review.due <= Date.now() && t.checked).map(([id]) => id);

/* ---------------- skills, gaps & misconceptions ---------------- */
export function skills(c, id) {
  const t = c.model?.topics?.[id]; const names = SUBTOPICS[id] || {};
  return Object.entries(names).map(([sub, name]) => { const s = t?.subs?.[sub]; return { sub, name, p: s ? s.p : null, n: s ? s.n : 0, acc: s && s.n ? Math.round(s.k / s.n * 100) : null }; });
}
export function gaps(c, { limit = 10, subjects = null } = {}) {
  const list = [];
  for (const t of (subjects ? subjects.flatMap(s => SYLLABUS[s]) : examTopics(c))) {
    if (t.writing) continue; const m = c.model?.topics?.[t.id]; if (!m || !m.n) continue;
    const weakSubs = Object.entries(m.subs).filter(([k, s]) => subName(t.id, k) && s.n >= 2 && s.p < 0.5);
    if (weakSubs.length && stage(c, t.id).key !== 'mastered') for (const [sub, s] of weakSubs) list.push({ topic: t.id, sub, name: subName(t.id, sub), p: s.p, n: s.n, subject: t.subject });
    else if (m.p < 0.5) list.push({ topic: t.id, sub: null, name: null, p: m.p, n: m.n, subject: t.subject });
  }
  for (const g of list) { const root = (PREREQS[g.topic] || []).find(pq => { const pm = c.model?.topics?.[pq]; return pm && pm.n && pm.p < 0.5; }); if (root) g.root = root; }
  return list.sort((a, b) => a.p - b.p).slice(0, limit);
}
export function misconceptions(c, { days = 30 } = {}) {
  const out = []; const since = Date.now() - days * DAY;
  for (const [id, t] of Object.entries(c.model?.topics || {})) for (const [label, m] of Object.entries(t.mis || {})) if (m.last >= since) out.push({ topic: id, label, count: m.n, last: m.last, fixed: (c.model.fixes[id] || 0) > m.last });
  return out.sort((a, b) => (a.fixed - b.fixed) || b.count - a.count);
}
export const markFixed = (c, id) => { ensureModel(c).fixes[id] = Date.now(); };

/* ---------------- confidence, independence & pace ---------------- */
export function confidence(c, id) {
  const t = c.model?.topics?.[id]; if (!t || !t.n) return { score: 0, label: '—' };
  const r = t.recent.slice(-12); const atLevel = r.filter(x => x.l >= 2); const acc = avg((atLevel.length >= 3 ? atLevel : r).map(x => x.c));
  const speed = avg(r.filter(x => x.c).map(x => clamp((t.target || 40) / Math.max(1, x.s), 0, 1.2))) || 0.5;
  const indep = 1 - Math.min(1, avg(r.map(x => x.h)) / 2);
  const rated = r.filter(x => x.f); const self = rated.length >= 3 ? avg(rated.map(x => x.f === 'sure' ? 1 : x.f === 'ok' ? 0.5 : 0)) : acc;
  const score = Math.round(clamp(0.45 * acc + 0.2 * Math.min(1, speed) + 0.2 * indep + 0.15 * self, 0, 1) * 100);
  return { score, label: score >= 80 ? 'High' : score >= 60 ? 'Good' : score >= 40 ? 'Building' : 'Low', parts: { acc: Math.round(acc * 100), speed: Math.round(Math.min(1, speed) * 100), indep: Math.round(indep * 100), self: Math.round(self * 100), rated: rated.length, n: r.length } };
}
export function calibration(c) {
  const all = Object.values(c.model?.topics || {}).flatMap(t => t.recent).filter(x => x.f);
  if (all.length < 8) return null;
  const sure = all.filter(x => x.f === 'sure'), unsure = all.filter(x => x.f === 'unsure');
  return { rated: all.length, overconfident: sure.length ? Math.round(sure.filter(x => !x.c).length / sure.length * 100) : 0, underconfident: unsure.length ? Math.round(unsure.filter(x => x.c).length / unsure.length * 100) : 0 };
}
export function independence(c) {
  const all = Object.values(c.model?.topics || {}).flatMap(t => t.recent).filter(x => !x.x).sort((a, b) => a.d - b.d).slice(-120);
  if (!all.length) return null; const half = Math.floor(all.length / 2);
  const rate = a => a.length ? Math.round(a.filter(x => x.h > 0).length / a.length * 100) : 0;
  return { hintRate: rate(all), earlier: rate(all.slice(0, half)), recent: rate(all.slice(half)), answers: all.length };
}
export function pace(c) {
  const ts = Object.values(c.model?.topics || {}).filter(t => t.n >= 5 && t.p0 != null);
  const velocity = ts.length ? avg(ts.map(t => (t.p - t.p0) / t.n * 10)) : null;
  const rec = Object.values(c.model?.topics || {}).flatMap(t => t.recent.map(x => x.s / (t.target || 40))).slice(-150);
  const speedRatio = rec.length ? avg(rec) : null;
  const days = 14; const since = Date.now() - days * DAY; const log = (c.log || []).filter(l => l.d >= since);
  const active = new Set(log.map(l => dayKey(l.d))).size;
  const buckets = { Morning: [], Afternoon: [], Evening: [] }; for (const l of (c.log || []).slice(-400)) { const h = new Date(l.d).getHours(); (h < 12 ? buckets.Morning : h < 17 ? buckets.Afternoon : buckets.Evening).push(l.c); }
  const best = Object.entries(buckets).filter(([, a]) => a.length >= 15).map(([k, a]) => [k, avg(a)]).sort((a, b) => b[1] - a[1])[0];
  return {
    velocity, label: velocity == null ? 'Not enough data yet' : velocity >= 0.12 ? 'Picks new topics up quickly' : velocity >= 0.05 ? 'Steady learner' : 'Needs more practice per topic',
    advice: velocity == null ? 'Pace appears after a few practice sessions.' : velocity >= 0.12 ? 'Can move on quickly: the plan adds stretch questions and earlier mastery checks.' : velocity >= 0.05 ? 'Progressing well: keep short, regular sessions.' : 'Learns best with short, frequent sessions and more worked examples: the plan adds guided practice before independent work.',
    speedRatio, speedLabel: speedRatio == null ? '—' : speedRatio <= 0.85 ? 'Faster than exam pace' : speedRatio <= 1.15 ? 'At exam pace' : 'Slower than exam pace',
    perActiveDay: active ? Math.round(log.length / active) : 0, activeDays: active, best: best ? { when: best[0], acc: Math.round(best[1] * 100) } : null
  };
}

/* ---------------- readiness, prediction & trajectory ---------------- */
export function subjectMastery(c, subject) { const ts = SYLLABUS[subject].filter(t => !t.writing); return avg(ts.map(t => c.model?.topics?.[t.id]?.n ? c.model.topics[t.id].p : (c.progress?.[t.id]?.done ? 0.85 : 0.05))); }
export function readinessModel(c) {
  const pr = profile(c); let tot = 0, w = 0; const bySubject = {};
  for (const s of pr.subjects) { const m = subjectMastery(c, s); bySubject[s] = Math.round(m * 100); tot += m * (pr.weights[s] || 25); w += pr.weights[s] || 25; }
  const readiness = Math.round(tot / w * 100);
  const recentMock = (c.mocks || []).find(m => Date.now() - m.date < 45 * DAY);
  const SC = scaleFor(c); let predictedStd = toScore(c, readiness); if (recentMock) predictedStd = Math.round((predictedStd + recentMock.std) / 2);
  const target = c.planSettings?.target || SC.target; const goal = goalInfo(c); const examDate = goal.date;
  const daysLeft = examDate ? Math.ceil((examDate - Date.now()) / DAY) : null;
  const h = (c.model?.history || []).filter(x => Date.now() - new Date(x.d).getTime() <= 42 * DAY);
  let slope = null; if (h.length >= 3) { const xs = h.map(x => new Date(x.d).getTime() / DAY), ys = h.map(x => x.r); const mx = avg(xs), my = avg(ys); const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0); if (den > 4) slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den; }
  let projected = null, projectedStd = null, onTrack = null;
  if (daysLeft != null && daysLeft > 0 && slope != null) { projected = Math.round(clamp(readiness + slope * daysLeft * 0.75, 0, 100)); projectedStd = toScore(c, projected); onTrack = projectedStd >= target; }
  const needed = daysLeft > 0 ? Math.max(0, Math.round(((target - SC.min) / SC.k - readiness) / daysLeft * 7 * 10) / 10) : null;
  const baseStd = toScore(c, readiness); const ev = evidenceOf(c); const range = scoreRange(predictedStd, SC, ev.level);
  return { range, rangeText: rangeText(range), confidence: ev.level, evidence: ev.n, projectedRange: projectedStd == null ? null : rangeText(scoreRange(projectedStd, SC, ev.level === 'good' ? 'medium' : 'low')), scale: SC, goalLabel: goal.label, goalShort: goal.short, actualExam: goal.exam, baseStd, mockStd: recentMock ? recentMock.std : null, weights: pr.weights, subjects: pr.subjects, expected: expectedLevel(c), below: belowList(c), points: h.length, readiness, bySubject, predictedStd, target, examDate, daysLeft, slopePerWeek: slope == null ? null : Math.round(slope * 7 * 10) / 10, projected, projectedStd, onTrack, neededPerWeek: needed, mockUsed: !!recentMock };
}
export function snapshot(c) {
  const m = ensureModel(c); const d = dayKey(); const r = readinessModel(c);
  const entry = { d, r: r.readiness, s: r.bySubject }; const last = m.history[m.history.length - 1];
  if (last && last.d === d) Object.assign(last, entry); else m.history.push(entry);
  if (m.history.length > 400) m.history.shift();
}

/* ---------------- recommendations: what to do next ---------------- */
const KIND = {
  diagnostic: { icon: '🧭', verb: 'Start check-up' }, fix: { icon: '🔧', verb: 'Fix it with Pip' }, learn: { icon: '🎬', verb: 'Learn it' },
  practice: { icon: '💪', verb: 'Practise' }, check: { icon: '🏅', verb: 'Take mastery check' }, review: { icon: '🔁', verb: 'Quick review' }, stretch: { icon: '🚀', verb: 'Stretch' }
};
export const kindInfo = k => KIND[k];
export function recommend(c, n = 5) {
  const pr = profile(c); const maxW = Math.max(...Object.values(pr.weights)); const out = [];
  const diag = currentDiag(c);
  if (!diag || !diag.done) out.push({ kind: 'diagnostic', score: 1000, title: diag ? 'Finish your check-up' : 'Your KitePrep check-up', reason: diag ? 'Finish the remaining parts so your learning plan fits you exactly.' : 'Find your starting point in each subject. It takes about 15 minutes per part.', mins: 15 });
  const due = reviewDue(c);
  for (const t of examTopics(c)) {
    const id = t.id; const st = stage(c, id).key; const m = c.model?.topics?.[id]; const w = (pr.weights[t.subject] || 25) / maxW; const p = m?.p ?? 0;
    const mis = Object.entries(m?.mis || {}).filter(([, x]) => x.last > (c.model.fixes[id] || 0) && x.n >= 2 && Date.now() - x.last < 21 * DAY).sort((a, b) => b[1].n - a[1].n)[0];
    if (mis) { const subGuess = Object.entries(m.subs).filter(([k]) => subName(id, k)).sort((a, b) => a[1].p - b[1].p)[0]?.[0]; out.push({ kind: 'fix', topic: id, sub: subGuess, score: 120 + mis[1].n * 5, title: t.title, reason: `Keeps happening: “${mis[0]}”. Pip will show why, then you'll practise it step by step.`, mins: 10 }); continue; }
    if (due.includes(id)) { out.push({ kind: 'review', topic: id, score: 50 + Math.min(20, (Date.now() - m.review.due) / DAY), title: t.title, reason: 'Mastered earlier: a quick review now keeps it in long-term memory.', mins: 5 }); continue; }
    if (st === 'mastered') { if (m && m.p >= 0.9) out.push({ kind: 'stretch', topic: id, score: 5 * w, title: t.title, reason: 'Already mastered: try the hardest 11+ questions.', mins: 10 }); continue; }
    if (readyForCheck(c, id)) { out.push({ kind: 'check', topic: id, score: 70 + 10 * w, title: t.title, reason: `You're ready! Get 4 out of 5 with no hints to master ${t.title}.`, mins: 5 }); continue; }
    const weakPre = (PREREQS[id] || []).find(pq => { const pm = c.model?.topics?.[pq]; return pm && pm.n >= 2 && pm.p < 0.45; });
    if ((st === 'gap' || st === 'improving') && weakPre) { out.push({ kind: 'learn', topic: weakPre, score: 65 + 30 * w * (1 - p), title: TOPICS[weakPre].title, reason: `Build the foundation first: ${TOPICS[weakPre].title} is the key to ${t.title}.`, mins: 15, root: id }); continue; }
    const weakSub = Object.entries(m?.subs || {}).filter(([k, s]) => subName(id, k) && s.n >= 2 && s.p < 0.5).sort((a, b) => a[1].p - b[1].p)[0];
    if (st === 'new') out.push({ kind: 'learn', topic: id, score: 30 + 30 * w - t.order, title: t.title, reason: diag?.done ? 'Not covered yet: watch Pip\'s lesson, then try guided questions.' : 'New topic: start with Pip\'s lesson.', mins: 15 });
    else if (st === 'gap' && belowExpected(c, id)) out.push({ kind: 'learn', topic: id, sub: weakSub?.[0], score: 62 + 35 * w * (1 - p), title: t.title, reason: `Below ${LEVELS[expectedLevel(c)].name} at the moment: Pip will rebuild the basics, then step up to your year's level.`, mins: 15 });
    else if (st === 'gap') out.push({ kind: 'learn', topic: id, sub: weakSub?.[0], score: 55 + 35 * w * (1 - p), title: t.title, reason: weakSub ? `Gap found in ${subName(id, weakSub[0])}. Learn it step by step with hints.` : 'A knowledge gap: re-learn the key idea, then guided practice.', mins: 15 });
    else if (belowExpected(c, id)) out.push({ kind: 'practice', topic: id, sub: weakSub?.[0], score: 58 + 30 * w * (1 - p), title: t.title, reason: `Catching up: working at ${LEVELS[minLevel(c, id)].short} standard. Let's bring it up to ${LEVELS[expectedLevel(c)].name}.`, mins: 10 });
    else out.push({ kind: 'practice', topic: id, sub: weakSub?.[0], score: 45 + 30 * w * (1 - p), title: t.title, reason: weakSub ? `Nearly there: focus on ${subName(id, weakSub[0])}.` : st === 'confident' ? 'Confident: a little more practice and you can take the mastery check.' : 'Improving: practise to build accuracy and speed.', mins: 10 });
  }
  // Merge duplicates (e.g. a prerequisite suggested by two topics), keep the best score, then keep subjects varied.
  const best = new Map(); for (const r of out) { const k = r.kind + (r.topic || ''); if (!best.has(k) || best.get(k).score < r.score) best.set(k, r); }
  const sorted = [...best.values()].sort((a, b) => b.score - a.score); const picked = []; const perSub = {};
  let reviews = 0; for (const r of sorted) { const s = r.topic ? TOPICS[r.topic].subject : 'all'; if ((perSub[s] || 0) >= 2 && sorted.length > n) continue; if (r.kind === 'review' && reviews++ >= 1 && sorted.length > n) continue; perSub[s] = (perSub[s] || 0) + 1; picked.push({ ...r, ...KIND[r.kind] }); if (picked.length >= n) break; }
  return picked;
}

/* ---------------- diagnostic assessment ---------------- */
export const currentDiag = c => { const d = c.model?.diags; return d && d.length ? d[d.length - 1] : null; };
export function startDiagnostic(c) {
  const m = ensureModel(c); const pr = profile(c);
  const d = { id: 'dg' + Date.now().toString(36), at: Date.now(), parts: Object.fromEntries(pr.subjects.map(s => [s, { done: false }])), done: false, baseline: {} };
  m.diags.push(d); return d;
}
/** Items for one part: two questions per topic. The second adapts (harder after a correct answer, easier after a wrong one). */
export function diagnosticItems(c, subject) { const lvl = expectedLevel(c); return SYLLABUS[subject].filter(t => !t.writing).flatMap(t => [{ topic: t.id, n: 1, level: lvl, section: t.title }, { topic: t.id, n: 1, level: 'adapt', section: t.title }]); }
export function finishDiagnosticPart(c, subject, res) {
  const d = currentDiag(c) || startDiagnostic(c); const avgT = avg(res.answers.map(a => a.secs / (a.q.target || 40)));
  d.parts[subject] = { done: true, at: Date.now(), correct: res.correct, total: res.total, speed: Math.round(avgT * 100) / 100,
    topics: Object.fromEntries(SYLLABUS[subject].filter(t => !t.writing).map(t => { const as = res.answers.filter(a => a.q.topic === t.id); return [t.id, { correct: as.filter(a => a.correct).length, total: as.length }]; })) };
  const E = expectedLevel(c); d.expected = E; d.placement ||= {};
  for (const t of SYLLABUS[subject]) {
    if (t.writing) continue; d.baseline[t.id] = mastery(c, t.id);
    const as = res.answers.filter(a => a.q.topic === t.id); if (!as.length) continue;
    const atE = as.filter(a => (a.q.level || E) >= E), below = as.filter(a => (a.q.level || E) < E), above = as.filter(a => (a.q.level || E) > E);
    let status, level;
    if (atE.some(a => a.correct) && (above.length ? above.some(a => a.correct) : atE.every(a => a.correct))) { status = 'above'; level = E; }
    else if (atE.some(a => a.correct)) { status = 'at'; level = E; }
    else if (below.some(a => a.correct)) { status = 'below'; level = Math.max(1, E - 1); }
    else { status = E > 1 ? 'well-below' : 'below'; level = Math.max(1, E - 1); }
    const tt = tm(c, t.id); tt.placement = { status, level, at: Date.now() }; tt.floor = level; if (level >= E) tt.reachedExpected = tt.reachedExpected || Date.now();
    d.placement[t.id] = status;
  }
  d.done = Object.values(d.parts).every(p => p.done); if (d.done) d.completedAt = Date.now();
  return d;
}
export function diagnosticSummary(c, d = currentDiag(c)) {
  if (!d) return null; const out = { at: d.at, done: d.done, subjects: {} };
  for (const [s, part] of Object.entries(d.parts)) {
    if (!part.done) { out.subjects[s] = { done: false }; continue; }
    const rows = Object.entries(part.topics).map(([id, r]) => ({ id, title: TOPICS[id].title, ...r }));
    const pl = Object.entries(d.placement || {}).filter(([id]) => TOPICS[id]?.subject === s).map(([, v]) => v);
    out.subjects[s] = { done: true, score: Math.round(part.correct / part.total * 100), correct: part.correct, total: part.total, speed: part.speed,
      placement: { above: pl.filter(x => x === 'above').length, at: pl.filter(x => x === 'at').length, below: pl.filter(x => x === 'below' || x === 'well-below').length },
      strengths: rows.filter(r => r.total && r.correct === r.total), partial: rows.filter(r => r.correct > 0 && r.correct < r.total), gaps: rows.filter(r => r.total && r.correct === 0) };
  }
  return out;
}
export const canRetakeDiagnostic = c => { const d = currentDiag(c); return !!d && d.done && Date.now() - (d.completedAt || d.at) > 28 * DAY; };
/** Improvement since the first check-up: per subject, baseline mastery vs now. */
export function improvement(c) {
  const d = c.model?.diags?.[0]; if (!d || !Object.keys(d.baseline).length) return null; const out = {};
  for (const s of Object.keys(SYLLABUS)) { const ids = SYLLABUS[s].filter(t => !t.writing && d.baseline[t.id] != null).map(t => t.id); if (!ids.length) continue;
    const then = avg(ids.map(id => d.baseline[id])) * 100, now = avg(ids.map(id => mastery(c, id))) * 100; out[s] = { then: Math.round(then), now: Math.round(now), change: Math.round(now - then) }; }
  return { since: d.at, subjects: out };
}

/* ---------------- study planner ---------------- */
const DAYSETS = { 3: [1, 3, 5], 4: [1, 2, 4, 6], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
const PHASES = { foundation: { label: 'Foundations', goal: 'Close knowledge gaps, starting with the building blocks.' }, build: { label: 'Build & strengthen', goal: 'Turn "improving" topics into "confident", then pass mastery checks.' }, exam: { label: 'Exam technique', goal: 'Timed mixed practice and regular mocks in the real exam format.' }, final: { label: 'Final revision', goal: 'Light reviews, confidence and rest: no new topics.' } };
export function buildPlan(c, settings = {}) {
  const pr = profile(c); const now = new Date(); now.setHours(0, 0, 0, 0);
  const s = { daysPerWeek: 5, minsPerDay: c.dailyMins || 40, target: scaleFor(c).target, ...(c.planSettings || {}), ...settings };
  const goal = goalInfo({ ...c, planSettings: s }); const exam = new Date(goal.date); exam.setHours(0, 0, 0, 0);
  const totalDays = Math.max(1, Math.round((exam - now) / DAY)); const weeks = Math.max(1, Math.ceil(totalDays / 7));
  const perDay = Math.max(2, Math.min(3, Math.round(Math.min(45, Math.max(30, s.minsPerDay)) / 15))); const days = DAYSETS[s.daysPerWeek] || DAYSETS[5];
  // phase boundaries (in weeks)
  const finalWeeks = weeks >= 4 ? 1 : 0; const examWeeks = weeks >= 3 ? Math.min(12, Math.round(weeks * 0.25)) : 0; const bEnd = weeks - finalWeeks - examWeeks; const fEnd = weeks >= 6 ? Math.round(bEnd * 0.45) : 0;
  const phaseOf = w => w >= weeks - finalWeeks ? 'final' : w < fEnd ? 'foundation' : w < bEnd ? 'build' : 'exam';
  // topic demand: exam weight × distance from mastery; foundation order respects prerequisites
  const maxW = Math.max(...Object.values(pr.weights)); const testWeak = lastWeak(c);
  const demand = examTopics(c).map(t => { const p = c.model?.topics?.[t.id]?.n ? c.model.topics[t.id].p : (c.progress?.[t.id]?.done ? 0.85 : 0.15); const st = stage(c, t.id).key;
    const below = belowExpected(c, t.id); const weak = testWeak.has(t.id); const sessions = (st === 'mastered' && !weak) ? 0 : Math.max(1, Math.ceil((0.88 - p) / 0.11)) + (below ? 2 : 0) + (weak ? 1 : 0); return { id: t.id, below, weak, subject: t.subject, p, st, sessions, w: (pr.weights[t.subject] || 25) / maxW, order: t.order }; });
  const depth = id => (PREREQS[id] || []).reduce((d, x) => Math.max(d, 1 + depth(x)), 0);
  const rank = st => st === 'gap' ? 0 : st === 'new' ? 1 : 2;
  const queue = demand.filter(d => d.sessions > 0).sort((a, b) => (b.below - a.below) || (b.weak - a.weak) || rank(a.st) - rank(b.st) || depth(a.id) - depth(b.id) || (b.w * (1 - b.p)) - (a.w * (1 - a.p)));
  const remaining = new Map(queue.map(d => [d.id, d.sessions])); const mastered = demand.filter(d => d.st === 'mastered' && !d.weak).map(d => d.id);
  const weeksOut = []; let reviewIdx = 0; let yesterday = new Set(); const writing = pr.writing;
  const allDates = Array.from({ length: weeks }, (_, w) => { const start = new Date(now.getTime() + w * 7 * DAY); return [0, 1, 2, 3, 4, 5, 6].map(d => new Date(start.getTime() + d * DAY)).filter(date => date < exam && days.includes(date.getDay()) && !studyOff(c, date)); }); // days the parent marked as no study are skipped
  // Monthly mock: one a calendar month in the foundation and build phases, on the first weekend or holiday study day (more
  // time, less tired), else the month's last study day. Skipped this month if one is already done. Weekly in the exam phase.
  const mockDays = new Set(); const byMonth = new Map();
  allDates.forEach((ds, w) => { if (phaseOf(w) === 'foundation' || phaseOf(w) === 'build') for (const d of ds) { const k = `${d.getFullYear()}-${d.getMonth()}`; if (!byMonth.has(k)) byMonth.set(k, []); byMonth.get(k).push(d); } });
  for (const [k, ds] of byMonth) {
    if (k === `${now.getFullYear()}-${now.getMonth()}` && mockThisMonth(c, now)) continue;
    // the month's first weekend day (even if it isn't a usual study day), unless it's marked "no study"; else a flexible study day; else the last one
    const [y, m] = k.split('-').map(Number); let wkend = null;
    for (let d = new Date(y, m, 1); d.getMonth() === m && !wkend; d = new Date(d.getTime() + DAY)) if ((d.getDay() === 6 || d.getDay() === 0) && d.getTime() > now.getTime() && d < exam && !studyOff(c, d)) wkend = d;
    const w = wkend ? Math.floor((wkend - now) / (7 * DAY)) : -1;
    if (wkend && (phaseOf(w) === 'foundation' || phaseOf(w) === 'build')) { if (!allDates[w].some(d => dayKey(d) === dayKey(wkend))) { allDates[w].push(wkend); allDates[w].sort((a, b) => a - b); } mockDays.add(dayKey(wkend)); continue; }
    const fl = ds.find(d => d.getTime() >= now.getTime() + DAY && dayInfo(c, d).flexible); const d = fl || ds.at(-1); if (d && d.getTime() > now.getTime()) mockDays.add(dayKey(d));
  }
  allDates.forEach((ds, w) => { if (phaseOf(w) === 'exam' && ds.length) mockDays.add(dayKey(ds.at(-1))); if (phaseOf(w) === 'final' && w === weeks - 1 && weeks > 1 && ds.length) mockDays.add(dayKey(ds[0])); });
  for (let w = 0; w < weeks; w++) {
    const start = new Date(now.getTime() + w * 7 * DAY); const phase = phaseOf(w); const sessions = []; const focus = new Set();
    const wkDates = allDates[w]; const mockWeek = wkDates.some(d => mockDays.has(dayKey(d)));
    // Weekly test on the week's last study day (not in the final week, and only after 2+ study days)
    const testDay = phase !== 'final' && !mockWeek && wkDates.length >= 2 ? dayKey(wkDates.at(-1)) : null; // in a mock week the mock is that week's test
    wkDates.forEach((date, i) => {
      const items = []; const key = dayKey(date);
      if (mockDays.has(key) && phase !== 'final') items.push({ kind: 'mock', mins: 45 });
      else if (phase === 'final') { const pool = mastered.concat([...remaining.keys()]); const r = pool[reviewIdx++ % Math.max(1, pool.length)]; if (r) items.push({ kind: 'review', topic: r, mins: 10 }); if (mockWeek && i === 0) items.push({ kind: 'mock', mins: 40 }); }
      else {
        if (key === testDay) items.push({ kind: 'weekly', week: w + 1, mins: WEEKLY.minutes });
        // interleave subjects: pick the next topic from a different subject than the previous item
        while (items.filter(x => x.topic).length < (key === testDay ? perDay - 1 : perDay)) {
          const prevSub = items.length && items[items.length - 1].topic ? TOPICS[items[items.length - 1].topic].subject : null;
          // vary topics day to day (spacing) and subjects within a day (interleaving); only look at the first few in priority order
          const open = [...remaining.entries()].filter(([, k]) => k > 0).slice(0, 4);
          const cand = open.find(([id]) => TOPICS[id].subject !== prevSub && !yesterday.has(id) && !items.some(x => x.topic === id)) || open.find(([id]) => !items.some(x => x.topic === id)) || open[0];
          if (!cand) { // everything scheduled: keep mastered topics sharp with reviews and stretch work
            const r = mastered[reviewIdx++ % Math.max(1, mastered.length)]; if (!r || items.some(x => x.topic === r)) break;
            items.push(items.length % 2 ? { kind: 'stretch', topic: r, mins: 15 } : { kind: 'review', topic: r, mins: 10 }); continue; }
          const [id, k] = cand; const st = stage(c, id).key; const doneN = demand.find(x => x.id === id).sessions - k;
          const kind = phase === 'exam' ? 'timed' : (st === 'new' || st === 'gap') && doneN === 0 ? 'learn' : k === 1 ? 'check' : 'practice';
          items.push({ kind, topic: id, mins: kind === 'check' ? 5 : 15 }); remaining.set(id, k - 1); focus.add(id);
        }
        if (writing && i === wkDates.length - 2 && phase !== 'foundation') items.push({ kind: 'writing', mins: 30 });
        if (i === 0 && w > 0 && mastered.length) items.push({ kind: 'review', topic: mastered[reviewIdx++ % mastered.length], mins: 5 });
      }
      yesterday = new Set(items.map(x => x.topic).filter(Boolean));
      if (items.some(x => x.topic) && !items.some(x => x.kind === 'mock')) items.push({ kind: 'revision', mins: 15 }); // reinforce what was learned today
      sessions.push({ date: dayKey(date), items });
    });
    weeksOut.push({ n: w + 1, start: dayKey(start), phase, focus: [...focus], mock: mockWeek, test: !!testDay, sessions });
  }
  const left = [...remaining.values()].reduce((a, b) => a + b, 0);
  const E = expectedLevel(c); const catchUp = demand.filter(d => d.below).map(d => d.id);
  const PH = { ...PHASES, foundation: catchUp.length ? { label: 'Catch-up & foundations', goal: `Bring ${catchUp.length} topic${catchUp.length > 1 ? 's' : ''} up to ${LEVELS[E].name}, then close the remaining gaps.` } : PHASES.foundation };
  const phases = Object.entries(PH).map(([key, v]) => { const ws = weeksOut.filter(w => w.phase === key); return ws.length ? { key, ...v, from: ws[0].start, to: dayKey(new Date(ws[ws.length - 1].start).getTime() + 6 * DAY), weeks: ws.length } : null; }).filter(Boolean);
  return { goal: goal.label, created: Date.now(), settings: { ...s }, examDate: dayKey(exam), weeks: weeksOut, phases,
    expected: E, catchUp, stats: { weeks, sessionsPerWeek: days.length * perDay, topicsToMaster: queue.length, alreadyMastered: mastered.length, unscheduledSessions: left, fits: left === 0 } };
}
export function planToday(c) { const p = c.plan; if (!p) return null; const k = dayKey(); for (const w of p.weeks) for (const s of w.sessions) if (s.date === k) return { ...s, phase: w.phase }; return { date: k, items: [], rest: true }; }
export const planStale = c => !c.plan || !c.plan.goal || Date.now() - c.plan.created > 3 * DAY || (c.planSettings?.examDate || null) !== (c.plan.settings.examDate || null);
export { PHASES };
