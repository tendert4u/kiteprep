// 3-day trial: calendar, day-3 test, and the readiness report (levels, effort, prediction, journey).
import assert from 'node:assert/strict';
import * as L from '../assets/js/learner.js';
import * as T from '../assets/js/trial.js';
import { question, TOPICS } from '../assets/js/data/syllabus.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const DAY = 864e5; const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const now = sod(Date.now()) + 15 * 36e5; // 3pm today = day 3
const start = sod(now) - 2 * DAY;
const fam = { created: start + 19 * 36e5, plan: { status: 'trial', trialEnds: T.trialEndFrom(start) } };
const kid = (year, exams = ['kent']) => ({ id: 'c', name: 'Ava', year, exams, progress: {}, log: [], mocks: [], homework: [], dailyMins: 40 });

// --- calendar
ok(T.trialEndFrom(start + 19 * 36e5) === start + 3 * DAY, 'a 7pm sign-up still gets three school days (ends at midnight after day 3)');
let t = T.trialInfo(fam, now); ok(t.inTrial && t.day === 3 && t.testDay, 'day 3 is test day');
ok(T.trialInfo(fam, start + 10 * 36e5).day === 1 && !T.trialInfo(fam, start + DAY + 1).testDay, 'days 1 and 2 are teaching days');
ok(T.trialInfo(fam, start + 3 * DAY + 1).ended, 'trial ends after day 3');
ok(!T.trialInfo({ plan: { status: 'active' } }).inTrial, 'paying families are not in a trial');
ok(T.trialInfo({ plan: { status: 'active' }, trialPreview: 2 }).day === 2, 'demo preview can show any day');

// --- simulate a trial: `minsPerDay` of practice on each of `days`, answering with `acc` accuracy
function simulate(c, { days = [1, 2, 3], perDay = 30, acc = .7, hints = 0 }) {
  c.model = undefined; L.ensureModel(c);
  const topics = ['m-fractions', 'm-area', 'm-ratio', 'e-grammar', 'v-letter-codes', 'n-sequences'].filter(id => TOPICS[id]);
  let k = 0;
  for (const d of days) for (let i = 0; i < perDay * 2; i++) { // ~30s per question
    const topic = topics[k++ % topics.length]; const q = question(topic, L.expectedLevel(c)); const correct = ((i * 7 + d) % 10) / 10 < acc;
    const at = start + (d - 1) * DAY + 16 * 36e5 + i * 3e4; const realNow = Date.now; Date.now = () => at;
    L.observe(c, q, { correct, seconds: 30, level: q.level, hints: (i % 10) / 10 < hints ? 1 : 0, mode: i % 3 ? 'practice' : 'guided' });
    c.log.push({ d: at, topic, c: correct ? 1 : 0, s: 30 }); Date.now = realNow;
  }
}
function test(c, acc, conf = 'ok') {
  const items = T.testItems(c, start); const answers = [];
  items.forEach((it, i) => { const q = question(it.topic, it.level); answers.push({ q, correct: (i % 10) / 10 < acc, secs: 35, conf, given: null }); });
  return { answers, seconds: 22 * 60, total: answers.length, correct: answers.filter(a => a.correct).length };
}

const items = T.testItems(kid(5), start); const subjects = new Set(items.map(i => TOPICS[i.topic].subject));
ok(items.length >= 18 && items.length <= 24 && subjects.size === 4 && items.every(i => i.level === 3), `readiness test: ${items.length} questions, all 4 Kent subjects, at the Year 5 standard`);

// --- strong, committed Year 5
let c = kid(5); simulate(c, { perDay: 45, acc: .9 }); c.trial = { revDone: true };
let r = T.buildTrialReport(c, test(c, .9, 'sure'), t, { now });
ok(r.ability.band === 'above' && r.test.score >= 80, `strong pupil: ${r.ability.text} (${r.test.score}%)`);
ok(r.consistency.score >= 80 && r.commitment.score > 50, `consistency ${r.consistency.label} (${r.consistency.score}), commitment ${r.commitment.label} (${r.commitment.score})`);
ok(r.level.lvl >= 4, `strong pupil level: ${r.level.lvl} ${r.level.name}`);
ok(r.confidence.calibration.key === 'good', 'sure and right → well-judged confidence');

// --- low engagement Year 5
let w = kid(5); simulate(w, { days: [1], perDay: 8, acc: .35, hints: .5 });
r = T.buildTrialReport(w, test(w, .3, 'sure'), t, { now });
ok(r.ability.band === 'below' && r.consistency.score < 40 && r.consistency.activeDays === 1, `low engagement: ${r.ability.text}, consistency ${r.consistency.score}`);
ok(r.level.lvl <= 2, `low engagement level: ${r.level.lvl} ${r.level.name}`);
ok(r.confidence.calibration.key === 'over', 'very sure but often wrong → over-confident');
ok(r.learning.traits.find(x => x.k === 'Independence').v === 'Leans on hints', 'heavy hint use is noticed');
ok(!r.effort.observed.meets, 'the effort shown is not enough');

// --- Year 3, lots of time
let y = kid(3, ['universal']); simulate(y, { perDay: 30, acc: .7 });
r = T.buildTrialReport(y, test(y, .65), t, { now });
ok(r.weeks > 52 && r.level.lvl >= 3, `Year 3 with ${r.weeks} weeks to go: level ${r.level.lvl} ${r.level.name}`);

// --- effort model is monotonic and the journey ends at the exam
const sc = r.effort.scenarios; ok(sc.every((s, i) => !i || s.std >= sc[i - 1].std), 'more effort never predicts a lower score');
ok(r.journey.milestones.length >= 2 && r.journey.milestones.at(-1).label === 'Exam' && r.journey.milestones.every((m, i, a) => !i || m.std >= a[i - 1].std), 'journey milestones rise to the exam');
ok(T.READINESS_LEVELS.length === 5 && T.EFFORT_LEVELS.length === 4, 'five readiness levels, four effort levels');

// --- the report renders and is safe
const html = T.renderTrialReportHTML(r, { parentName: 'Sam Parent' });
for (const s of ['Readiness level', 'Academic level and ability', 'Confidence', 'learns best', 'Consistency', 'Commitment', 'Attitude to learning', 'Prediction and the effort needed', 'Readiness levels', 'Journey to 11+ readiness', 'Dear Sam']) ok(html.includes(s), `report section: ${s}`);
const evil = JSON.parse(JSON.stringify(r)); evil.child.name = '<img src=x onerror=alert(1)>'; evil.test.score = '<script>alert(1)</script>'; evil.level.colour = 'red"><script>';
const eh = T.renderTrialReportHTML(evil); ok(!eh.includes('<script') && !eh.includes('<img src=x'), 'stored report data cannot inject HTML into the email');
ok(T.trialReportSubject(r).includes('Ava') && T.trialReportSubject(r).includes('Level'), 'email subject');

// --- end-of-day summary (day-1 email)
const ds = T.buildDaySummary(c, 1, { start }); ok(ds.questions > 0 && ds.accuracy != null && ds.checkup.length === 4 && Array.isArray(ds.gaps) && ds.next.title.startsWith('Day 2'), `day-1 summary: ${ds.questions} questions, ${ds.accuracy}% correct, gaps and tomorrow's plan`);
const dh = T.renderDaySummaryHTML(ds, { parentName: 'Sam Parent' }); ok(['Check-up results', 'What went well', 'Gaps to work on', 'One thing to try at home', 'Tomorrow'].every(x => dh.includes(x)), 'day-1 email has results, strengths, gaps, a home tip and tomorrow');
ok(T.buildDaySummary(kid(5), 1, { start }).questions === 0 && T.renderDaySummaryHTML(T.buildDaySummary(kid(5), 1, { start })).includes("didn't learn on day 1"), 'day summary for a child who has not started');
// --- report without the test (trial ended first)
const nt = T.buildTrialReport(c, null, t, { now }); ok(nt.noTest && nt.test.total > 0 && nt.level.lvl >= 1 && T.renderTrialReportHTML(nt).includes('ended before the day-3 readiness test'), 'report without the test uses the trial practice and says so');
console.log(`\n${passed} trial checks passed`);
