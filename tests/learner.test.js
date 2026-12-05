// Learner model tests: mastery tracking, stages, misconceptions, recommendations, diagnostic and planner.
import assert from 'node:assert/strict';
import * as L from '../assets/js/learner.js';
import { question, TOPICS, SYLLABUS } from '../assets/js/data/syllabus.js';
const SYLLABUS_MATHS_N = SYLLABUS.maths.filter(t => !t.writing).length;

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const kid = (exams = ['kent'], year = 4) => ({ id: 'c_t', name: 'T', year, exams, progress: {}, log: [], mocks: [], dailyMins: 30 });
const answer = (c, topic, correct, opts = {}) => { const q = question(topic, opts.level || 2, opts.sub); return L.observe(c, q, { correct, seconds: opts.seconds ?? 25, level: q.level, hints: opts.hints || 0, given: opts.given ?? null, mode: opts.mode || 'practice' }); };

// mastery rises with correct answers and falls gently with a slip
let c = kid(); ok(L.stage(c, 'm-fractions').key === 'new', 'unseen topic is "new"');
for (let i = 0; i < 3; i++) answer(c, 'm-fractions', false); ok(L.stage(c, 'm-fractions').key === 'gap', 'repeated errors → gap');
for (let i = 0; i < 6; i++) answer(c, 'm-fractions', true); const p1 = L.mastery(c, 'm-fractions'); ok(p1 > 0.8, `correct answers raise mastery (${p1.toFixed(2)})`);
answer(c, 'm-fractions', false); ok(L.mastery(c, 'm-fractions') > 0.45, 'one slip does not wipe out progress');
for (let i = 0; i < 4; i++) answer(c, 'm-fractions', true);
ok(L.stage(c, 'm-fractions').key === 'confident' && L.readyForCheck(c, 'm-fractions'), 'confident and ready for mastery check');
ok(!L.completeCheck(c, 'm-fractions', 3, 5) && L.stage(c, 'm-fractions').key !== 'mastered', 'failing the check does not master');
ok(L.completeCheck(c, 'm-fractions', 5, 5) && L.stage(c, 'm-fractions').key === 'mastered', 'passing the check → mastered');
ok(!L.completeCheck(kid(), 'm-ratio', 5, 5, 1), 'a check with hints cannot pass');
c.model.topics['m-fractions'].review.due = Date.now() - 1; ok(L.reviewDue(c).includes('m-fractions'), 'spaced review becomes due');
const rv = L.completeReview(c, 'm-fractions', 5, 5); ok(rv.ok && rv.nextInDays > 3, `successful review lengthens the gap (${rv.nextInDays} days)`);

// hints and level change the evidence
const a = kid(), b = kid(); for (let i = 0; i < 4; i++) { answer(a, 'm-ratio', true); answer(b, 'm-ratio', true, { hints: 2 }); }
ok(L.mastery(a, 'm-ratio') > L.mastery(b, 'm-ratio'), 'correct with hints counts as weaker evidence');

// subtopics + misconceptions
c = kid(); for (let i = 0; i < 4; i++) answer(c, 'm-place-value', false, { sub: 'decimal' }); for (let i = 0; i < 4; i++) answer(c, 'm-place-value', true, { sub: 'value' });
const sk = L.skills(c, 'm-place-value'); ok(sk.find(s => s.sub === 'decimal').p < 0.3 && sk.find(s => s.sub === 'value').p > 0.6, 'subtopic mastery tracked separately');
ok(L.gaps(c).some(g => g.topic === 'm-place-value' && g.sub === 'decimal'), 'subtopic gap identified');
let q; do { q = question('m-place-value', 2, 'value'); } while (!q.mis);
const wrong = Object.keys(q.mis)[0]; L.observe(c, q, { correct: false, given: wrong }); L.observe(c, q, { correct: false, given: wrong });
ok(L.misconceptions(c)[0]?.label === q.mis[wrong], `misconception detected: “${q.mis[wrong]}”`);
ok(L.recommend(c)[1]?.kind === 'fix' || L.recommend(c).some(r => r.kind === 'fix'), 'recommender schedules a fix for a repeated misconception');
L.markFixed(c, 'm-place-value'); ok(!L.recommend(c).some(r => r.kind === 'fix' && r.topic === 'm-place-value'), 'fix clears after the fix lesson');

// root cause: weak prerequisite is taught first
c = kid(); L.startDiagnostic(c); Object.keys(L.currentDiag(c).parts).forEach(s => { L.currentDiag(c).parts[s].done = true; }); L.currentDiag(c).done = true;
for (let i = 0; i < 3; i++) { answer(c, 'm-fdp', false); answer(c, 'm-fractions', false); }
const recs = L.recommend(c, 8); ok(recs.some(r => r.kind === 'learn' && r.topic === 'm-fractions' && /foundation/.test(r.reason)), 'weak prerequisite (fractions) recommended before percentages');

// diagnostic
c = kid(); ok(L.recommend(c)[0].kind === 'diagnostic', 'first recommendation is the diagnostic');
L.startDiagnostic(c); const items = L.diagnosticItems(c, 'maths'); ok(items.length === 2 * SYLLABUS_MATHS_N, '2 diagnostic questions per maths topic');
const res = { answers: [], correct: 0, total: 0 };
for (const it of items) { const qq = question(it.topic, 2); const corr = TOPICS[it.topic].order % 2 === 0; L.observe(c, qq, { correct: corr, mode: 'diagnostic' }); res.answers.push({ q: qq, correct: corr, secs: 30 }); res.total++; res.correct += corr; }
L.finishDiagnosticPart(c, 'maths', res); const sum = L.diagnosticSummary(c);
ok(sum.subjects.maths.strengths.length + sum.subjects.maths.gaps.length === SYLLABUS_MATHS_N && sum.subjects.maths.strengths.length >= 6 && sum.subjects.maths.gaps.length >= 6, 'diagnostic summary splits strengths and gaps');
ok(!sum.done && L.recommend(c)[0].title === 'Finish your check-up', 'unfinished parts are recommended');

// readiness, history and planner
c.planSettings = { examDate: new Date(Date.now() + 70 * 864e5).toISOString().slice(0, 10), daysPerWeek: 5, minsPerDay: 30, target: 115 };
L.snapshot(c); const r = L.readinessModel(c); ok(r.readiness > 0 && r.predictedStd >= 69 && r.daysLeft === 70, `readiness ${r.readiness}%, predicted score ${r.predictedStd}`);
c.model.history = [{ d: L.dayKey(Date.now() - 20 * 864e5), r: 10 }, { d: L.dayKey(Date.now() - 10 * 864e5), r: 20 }, { d: L.dayKey(), r: 30 }];
const r2 = L.readinessModel(c); ok(r2.slopePerWeek > 6 && r2.projected > 30, `trajectory projected (+${r2.slopePerWeek}/week → ${r2.projected}% by exam)`);
const plan = L.buildPlan(c); ok(plan.weeks.length === 10 && plan.phases[0].key === 'foundation' && plan.phases.at(-1).key === 'final', 'plan has 10 weeks: foundations → final revision');
const sessions = plan.weeks.flatMap(w => w.sessions); ok(sessions.every(s => [1, 2, 3, 4, 5].includes(new Date(s.date).getDay()) || (s.items.length === 1 && s.items[0].kind === 'mock')), 'lessons only on chosen weekdays (the monthly mock can be on a weekend)');
ok(sessions.some(s => s.items.some(i => i.kind === 'mock')), 'mocks scheduled');
ok(plan.weeks[0].sessions.flatMap(s => s.items).some(i => i.topic && L.stage(c, i.topic).key === 'gap'), 'first week targets gaps');
const fi = plan.weeks.flatMap(w => w.sessions.flatMap(s => s.items)).filter(i => i.topic).map(i => i.topic);
ok(fi.indexOf('m-fractions') < fi.indexOf('m-fdp') || fi.indexOf('m-fdp') === -1, 'prerequisites scheduled first');
ok(L.planToday({ ...c, plan }) != null, 'today\'s plan resolves');
ok(L.pace(c).label && L.confidence(c, 'm-fractions').label, 'pace and confidence reported');
// year-group standards and catch-up
const y6 = kid(['kent'], 6), y4 = kid(['kent'], 4);
ok(L.expectedLevel(kid(['kent'], 2)) === 1 && L.expectedLevel(kid(['kent'], 3)) === 1 && L.expectedLevel(y4) === 2 && L.expectedLevel(kid(['kent'], 5)) === 3 && L.expectedLevel(y6) === 3, 'level climbs Y2–3 foundation → Y4 → 11+ standard in Year 5');
ok(L.diagnosticItems(y6, 'maths')[0].level === 3, 'Year 6 check-up starts at the Year 6 / 11+ standard');
L.startDiagnostic(y6); const dres = { answers: [], correct: 0, total: 0 };
for (const t of ['m-fractions', 'm-ratio']) { const q1 = question(t, 3); const q2 = question(t, 2); const good = t === 'm-ratio';
  L.observe(y6, q1, { correct: good, level: 3, mode: 'diagnostic' }); L.observe(y6, q2, { correct: true, level: 2, mode: 'diagnostic' });
  dres.answers.push({ q: q1, correct: good, secs: 30 }, { q: q2, correct: true, secs: 30 }); dres.total += 2; dres.correct += good ? 2 : 1; }
L.finishDiagnosticPart(y6, 'maths', dres);
ok(L.placement(y6, 'm-fractions').status === 'below' && L.minLevel(y6, 'm-fractions') === 2, 'wrong at Year 6 level but right at Year 5 → placed below, practises at Year 5');
ok(L.placement(y6, 'm-ratio').status !== 'below' && L.minLevel(y6, 'm-ratio') === 3, 'secure at Year 6 level → stays at Year 6 level and above');
ok(L.minLevel(kid(['kent'], 6), 'm-area') === 3, 'without a check-up, practice never drops below the year standard');
for (let i = 0; i < 8; i++) L.observe(y6, question('m-fractions', 2), { correct: true, level: 2 });
ok(L.mastery(y6, 'm-fractions') <= 0.69 && L.stage(y6, 'm-fractions').key !== 'confident', 'below-standard work alone cannot make a topic "confident"');
ok(L.recommend(y6, 10).some(r => r.topic === 'm-fractions' && /Catching up|Below/.test(r.reason)), 'path explains the catch-up to the year standard');
const yplan = L.buildPlan(y6); ok(yplan.catchUp.includes('m-fractions') && yplan.phases[0].label.startsWith('Catch-up'), 'plan starts with catch-up to the year standard');
let lu = null; for (let i = 0; i < 6 && !lu; i++) lu = L.observe(y6, question('m-fractions', 3), { correct: true, level: 3 }).levelUp;
ok(lu === 3 && !L.belowExpected(y6, 'm-fractions'), 'reliable at the Year 6 standard → floor rises to it');
// goal: 11+ ready by the end of Year 5
const y3 = kid(['kent'], 3); const g = L.goalInfo(y3); const gd = new Date(g.date);
ok(g.label === 'end of Year 5' && gd.getMonth() === 6 && gd.getDate() === 31 && gd > new Date(Date.now() + 365 * 864e5), `Year 3 goal is 31 July of Year 5 (${gd.toDateString()})`);
const p3 = L.buildPlan(y3, { minsPerDay: 40 }); const day = p3.weeks[0].sessions.find(x => x.items.some(i => i.topic));
ok(p3.goal === 'end of Year 5' && p3.phases.find(x => x.key === 'exam').weeks <= 12, 'long plan: exam technique only in the last 12 weeks');
ok(day.items.filter(i => i.topic && i.kind !== 'review').length >= 2 && day.items.at(-1).kind === 'revision', '30–45 min of lessons, then 15 min of revision each day');
// KS2 SATs: its own scale (80–120, 100 = expected standard), a May exam date and a 50/50 maths-English profile
const sats = kid(['sats'], 6); const S = L.scaleFor(sats);
ok(S.key === 'sats' && S.target === 100 && L.toScore(sats, 50) === 100 && L.toScore(sats, 0) === 80 && L.toScore(sats, 100) === 120, 'SATs scaled scores: 80 to 120, 50% readiness = 100');
ok(L.scaleFor(kid(['kent'], 5)).key === 'elevenplus' && L.scaleFor(kid(['kent', 'sats'], 5)).key === 'elevenplus', '11+ scale while an 11+ is still a target');
const sd = L.satsDate(sats); ok(sd.getMonth() === 4 && sd.getDay() === 1 && sd.getDate() >= 8 && sd.getDate() <= 14, `SATs week: second Monday of May (${sd.toDateString()})`);
const g6 = L.goalInfo(sats); ok(/KS2 SATs/.test(g6.label) && g6.date === sd.getTime(), 'Year 6 SATs goal is SATs week');
ok(L.satsDate(kid(['sats'], 5)).getFullYear() === sd.getFullYear() + 1, 'a Year 5 child sits SATs a year later');
ok(L.readinessModel(sats).target === 100 && L.readinessModel(sats).scale.key === 'sats', 'SATs readiness targets the expected standard');
ok(L.diagnosticItems(sats, 'maths').some(i => i.topic === 'm-arithmetic') && L.diagnosticItems(sats, 'english').some(i => i.topic === 'e-gps'), 'SATs check-up includes arithmetic and grammar terms');
console.log(`\n${passed} learner-model checks passed`);
