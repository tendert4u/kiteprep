// Weekly progress tests and monthly mocks: the schedule in the study plan, the questions chosen, scoring, and how
// the results change next week's plan.
import assert from 'node:assert/strict';
import { buildPlan } from '../assets/js/learner.js';
import * as PT from '../assets/js/progress-tests.js';
import { parseDay, ymd } from '../assets/js/schedule.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const DAY = 864e5; const now = Date.now();
const child = (extra = {}) => ({ id: 'c_test1', name: 'Ava', year: 5, exams: ['kent'], model: { topics: {} }, progress: {}, mocks: [], log: [], tests: [], schedule: { setting: 'school', setupDone: true }, ...extra });
const sessions = p => p.weeks.flatMap(w => w.sessions.map(s => ({ ...s, phase: w.phase, w: w.n })));
const has = (s, k) => s.items.some(i => i.kind === k);

// the schedule
{ const p = buildPlan(child(), { daysPerWeek: 5 }); const all = sessions(p);
  ok(p.weeks.every(w => w.test || w.mock), 'every week has a test: the weekly test, or a mock exam in its place');
  ok(p.weeks.every(w => !(w.test && w.mock)), 'never a weekly test and a mock in the same week');
  const monthly = all.filter(s => has(s, 'mock') && (s.phase === 'foundation' || s.phase === 'build')); const months = monthly.map(s => s.date.slice(0, 7));
  ok(monthly.length >= 3 && new Set(months).size === months.length, `one mock exam a month before the exam phase (${months.join(', ')})`);
  ok(monthly.every(s => [0, 6].includes(parseDay(s.date).getDay())), 'monthly mocks are on a weekend day, when there is more time');
  ok(monthly.every(s => s.items.length === 1 && s.items[0].mins === 45), 'a mock day is just the mock (about 45 minutes)');
  const tests = all.filter(s => has(s, 'weekly')); ok(tests.length >= 10, `${tests.length} weekly tests in the plan`);
  ok(tests.every(s => { const wk = all.filter(x => x.w === s.w); return wk.at(-1).date === s.date; }), 'the weekly test is on the last study day of its week');
  ok(tests.every(s => s.items[0].kind === 'weekly' && s.items[0].mins === PT.WEEKLY.minutes && s.items.filter(i => i.topic && i.kind !== 'revision').length <= 2), 'a test day starts with the 20-minute test, then fewer lessons');
}
// no-study days are respected, and a mock already done this month isn't repeated
{ const first = new Date(); const sats = []; for (let i = 0; i < 400; i++) { const d = new Date(first.getTime() + i * DAY); if (d.getDay() === 6) sats.push(d); }
  const off = Object.fromEntries(sats.map(d => [ymd(d), { off: true }]));
  const p = buildPlan(child({ schedule: { setting: 'school', setupDone: true, overrides: off } }), { daysPerWeek: 5 });
  ok(!sessions(p).some(s => has(s, 'mock') && parseDay(s.date).getDay() === 6), 'Saturdays marked “no study” never get a mock');
  const done = buildPlan(child({ mocks: [{ date: now, pct: 60 }] }), { daysPerWeek: 5 }); const m = ymd(now).slice(0, 7);
  ok(!sessions(done).some(s => has(s, 'mock') && s.date.startsWith(m) && s.phase !== 'exam' && s.phase !== 'final'), 'no second mock in a month when one is already done');
}
// choosing the questions
{ const c = child({ log: [0, 1, 2, 3, 4, 5].map(i => ({ d: now - i * DAY, topic: ['m-fractions', 'e-grammar', 'm-area', 'v-analogies', 'n-series'][i % 5], c: 1, s: 30 })) });
  const items = PT.weeklyTopics(c, { gaps: ['m-ratio', 'e-spelling'], strong: ['m-place-value'] }, now);
  ok(items.reduce((t, x) => t + x.n, 0) === PT.WEEKLY.questions, '20 questions in a weekly test');
  ok(items.filter(x => x.why === 'week').length === 4 && items.some(x => x.why === 'gap') && items.some(x => x.why === 'strong'), 'it mixes this week’s topics, gaps and strong topics');
  ok(items.find(x => x.why === 'strong').n < items.find(x => x.why === 'gap').n, 'gaps get more questions than strong topics');
  ok(PT.weeklyTopics(child(), {}).length === 0, 'no test before any learning');
}
// scoring, and what it changes
{ const c = child(); const ans = (topic, ok) => ({ q: { topic }, correct: ok });
  const res = { total: 8, correct: 5, seconds: 900, answers: [ans('m-fractions', 0), ans('m-fractions', 0), ans('m-fractions', 1), ans('e-grammar', 1), ans('e-grammar', 1), ans('m-area', 1), ans('m-area', 1), ans('m-area', 0)] };
  const rec = PT.recordTest(c, res, 'weekly', now); const sum = PT.testSummary(rec);
  ok(rec.pct === 63 && c.tests.length === 1 && rec.topics['m-fractions'][0] === 3, 'a test is scored overall and by topic, and saved');
  ok(sum.weak.map(x => x.id).join() === 'm-fractions' && sum.strong.map(x => x.id).join() === 'e-grammar', 'under 60% is a weak topic; 85% and over is strong');
  ok(PT.lastWeak(c, now).has('m-fractions') && !PT.lastWeak(c, now + 15 * DAY).size, 'the weak topics count for the next two weeks');
  // fractions marked as mastered in the model, but the test says otherwise: it goes back into the plan, near the front
  const strong = child({ model: { topics: { 'm-fractions': { p: 0.95, n: 30 } } }, progress: { 'm-fractions': { done: true } } });
  const before = sessions(buildPlan(strong, { daysPerWeek: 5 })).flatMap(s => s.items).filter(i => i.topic === 'm-fractions' && ['learn', 'practice', 'check'].includes(i.kind)).length;
  PT.recordTest(strong, res, 'weekly', now);
  const after = sessions(buildPlan(strong, { daysPerWeek: 5 })); const firstWeek = after.filter(s => s.w <= 2).flatMap(s => s.items);
  ok(before === 0 && firstWeek.some(i => i.topic === 'm-fractions' && ['learn', 'practice', 'check'].includes(i.kind)), 'a topic the weekly test found weak gets practice again in the next week’s plan');
  for (let i = 0; i < 70; i++) PT.recordTest(c, res, 'weekly', now); ok(c.tests.length === 60, 'the last 60 tests are kept');
}
console.log(`\n${passed} progress test checks passed`);
