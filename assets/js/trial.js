// The 3-day free trial: day 1 and 2 are normal teaching and practice; day 3 is revision and a readiness test.
// From the test and everything the child did in the trial, buildTrialReport() works out ability, confidence,
// how they learn best, consistency, commitment, attitude to learning, a readiness level, the effort needed
// to reach the pass standard, and a journey plan to the exam. Pure functions: runs in the browser and on the server.
import * as L from './learner.js';
import { TOPICS, SYLLABUS } from './data/syllabus.js';
import { SUBJECTS, profileFor } from './data/exams.js';
import { esc } from './util.js';

export const TRIAL_DAYS = 3;
const DAY = 864e5;
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const profile = c => profileFor(c.exams.filter(e => e !== 'universal').length ? c.exams.filter(e => e !== 'universal') : ['universal']);
const fmtDate = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const monthYear = t => new Date(t).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

/* ---------- the trial calendar ---------- */
export const DAY_PLAN = {
  1: { title: 'Day 1: Meet Pip and find your starting point', kid: 'Today: your check-up, then your first lessons with Pip.', parent: 'Your child does the check-up (no marks shown) and their first lessons. Questions are set at their year group\'s standard.' },
  2: { title: 'Day 2: Learn and practise', kid: 'Today: lessons with Pip, Pip\'s whiteboard challenges and practice.', parent: 'Normal teaching and practice, following the plan the check-up built.' },
  3: { title: 'Day 3: Revision and your readiness test', kid: 'Today: a short revision session, then your readiness test. Do your best: it shows how ready you are!', parent: 'A revision session, then a 25-minute readiness test. You then get the full readiness report: ability, confidence, how your child learns best, the effort needed and a journey plan to the exam.' }
};
/** Where a family is in its trial. `f.trialPreview` (demo only) pretends to be on that day. */
export function trialInfo(f, now = Date.now()) {
  if (!f) return { inTrial: false };
  if (f.trialPreview === 'ended') { const start = sod(now) - TRIAL_DAYS * DAY; return { inTrial: false, ended: true, preview: true, day: TRIAL_DAYS, start, end: sod(now), testDay: true }; }
  if (f.trialPreview) { const day = clamp(+f.trialPreview, 1, TRIAL_DAYS); const start = sod(now) - (day - 1) * DAY; return { inTrial: true, preview: true, day, start, end: start + TRIAL_DAYS * DAY, testDay: day >= TRIAL_DAYS, ...DAY_PLAN[day] }; }
  const p = f.plan || {}; if (p.status !== 'trial') return { inTrial: false };
  const end = p.trialEnds || sod(f.created || now) + TRIAL_DAYS * DAY; const start = sod(end - TRIAL_DAYS * DAY);
  const day = clamp(Math.floor((sod(now) - start) / DAY) + 1, 1, TRIAL_DAYS);
  return { inTrial: now < end, ended: now >= end, day, start, end, testDay: day >= TRIAL_DAYS, hoursLeft: Math.max(0, Math.round((end - now) / 36e5)), ...DAY_PLAN[day] };
}
/** The trial ends at midnight at the end of the third calendar day (so a 7pm sign-up still gets three school days). */
export const trialEndFrom = start => sod(start) + TRIAL_DAYS * DAY;

/* ---------- day 3: revision + readiness test ---------- */
/** Revision on day 3: the topics the child met during the trial (or their path's first topics). */
export function revisionItems(c, start) {
  const seen = [...new Set(c.log.filter(l => l.d >= start).map(l => l.topic))].filter(id => TOPICS[id] && !TOPICS[id].writing);
  const topics = seen.length ? seen : L.recommend(c, 8).filter(r => r.topic).map(r => r.topic);
  const pick = topics.slice(0, 5); const per = Math.max(2, Math.ceil(10 / Math.max(1, pick.length)));
  return pick.map(topic => ({ topic, n: per }));
}
/** The readiness test: about 20 questions across the exam's subjects, at the year-group standard, mixing what was taught in the trial with untaught topics. */
export function testItems(c, start, n = 20) {
  const pr = profile(c); const E = L.expectedLevel(c); const seen = new Set(c.log.filter(l => l.d >= start).map(l => l.topic));
  const W = pr.subjects.reduce((a, s) => a + (pr.weights[s] || 25), 0); const items = [];
  for (const s of pr.subjects) {
    const k = Math.max(3, Math.round(n * (pr.weights[s] || 25) / W));
    const ts = SYLLABUS[s].filter(t => !t.writing); const taught = ts.filter(t => seen.has(t.id)), fresh = ts.filter(t => !seen.has(t.id));
    const order = []; for (let i = 0; order.length < ts.length; i++) { if (taught[i]) order.push(taught[i]); if (fresh[i]) order.push(fresh[i]); if (i > ts.length) break; }
    for (let i = 0; i < k; i++) items.push({ topic: order[i % order.length].id, n: 1, level: E });
  }
  return items;
}
export const TEST_MINUTES = 25;

/* ---------- readiness levels and effort levels ---------- */
export const READINESS_LEVELS = [
  { lvl: 5, key: 'ready', name: 'Exam ready', colour: '#15803D', short: 'Already working at the pass standard.', text: 'Already working at or above the pass standard. The focus now is keeping skills sharp, building speed and exam technique, and stretching for a top score.' },
  { lvl: 4, key: 'ontrack', name: 'On track', colour: '#16A34A', short: 'On course at the effort shown in the trial.', text: 'If the effort shown during the trial continues, the prediction reaches the pass standard by the exam.' },
  { lvl: 3, key: 'reach', name: 'Within reach', colour: '#CA8A04', short: 'Gets there with regular, steady effort.', text: 'Predicted to reach the pass standard with regular, steady practice: a little more than the trial showed. Very achievable.' },
  { lvl: 2, key: 'commit', name: 'Achievable with commitment', colour: '#EA580C', short: 'Needs committed, near-daily practice.', text: 'Can reach the pass standard, but only with committed, near-daily practice starting now. Every week counts.' },
  { lvl: 1, key: 'foundations', name: 'Foundations first', colour: '#DC2626', short: 'Not yet predicted to reach the pass mark in time.', text: 'Not yet predicted to reach the pass standard by the exam date, even with intensive practice. The plan starts with the building blocks and we re-check every month. A later target, a different mix of schools or extra tutor support may also help.' }
];
export const EFFORT_LEVELS = [
  { key: 'light', name: 'Light', days: 3, mins: 30, extra: 0, text: '3 days a week, 30 minutes a day' },
  { key: 'steady', name: 'Steady', days: 5, mins: 40, extra: 0, text: '5 days a week, 40 minutes a day' },
  { key: 'committed', name: 'Committed', days: 6, mins: 45, extra: 0, text: '6 days a week, 45 minutes a day' },
  { key: 'intensive', name: 'Intensive', days: 7, mins: 45, extra: 60, text: 'every day for 45 minutes, plus a weekly timed mock' }
].map(e => ({ ...e, hours: Math.round((e.days * e.mins + e.extra) / 60 * 10) / 10 }));
const K = 0.0037; // readiness model: each hour of focused practice closes this fraction of the remaining gap (scaled by the child's learning rate)
const label = (v, cuts) => cuts.find(([min]) => v >= min)[1];

/** Build the readiness report. res = readiness test result from the session runner; trial = trialInfo(). */
export function buildTrialReport(c, res, trial, { now = Date.now() } = {}) {
  const start = trial.start; const pr = profile(c); const SC = L.scaleFor(c); const stdOf = r => Math.round(clamp(SC.min + r * SC.k, SC.min, SC.max)); const rOfStd = s => (s - SC.min) / SC.k; const EW = SC.exam; const E = L.expectedLevel(c); const daysSoFar = clamp(Math.floor((sod(now) - start) / DAY) + 1, 1, TRIAL_DAYS);
  /* 1. Academic ability (the test) */
  // No test taken before the trial ended? Use the practice answers from the trial instead (flagged in the report).
  const noTest = !res || !(res.answers || []).length;
  const ans = noTest ? Object.entries(c.model?.topics || {}).flatMap(([id, t]) => TOPICS[id] ? t.recent.filter(x => x.d >= start).map(x => ({ q: { topic: id, target: t.target || 40 }, correct: !!x.c, secs: x.s || 0, conf: x.f || null })) : []) : res.answers;
  if (noTest) res = { answers: ans, seconds: 0 };
  const bySubject = {};
  for (const a of ans) { const s = TOPICS[a.q.topic].subject; const b = bySubject[s] ||= { n: 0, k: 0 }; b.n++; b.k += a.correct ? 1 : 0; }
  const score = pct(ans.filter(a => a.correct).length, ans.length);
  const band = score >= 80 ? 'above' : score >= 60 ? 'at' : score >= 40 ? 'towards' : 'below';
  const ABILITY = { above: `Above the Year ${c.year} standard`, at: `At the Year ${c.year} standard`, towards: `Working towards the Year ${c.year} standard`, below: `Below the Year ${c.year} standard: catch-up comes first` };
  const subjects = Object.entries(bySubject).map(([s, b]) => ({ s, name: SUBJECTS[s].name, n: b.n, score: pct(b.k, b.n) })).sort((a, b) => b.score - a.score);
  const below = L.belowList ? L.belowList(c) : [];
  /* 2. Confidence */
  const rated = ans.filter(a => a.conf); const W = { sure: 1, ok: .6, unsure: .2 };
  const confIndex = rated.length ? Math.round(rated.reduce((t, a) => t + W[a.conf], 0) / rated.length * 100) : null;
  const sure = rated.filter(a => a.conf === 'sure'), unsure = rated.filter(a => a.conf === 'unsure');
  const accSure = sure.length ? pct(sure.filter(a => a.correct).length, sure.length) : null, accUnsure = unsure.length ? pct(unsure.filter(a => a.correct).length, unsure.length) : null;
  const calib = rated.length < 5 ? { key: 'unknown', text: 'Not enough confidence ratings to judge yet.' }
    : sure.length >= 3 && accSure < 65 ? { key: 'over', text: 'Over-confident: often “very sure” but wrong. Slowing down and checking will lift scores.' }
    : unsure.length >= 3 && accUnsure >= 60 ? { key: 'under', text: 'Under-confident: knows more than they think. Praise and timed practice will build belief.' }
    : { key: 'good', text: 'Well-judged: their confidence matches how they actually do.' };
  /* 3. Trial activity: consistency and commitment */
  const days = [1, 2, 3].map(d => { const s = start + (d - 1) * DAY, e = s + DAY; const l = c.log.filter(x => x.d >= s && x.d < e); return { day: d, n: l.length, mins: Math.round(l.reduce((t, x) => t + (x.s || 0), 0) / 60) }; });
  const goal = c.dailyMins || 40; const counted = days.slice(0, daysSoFar);
  const activeDays = counted.filter(d => d.n > 0).length; const totalMins = days.reduce((t, d) => t + d.mins, 0);
  const consistency = Math.round(counted.reduce((t, d) => t + Math.min(1, d.mins / (goal * .75)), 0) / counted.length * 100);
  const diag = L.diagnosticSummary(c); const diagFrac = diag ? Object.values(diag.subjects).filter(x => x.done).length / Math.max(1, pr.subjects.length) : 0;
  const recent = Object.values(c.model?.topics || {}).flatMap(t => t.recent).filter(x => x.d >= start).sort((a, b) => a.d - b.d);
  const challenges = recent.filter(x => x.mo === 'challenge').length;
  const hwSet = c.homework.filter(h => (h.setAt || 0) >= start || (h.due >= start && h.due <= now)), hwDone = hwSet.filter(h => h.status === 'done');
  const commitParts = { minutes: Math.min(1, totalMins / (goal * TRIAL_DAYS)), checkup: diagFrac, challenges: Math.min(1, challenges / 2), homework: hwSet.length ? hwDone.length / hwSet.length : .5, revision: c.trial?.revDone ? 1 : 0 };
  const commitment = Math.round(100 * (.45 * commitParts.minutes + .2 * commitParts.checkup + .15 * commitParts.challenges + .1 * commitParts.homework + .1 * commitParts.revision));
  /* 4. Attitude to learning */
  const practice = recent.filter(x => !x.x && x.mo !== 'mock' && x.mo !== 'trialtest');
  const wrongIdx = practice.map((x, i) => x.c ? -1 : i).filter(i => i >= 0);
  const persist = wrongIdx.length ? wrongIdx.filter(i => practice[i + 1] && practice[i + 1].d - practice[i].d < 20 * 6e4).length / wrongIdx.length : 1;
  const after = wrongIdx.map(i => practice[i + 1]).filter(Boolean); const bounce = after.length ? after.filter(x => x.c).length / after.length : .6;
  const hintRate = practice.length ? practice.filter(x => x.h > 0).length / practice.length : 0;
  const rush = ans.length ? ans.filter(a => a.secs < 4).length / ans.length : 0;
  const attitude = Math.round(100 * (.35 * persist + .25 * bounce + .2 * (1 - Math.min(1, hintRate * 1.5)) + .2 * (1 - rush)));
  /* 5. How they learn best (observed behaviour, not a fixed "learning style") */
  const paceRatio = ans.length ? ans.reduce((t, a) => t + a.secs / (a.q.target || 40), 0) / ans.length : 1;
  const acc = xs => xs.length ? xs.filter(x => x.c).length / xs.length : null;
  const guided = practice.filter(x => x.mo === 'guided' || x.mo === 'fix'), solo = practice.filter(x => x.mo === 'practice' || x.mo === 'homework' || x.mo === 'review');
  const traits = [
    { k: 'Pace', v: paceRatio < .7 ? 'Quick worker' : paceRatio < 1.1 ? 'Steady, exam-paced' : 'Careful and thorough', d: paceRatio < .7 ? 'Answers quickly. Check-backs will catch slips.' : paceRatio < 1.1 ? 'Works at about the speed real 11+ papers need.' : 'Takes longer than exam pace. Timed practice will build speed.' },
    { k: 'Best way in', v: guided.length >= 4 && solo.length >= 4 ? (acc(guided) - acc(solo) >= .1 ? 'Learns from demonstration' : acc(solo) - acc(guided) >= .1 ? 'Learns by doing' : 'Learns from both') : 'Still finding out', d: guided.length >= 4 && solo.length >= 4 ? (acc(guided) - acc(solo) >= .1 ? 'Does best straight after Pip\'s videos and worked examples: keep lessons before practice.' : acc(solo) - acc(guided) >= .1 ? 'Does best by trying questions: short lessons, then plenty of practice.' : 'Explanations and practice both work well.') : 'More lessons and practice will show which works best.' },
    { k: 'Independence', v: hintRate > .3 ? 'Leans on hints' : hintRate > .05 ? 'Uses hints sensibly' : 'Likes to work alone', d: hintRate > .3 ? `Used hints on ${Math.round(hintRate * 100)}% of questions. Building independence is a goal.` : hintRate > .05 ? 'Asks for help when stuck, then carries on.' : 'Rarely asks for hints. Great, as long as accuracy holds.' },
    { k: 'After a mistake', v: persist >= .8 && bounce >= .6 ? 'Bounces back' : persist >= .6 ? 'Keeps going' : 'Can give up', d: persist >= .8 && bounce >= .6 ? 'Keeps going after mistakes and usually gets the next one right.' : persist >= .6 ? 'Usually carries on after a mistake.' : 'Often stops after a wrong answer. Encouragement and short sessions help.' },
    ...(challenges ? [{ k: 'Working out', v: 'Shows working', d: `Tried ${challenges} whiteboard challenge${challenges > 1 ? 's' : ''}, writing out each step.` }] : [])
  ];
  /* 6. Readiness, prediction and effort */
  const rm = L.readinessModel(c); const target = rm.target || 111; const targetR = rOfStd(target);
  const R0 = clamp(Math.round(E === 3 ? (rm.readiness + score) / 2 : rm.readiness), 0, 100); const currentStd = stdOf(R0);
  const currentRange = L.scoreRange(currentStd, SC, 'low'); // three days of data: always a wide range
  const weeks = Math.max(1, (rm.daysLeft ?? 300) / 7);
  const rate = clamp((.8 + .4 * score / 100) * (.85 + .3 * attitude / 100), .6, 1.4);
  const project = (hoursPerWeek, w = weeks) => { const r = 100 - (100 - R0) * Math.exp(-K * rate * hoursPerWeek * w); return { r: Math.round(r), std: stdOf(r) }; };
  const obsHours = Math.round(totalMins / daysSoFar * 7 / 60 * 10) / 10;
  const scenarios = EFFORT_LEVELS.map(e => { const p = project(e.hours); return { ...e, std: p.std, meets: p.std >= target, margin: p.std - target }; });
  const observed = { hours: obsHours, perDay: Math.round(totalMins / daysSoFar), activeDays, ...project(obsHours) }; observed.meets = observed.std >= target;
  const required = currentStd >= target + 5 ? scenarios[0] : scenarios.find(s => s.meets) || null;
  const lvl = currentStd >= target + 5 ? 5 : observed.meets && obsHours >= 1 ? 4 : required && ['light', 'steady'].includes(required.key) ? 3 : required ? 2 : 1;
  const level = READINESS_LEVELS.find(x => x.lvl === lvl);
  const plan = required || scenarios[scenarios.length - 1];
  const verdict = lvl >= 4 ? `On course to be ${EW} ready by ${rm.goalShort || monthYear(rm.examDate)}.` : lvl === 3 ? `On course to be ${EW} ready by ${rm.goalShort || monthYear(rm.examDate)} with ${plan.name.toLowerCase()} effort.` : lvl === 2 ? `Can be ${EW} ready by ${rm.goalShort || monthYear(rm.examDate)}, but only with ${plan.name.toLowerCase()} effort from now.` : `Not yet on course to reach the ${SC.passName} by ${rm.goalShort || monthYear(rm.examDate)}.`;
  /* 7. Journey planner */
  const nMs = clamp(Math.ceil(weeks / 10), 2, 6); const milestones = [];
  for (let i = 1; i <= nMs; i++) { const w = weeks * i / nMs; const p = project(plan.hours, w); milestones.push({ date: now + w * 7 * DAY, std: p.std, readiness: p.r, meets: p.std >= target, label: i === nMs ? 'Exam' : `Checkpoint ${i}` }); }
  let phases = []; try { phases = (L.buildPlan(c, { daysPerWeek: plan.days, minsPerDay: plan.mins }).phases || []).map(p => ({ label: p.label, goal: p.goal, from: p.from, to: p.to, weeks: p.weeks })); } catch (e) { /* plan unavailable */ }
  const focus = [...new Set(L.gaps(c, { limit: 8 }).map(g => g.name ? `${TOPICS[g.topic].title} (${g.name})` : TOPICS[g.topic].title))].slice(0, 4);
  return {
    v: 1, at: now, noTest, examWord: EW, scale: { key: SC.key, name: SC.name, passName: SC.passName, note: SC.note }, child: { name: c.name, year: c.year }, exam: pr.name, goal: rm.goalLabel, examDate: rm.examDate, weeks: Math.round(weeks), target,
    test: { score, correct: ans.filter(a => a.correct).length, total: ans.length, minutes: Math.round((res.seconds || 0) / 60), subjects },
    ability: { band, text: ABILITY[band], belowTopics: below.length },
    confidence: { index: confIndex, calibration: calib, accSure, accUnsure, rated: rated.length },
    consistency: { score: consistency, label: label(consistency, [[80, 'Excellent'], [55, 'Good'], [30, 'Patchy'], [0, 'Low']]), activeDays, daysSoFar, days, goalMins: goal },
    commitment: { score: commitment, label: label(commitment, [[75, 'Strong'], [50, 'Good'], [30, 'Some'], [0, 'Low']]), totalMins, challenges, checkupDone: Math.round(diagFrac * 100), homework: `${hwDone.length}/${hwSet.length}`, revision: !!c.trial?.revDone },
    attitude: { score: attitude, label: label(attitude, [[75, 'Excellent'], [55, 'Positive'], [35, 'Developing'], [0, 'Needs encouragement']]), persist: Math.round(persist * 100), bounce: Math.round(bounce * 100), hints: Math.round(hintRate * 100), rushed: Math.round(rush * 100) },
    learning: { traits, strongest: subjects[0]?.name || null, watch: subjects.length > 1 ? subjects[subjects.length - 1].name : null },
    readiness: { now: R0, currentStd, lo: currentRange[0], hi: currentRange[1], rate: Math.round(rate * 100) / 100 },
    effort: { observed, required: required ? required.key : null, plan: plan.key, scenarios: scenarios.map(({ key, name, text, hours, std, meets, margin }) => ({ key, name, text, hours, std, meets, margin })) },
    level: { lvl: level.lvl, key: level.key, name: level.name, colour: level.colour, text: level.text }, verdict,
    journey: { milestones, phases, focus }
  };
}

/* ---------- the report (email-safe HTML, also shown in the parent dashboard) ---------- */
// Reports are stored in the child's record, so only trust numbers as numbers when rendering (text is escaped where it is used).
const NUMERIC = new Set(['questions', 'accuracy', 'belowCount', 'goal', 'acc', 'year', 'score', 'correct', 'total', 'minutes', 'n', 'currentStd', 'lo', 'hi', 'now', 'index', 'accSure', 'accUnsure', 'activeDays', 'daysSoFar', 'day', 'mins', 'goalMins', 'totalMins', 'checkupDone', 'challenges', 'persist', 'bounce', 'hints', 'rushed', 'perDay', 'hours', 'std', 'weeks', 'target', 'date', 'at', 'examDate', 'lvl', 'margin', 'readiness', 'rate']);
function safe(v, k) { if (Array.isArray(v)) return v.map(x => safe(x)); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([kk, x]) => [kk, safe(x, kk)])); if (NUMERIC.has(k) && v != null) { const n = Number(v); return Number.isFinite(n) ? n : 0; } return v; }
export function renderTrialReportHTML(r0, { parentName = '', appUrl = '' } = {}) {
  const r = safe(r0); r.level = READINESS_LEVELS.find(x => x.lvl === r.level?.lvl) || READINESS_LEVELS[READINESS_LEVELS.length - 1];
  const C = { ink: '#18203A', muted: '#5A6482', line: '#DDE3F0', soft: '#F4F6FB', brand: '#3B5BDB', good: '#15803D' };
  const box = (inner, bg = C.soft) => `<div style="background:${bg};border-radius:12px;padding:12px 14px;margin:6px 0">${inner}</div>`;
  const kpi = (v, l, sub = '') => `<td style="padding:5px;width:25%;vertical-align:top"><div style="background:${C.soft};border-radius:12px;padding:10px;text-align:center"><div style="font-size:20px;font-weight:800;color:${C.ink}">${v}</div><div style="font-size:12px;color:${C.muted};font-weight:700">${l}</div>${sub ? `<div style="font-size:11px;color:${C.muted}">${sub}</div>` : ''}</div></td>`;
  const meter = (score, lab) => `<div style="display:flex;align-items:center;gap:8px"><div style="flex:1;height:8px;background:${C.line};border-radius:99px;overflow:hidden"><div style="width:${score}%;height:8px;background:${C.brand}"></div></div><b style="font-size:13px;min-width:120px;text-align:right">${esc(lab)} · ${score}</b></div>`;
  const h2 = t => `<h2 style="font-size:17px;margin:22px 0 6px;color:${C.ink}">${t}</h2>`;
  const p = t => `<p style="font-size:14px;line-height:1.55;margin:6px 0;color:${C.ink}">${t}</p>`;
  const lv = r.level; const name = esc(r.child.name);
  const levels = READINESS_LEVELS.map(x => `<tr><td style="padding:4px 8px 4px 0;vertical-align:top"><span style="display:inline-block;min-width:22px;text-align:center;border-radius:99px;padding:2px 8px;font-size:12px;font-weight:800;color:#fff;background:${x.colour};opacity:${x.lvl === lv.lvl ? 1 : .35}">${x.lvl}</span></td><td style="padding:4px 0;font-size:13px;color:${C.ink};${x.lvl === lv.lvl ? 'font-weight:800' : ''}">${esc(x.name)} <span style="color:${C.muted};font-weight:400">${esc(x.short)}</span>${x.lvl === lv.lvl ? ` ← ${name}` : ''}</td></tr>`).join('');
  const effortRows = r.effort.scenarios.map(s => `<tr style="${s.key === r.effort.plan ? `background:#EEF2FF;font-weight:800` : ''}"><td style="padding:6px 8px;font-size:13px">${esc(s.name)}${s.key === r.effort.plan ? ' ★' : ''}</td><td style="padding:6px 8px;font-size:13px;color:${C.muted}">${esc(s.text)} (${s.hours} h/week)</td><td style="padding:6px 8px;font-size:13px;text-align:right">${s.std}</td><td style="padding:6px 8px;font-size:13px">${s.meets ? '✅ reaches target' : '—'}</td></tr>`).join('');
  const ob = r.effort.observed;
  return `<div style="font-family:Nunito,Segoe UI,Arial,sans-serif;max-width:680px;margin:0 auto;background:#ffffff;color:${C.ink};border:1px solid ${C.line};border-radius:16px;overflow:hidden">
  <div style="background:${C.brand};color:#ffffff;padding:20px 24px"><div style="font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.85">Studywise 3-day trial · readiness report</div><div style="font-size:24px;font-weight:800;margin-top:4px">${name} · Year ${r.child.year}</div><div style="font-size:14px;opacity:.9">${esc(r.exam)} · ${esc(r.goal || '')}${r.examDate ? ` (${fmtDate(r.examDate)})` : ''}</div></div>
  <div style="padding:20px 24px">
    ${parentName ? p(`Dear ${esc(parentName.split(' ')[0])},`) : ''}
    ${p(r.noTest ? `${name}'s 3-day trial has ended before the day-3 readiness test was taken, so this report uses the check-up and everything ${name} practised during the trial. It is less precise than a report with the test: the test can still be taken once you choose a plan.` : `${name} has finished the 3-day trial: two days of lessons and practice, then revision and a readiness test. Here is what we found, and what it will take to be ready for the ${esc(r.examWord || '11+')}.`)}
    ${box(`<div style="font-size:12px;font-weight:800;color:${C.muted};text-transform:uppercase;letter-spacing:.06em">Readiness level</div><div style="font-size:22px;font-weight:800;color:${lv.colour}">Level ${lv.lvl}: ${esc(lv.name)}</div><div style="font-size:14px;margin-top:4px">${esc(r.verdict)}</div><div style="font-size:13px;color:${C.muted};margin-top:4px">${esc(lv.text)}</div>`, '#F8FAFF')}
    <table role="presentation" style="width:100%;border-collapse:collapse"><tr>${kpi(r.test.score + '%', r.noTest ? 'Practice accuracy' : 'Readiness test', r.noTest ? `${r.test.total} trial answers` : `${r.test.correct}/${r.test.total} in ${r.test.minutes} min`)}${kpi(r.readiness.lo != null ? `${r.readiness.lo}–${r.readiness.hi}` : r.readiness.currentStd, 'Estimated score now', `pass target ${r.target}`)}${kpi(r.readiness.now + '%', 'Exam readiness', 'syllabus secure + test')}${kpi(r.confidence.index != null ? r.confidence.index + '%' : '—', 'Confidence')}</tr></table>
    ${h2('📚 Academic level and ability')}${p(`<b>${esc(r.ability.text)}.</b> The test was set at ${name}'s year-group standard, mixing topics taught in the trial with ones not yet taught.`)}
    <table role="presentation" style="width:100%;border-collapse:collapse">${r.test.subjects.map(s => `<tr><td style="padding:4px 0;font-size:14px">${esc(s.name)}</td><td style="padding:4px 0;font-size:13px;color:${C.muted};text-align:right">${s.n} questions</td><td style="padding:4px 0 4px 12px;width:45%">${meter(s.score, s.score >= 60 ? 'Secure' : s.score >= 40 ? 'Developing' : 'Gap')}</td></tr>`).join('')}</table>
    ${r.learning.strongest ? p(`Strongest: <b>${esc(r.learning.strongest)}</b>.${r.learning.watch && r.learning.watch !== r.learning.strongest ? ` Needs most work: <b>${esc(r.learning.watch)}</b>.` : ''}`) : ''}
    ${h2('💭 Confidence')}${p(esc(r.confidence.calibration.text) + (r.confidence.accSure != null ? ` When “very sure”, right ${r.confidence.accSure}% of the time.` : '') + (r.confidence.accUnsure != null ? ` When “not sure”, right ${r.confidence.accUnsure}% of the time.` : ''))}
    ${h2('🧠 How ' + name + ' learns best')}<table role="presentation" style="width:100%;border-collapse:collapse">${r.learning.traits.map(t => `<tr><td style="padding:5px 10px 5px 0;font-size:13px;color:${C.muted};font-weight:700;white-space:nowrap;vertical-align:top">${esc(t.k)}</td><td style="padding:5px 0;font-size:14px"><b>${esc(t.v)}</b>: ${esc(t.d)}</td></tr>`).join('')}</table>
    <p style="font-size:12px;color:${C.muted};margin:4px 0">Based on what ${name} actually did during the trial, not a fixed “learning style”. It updates as they learn.</p>
    ${h2('📅 Consistency, commitment and attitude')}
    ${box(`${meter(r.consistency.score, 'Consistency: ' + r.consistency.label)}<div style="font-size:12px;color:${C.muted};margin-top:4px">Learned on ${r.consistency.activeDays} of ${r.consistency.daysSoFar} days (${r.consistency.days.map(d => `day ${d.day}: ${d.mins} min`).join(', ')}). Daily goal ${r.consistency.goalMins} min.</div>`)}
    ${box(`${meter(r.commitment.score, 'Commitment: ' + r.commitment.label)}<div style="font-size:12px;color:${C.muted};margin-top:4px">${r.commitment.totalMins} minutes in total · check-up ${r.commitment.checkupDone}% done · ${r.commitment.challenges} whiteboard challenge${r.commitment.challenges === 1 ? '' : 's'} · homework ${r.commitment.homework} · day-3 revision ${r.commitment.revision ? 'done' : 'not done'}.</div>`)}
    ${box(`${meter(r.attitude.score, 'Attitude to learning: ' + r.attitude.label)}<div style="font-size:12px;color:${C.muted};margin-top:4px">Kept going after ${r.attitude.persist}% of mistakes · right ${r.attitude.bounce}% of the time straight after a mistake · hints on ${r.attitude.hints}% of questions · ${r.attitude.rushed}% of test answers rushed.</div>`)}
    ${h2('📈 Prediction and the effort needed')}
    ${p(`During the trial ${name} averaged <b>${ob.perDay} minutes a day</b> (about ${ob.hours} hour${ob.hours === 1 ? '' : 's'} a week). If that continues, the predicted score at the exam is <b>${ob.std}</b> (target ${r.target}). With each effort level:`)}
    <table role="presentation" style="width:100%;border-collapse:collapse;border:1px solid ${C.line};border-radius:10px"><tr style="background:${C.soft}"><th style="padding:6px 8px;font-size:12px;text-align:left">Effort</th><th style="padding:6px 8px;font-size:12px;text-align:left">What it means</th><th style="padding:6px 8px;font-size:12px;text-align:right">Predicted</th><th></th></tr>${effortRows}</table>
    ${p(r.effort.required ? `<b>Recommended: ${esc(r.effort.scenarios.find(s => s.key === r.effort.plan).name)} effort</b>, ${esc(r.effort.scenarios.find(s => s.key === r.effort.plan).text)}.` : `<b>Even intensive effort is not predicted to reach ${r.target} by the exam.</b> We recommend intensive effort on the building blocks, then reviewing the target after the first month.`)}
    ${h2('🎯 Readiness levels')}<table role="presentation" style="width:100%;border-collapse:collapse">${levels}</table>
    ${h2(`🗺️ Journey to ${esc(r.examWord || '11+')} readiness`)}<table role="presentation" style="width:100%;border-collapse:collapse">${r.journey.milestones.map(m => `<tr><td style="padding:5px 0;font-size:13px;color:${C.muted};width:130px">${fmtDate(m.date)}</td><td style="padding:5px 0;font-size:14px"><b>${esc(m.label)}</b>: aim for a predicted score of <b>${m.std}</b>${m.meets ? ' ✅' : ''}</td></tr>`).join('')}</table>
    ${r.journey.phases.length ? `<table role="presentation" style="width:100%;border-collapse:collapse;margin-top:6px">${r.journey.phases.map(ph => `<tr><td style="padding:5px 10px 5px 0;font-size:13px;font-weight:800;white-space:nowrap;vertical-align:top">${esc(ph.label)}</td><td style="padding:5px 0;font-size:13px;color:${C.muted}">${esc(ph.goal)} (${ph.weeks} week${ph.weeks === 1 ? '' : 's'})</td></tr>`).join('')}</table>` : ''}
    ${r.journey.focus.length ? p(`<b>First focus:</b> ${r.journey.focus.map(esc).join(', ')}.`) : ''}
    ${appUrl ? `<p style="margin:20px 0 6px"><a href="${esc(appUrl)}" style="display:inline-block;background:${C.brand};color:#fff;text-decoration:none;font-weight:800;padding:12px 18px;border-radius:12px">Continue ${name}'s journey</a></p>` : ''}
    <p style="font-size:12px;color:${C.muted};margin-top:18px;line-height:1.5">Predictions are estimates from three days of learning and become more accurate every week. ${esc(r.scale?.note || 'Scores use a standardised scale (average 100); pass marks vary by area and school.')}</p>
  </div></div>`;
}
export const trialReportSubject = r => `${r.child.name}'s ${r.examWord || '11+'} readiness report: Level ${r.level.lvl}, ${r.level.name}`;

/* ---------- end-of-day summaries (day 1 email + parent dashboard) ---------- */
export function buildDaySummary(c, day, trial) {
  const s = trial.start + (day - 1) * DAY, e = s + DAY; const pr = profile(c);
  const log = c.log.filter(l => l.d >= s && l.d < e); const n = log.length, ok = log.filter(l => l.c).length;
  const byTopic = {}; for (const l of log) { if (!TOPICS[l.topic]) continue; const t = byTopic[l.topic] ||= { id: l.topic, title: TOPICS[l.topic].title, subject: TOPICS[l.topic].subject, n: 0, k: 0 }; t.n++; t.k += l.c ? 1 : 0; }
  const topics = Object.values(byTopic).map(t => ({ ...t, acc: pct(t.k, t.n) })).sort((a, b) => b.n - a.n);
  const diag = L.diagnosticSummary(c);
  const checkup = pr.subjects.map(sub => { const d = diag?.subjects?.[sub]; return { name: SUBJECTS[sub].name, done: !!d?.done, score: d?.done ? d.score : null, strengths: d?.done ? d.strengths.map(x => x.title).slice(0, 4) : [], gaps: d?.done ? d.gaps.concat(d.partial).map(x => x.title).slice(0, 4) : [] }; });
  const strengths = [...new Set([...topics.filter(t => t.n >= 3 && t.acc >= 80).map(t => t.title), ...checkup.flatMap(x => x.strengths)])].slice(0, 5);
  const gaps = [...new Set([...L.gaps(c, { limit: 8 }).map(g => g.name ? `${TOPICS[g.topic].title} (${g.name})` : TOPICS[g.topic].title), ...checkup.flatMap(x => x.gaps)])].slice(0, 5);
  const mis = L.misconceptions(c).filter(m => m.last >= s && m.last < e && !m.fixed).slice(0, 3).map(m => ({ topic: TOPICS[m.topic]?.title || m.topic, label: m.label }));
  const below = L.belowList(c).map(id => TOPICS[id].title);
  const next = day < TRIAL_DAYS ? DAY_PLAN[day + 1] : null;
  const tip = !n ? `${c.name} hasn't started yet. Ten minutes this evening on the check-up is a great start.` : gaps.length ? `Ask ${c.name} to show you how to do "${gaps[0]}" tomorrow: explaining it to you is one of the best ways to learn it.` : `Ask ${c.name} what Pip taught today: explaining it back helps it stick.`;
  return { v: 1, day, date: s, child: { name: c.name, year: c.year }, exam: pr.name, questions: n, correct: ok, accuracy: n ? pct(ok, n) : null, minutes: Math.round(log.reduce((t, x) => t + (x.s || 0), 0) / 60), goal: c.dailyMins || 40, topics: topics.slice(0, 6).map(({ title, n: q, acc }) => ({ title, n: q, acc })), checkup, strengths, gaps, misconceptions: mis, below: below.slice(0, 6), belowCount: below.length, next: next ? { title: next.title, text: next.parent } : null, tip };
}
export function renderDaySummaryHTML(d0, { parentName = '', appUrl = '' } = {}) {
  const d = safe(d0); const C = { ink: '#18203A', muted: '#5A6482', line: '#DDE3F0', soft: '#F4F6FB', brand: '#3B5BDB', good: '#1D8F52', goodBg: '#E4F5EB', warn: '#A86A00', warnBg: '#FFF3D9' };
  const name = esc(d.child.name); const p = t => `<p style="font-size:14px;line-height:1.55;margin:6px 0;color:${C.ink}">${t}</p>`; const h2 = t => `<h2 style="font-size:17px;margin:20px 0 6px;color:${C.ink}">${t}</h2>`;
  const kpi = (v, l) => `<td style="padding:5px;width:25%"><div style="background:${C.soft};border-radius:12px;padding:10px;text-align:center"><div style="font-size:20px;font-weight:800">${v}</div><div style="font-size:12px;color:${C.muted};font-weight:700">${l}</div></div></td>`;
  const list = (xs, col, bg, icon) => xs.length ? xs.map(x => `<div style="background:${bg};border-left:4px solid ${col};border-radius:8px;padding:8px 12px;margin:4px 0;font-size:14px">${icon} ${esc(x)}</div>`).join('') : p('<span style="color:#5A6482">Nothing yet: we\'ll know more tomorrow.</span>');
  return `<div style="font-family:Nunito,Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;color:${C.ink};border:1px solid ${C.line};border-radius:16px;overflow:hidden">
  <div style="background:${C.brand};color:#ffffff;padding:20px 24px"><div style="font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.85">Studywise free trial · end of day ${d.day}</div><div style="font-size:24px;font-weight:800;margin-top:4px">How ${name} got on today</div><div style="font-size:14px;opacity:.9">${esc(d.exam)} · Year ${d.child.year} · ${fmtDate(d.date)}</div></div>
  <div style="padding:20px 24px">${parentName ? p(`Dear ${esc(parentName.split(' ')[0])},`) : ''}
    ${d.questions ? p(d.day === 1 ? `Here's ${name}'s first day with Studywise: what went well, the gaps we've found so far, and what happens next.` : `Here's day ${d.day} of ${name}'s trial: what went well, the gaps we've found so far, and what happens next.`) : p(`${name} didn't learn on day ${d.day}. No problem: there's still time in the trial, and the check-up takes about 10 minutes a subject.`)}
    <table role="presentation" style="width:100%;border-collapse:collapse"><tr>${kpi(d.questions, 'Questions')}${kpi(d.accuracy != null ? d.accuracy + '%' : '—', 'Correct')}${kpi(d.minutes + ' min', 'Learning time')}${kpi(d.goal + ' min', 'Daily goal')}</tr></table>
    ${h2('🧭 Check-up results')}<table role="presentation" style="width:100%;border-collapse:collapse">${d.checkup.map(x => `<tr><td style="padding:5px 0;font-size:14px">${esc(x.name)}</td><td style="padding:5px 0;font-size:14px;text-align:right;color:${x.done ? C.ink : C.muted}">${x.done ? `<b>${x.score}%</b>` : 'not done yet'}</td></tr>`).join('')}</table>
    ${d.belowCount ? p(`<b>${d.belowCount} topic${d.belowCount > 1 ? 's' : ''}</b> came out below the Year ${d.child.year} standard${d.below.length ? ` (${d.below.slice(0, 3).map(esc).join(', ')}${d.belowCount > 3 ? '…' : ''})` : ''}. ${name}'s plan starts these at a lower level and builds up.`) : ''}
    ${h2('⭐ What went well')}${list(d.strengths, C.good, C.goodBg, '✓')}
    ${h2('🧩 Gaps to work on')}${list(d.gaps, C.warn, C.warnBg, '→')}
    ${d.misconceptions.length ? h2('💡 Mix-ups Pip spotted') + d.misconceptions.map(m => p(`<b>${esc(m.topic)}:</b> ${esc(m.label)}`)).join('') : ''}
    ${d.topics.length ? h2('📚 Practised today') + `<table role="presentation" style="width:100%;border-collapse:collapse">${d.topics.map(t => `<tr><td style="padding:4px 0;font-size:14px">${esc(t.title)}</td><td style="padding:4px 0;font-size:13px;color:${C.muted};text-align:right">${t.n} question${t.n === 1 ? '' : 's'} · ${t.acc}%</td></tr>`).join('')}</table>` : ''}
    ${h2('🏡 One thing to try at home')}${p(esc(d.tip))}
    ${d.next ? h2('📅 Tomorrow') + p(`<b>${esc(d.next.title)}.</b> ${esc(d.next.text)}`) : ''}
    ${appUrl ? `<p style="margin:18px 0 6px"><a href="${esc(appUrl)}" style="display:inline-block;background:${C.brand};color:#fff;text-decoration:none;font-weight:800;padding:12px 18px;border-radius:12px">Open the parent dashboard</a></p>` : ''}
  </div></div>`;
}
export const daySummarySubject = d => d.questions ? `Day ${d.day} done: ${d.child.name} answered ${d.questions} questions` : `${d.child.name}'s Studywise trial is ready to start`;
