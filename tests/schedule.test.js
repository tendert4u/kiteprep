// School setting, study times, term dates, the calendar and the 2½-hour rest reminder (schedule.js), plus how long
// text is split for speaking (voices.js) so the end is never cut off.
import assert from 'node:assert/strict';
import * as S from '../assets/js/schedule.js';
import { chunksOf } from '../assets/js/voices.js';
import { buildPlan } from '../assets/js/learner.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const kid = (schedule, extra = {}) => ({ id: 'c_test1', name: 'Ava', year: 5, exams: ['kent'], schedule, ...extra });
const D = (y, m, d) => new Date(y, m - 1, d, 12);

// defaults and settings
{ const c = kid(undefined); const s = S.scheduleOf(c);
  ok(s.setting === 'school' && !s.chosen && s.times.term === '16:30', 'no choice yet: main school assumed, lessons after school (4:30pm)');
  ok(S.scheduleOf(kid({ setting: 'home' })).times.term === '09:30', 'home school: lessons can start in the morning (9:30am)');
  ok(S.fmtTime('16:30') === '4:30pm' && S.fmtTime('09:05') === '9:05am' && S.fmtTime('12:00') === '12:00pm', 'times are shown the UK way (4:30pm)');
}
// main school can't start before school ends on a term day; weekends and holidays are flexible
{ const c = kid({ setting: 'school' });
  ok(/at school until/.test(S.timeProblem(c, 'term', '10:30')), 'main school: a 10:30am start on a school day is refused');
  ok(S.timeProblem(c, 'weekend', '10:30') === '' && S.timeProblem(c, 'holiday', '10:30') === '', 'main school: 10:30am is fine at weekends and in the holidays');
  ok(S.timeProblem(kid({ setting: 'home' }), 'term', '10:30') === '', 'home school: 10:30am is fine on a learning day');
  ok(/late/.test(S.timeProblem(c, 'term', '20:30')) && /early/.test(S.timeProblem(c, 'weekend', '06:00')), 'very late and very early starts are refused');
}
// term dates decide school days and holidays
{ const sch = { setting: 'school', terms: [{ id: 't1', name: 'Autumn term', start: '2026-09-03', end: '2026-10-23' }, { id: 't2', name: 'Autumn term 2', start: '2026-11-02', end: '2026-12-18' }], closures: [{ id: 'x1', date: '2026-11-20', title: 'INSET day' }] };
  const c = kid(sch);
  ok(S.dayInfo(c, D(2026, 10, 14)).type === 'term' && S.dayInfo(c, D(2026, 10, 14)).start === '16:30' && !S.dayInfo(c, D(2026, 10, 14)).flexible, 'a weekday in term: school day, lessons after school');
  ok(S.dayInfo(c, D(2026, 10, 28)).type === 'holiday' && S.dayInfo(c, D(2026, 10, 28)).start === '10:00' && S.dayInfo(c, D(2026, 10, 28)).flexible, 'half-term (between terms): holiday, flexible morning start');
  ok(S.dayInfo(c, D(2026, 10, 17)).type === 'weekend', 'Saturday: weekend');
  ok(S.dayInfo(c, D(2026, 11, 20)).type === 'holiday' && S.dayInfo(c, D(2026, 11, 20)).label === 'INSET day', 'an INSET day inside a term counts as a day off');
  ok(S.dayInfo(c, D(2026, 12, 23)).type === 'holiday' && S.dayInfo(kid({ setting: 'school' }), D(2026, 12, 23)).assumed, 'after the last term: holiday; with no terms entered, weekdays are assumed school days');
  ok(S.dayInfo(c, D(2026, 10, 14)).extraAllowed === false && S.dayInfo(c, D(2026, 10, 17)).extraAllowed === true, 'extra lessons: weekends and holidays by default, not school days');
  ok(S.dayInfo(kid({ ...sch, extra: 'always' }), D(2026, 10, 14)).extraAllowed, 'extra lessons on any day when the parent allows it');
}
// adjusting the times to the child's availability
{ let c = kid({ setting: 'school', week: { 3: '18:00', 5: 'off' } });
  ok(S.dayInfo(c, D(2027, 1, 13)).start === '18:00', 'a weekday can have its own start time (Wednesday football: 6pm)');
  ok(S.dayInfo(c, D(2027, 1, 15)).off && S.studyOff(c, D(2027, 1, 15)), 'a weekday can be a no-study day');
  c.schedule = S.setOverride(c, '2027-01-12', { start: '17:15' }); ok(S.dayInfo(c, D(2027, 1, 12)).start === '17:15' && S.dayInfo(c, D(2027, 1, 12)).custom, 'a single day can be changed');
  assert.throws(() => S.setOverride(c, '2027-01-12', { start: '11:00' }), /at school/); passed++; console.log('  ✓ a single school day can’t be moved into school hours');
  c.schedule = S.setOverride(c, '2027-01-12', { off: true }); ok(S.dayInfo(c, D(2027, 1, 12)).off, 'a single day can be made a day off');
  c.schedule = S.setOverride(c, '2027-01-12', null); ok(!S.dayInfo(c, D(2027, 1, 12)).custom, 'and set back to the usual time');
  // the study plan skips no-study days
  const p = buildPlan({ ...kid({ setting: 'school', week: { 1: 'off', 2: 'off', 3: 'off', 4: 'off', 5: 'off' } }), model: { topics: {} }, progress: {}, mocks: [], planSettings: { daysPerWeek: 5 } });
  ok(p.weeks.flatMap(w => w.sessions).every(s => [0, 6].includes(S.parseDay(s.date).getDay())), 'the study plan leaves out days marked “no study”');
}
// editing term dates
{ let c = kid({ setting: 'school' });
  c.schedule = S.addTerm(c, { name: 'Spring term', start: '2027-01-05', end: '2027-03-26' }); ok(S.scheduleOf(c).terms.length === 1, 'a term can be added');
  assert.throws(() => S.addTerm(c, { name: 'Overlap', start: '2027-03-01', end: '2027-04-01' }), /overlap/); passed++; console.log('  ✓ overlapping terms are refused');
  assert.throws(() => S.addTerm(c, { name: 'Backwards', start: '2027-05-01', end: '2027-04-01' }), /after it starts/); passed++; console.log('  ✓ a term that ends before it starts is refused');
  c.schedule = S.addEvent(c, { date: '2027-02-10', title: 'Open evening' }); const id = c.schedule.events[0].id;
  c.schedule = S.removeItem(c, 'events', id); ok(!S.scheduleOf(c).events.length, 'the family’s own dates can be added and removed');
}
// the calendar
{ const c = kid({ setting: 'school', terms: [{ id: 't1', name: 'Spring term', start: '2027-01-05', end: '2027-03-26' }], events: [{ id: 'e1', date: '2027-02-10', title: 'Open evening' }] });
  const g = S.monthGrid(c, 2027, 1); const days = g.weeks.flat();
  ok(g.title === 'February 2027' && g.weeks.every(w => w.length === 7) && S.parseDay(days[0].key).getDay() === 1, 'a month is laid out in full weeks, Monday first');
  ok(days.find(d => d.key === '2027-02-10').events.some(e => e.title === 'Open evening'), 'the family’s dates appear on the calendar');
  const jan = S.monthGrid(c, 2027, 0).weeks.flat(); ok(jan.find(d => d.key === '2027-01-05').events.some(e => /starts/.test(e.title)), 'term start dates appear on the calendar');
  const ms = S.calendarMonths(new Date(2026, 11, 4)); ok(ms.length === 12 && ms[0].month === 11 && ms[11].year === 2027 && ms[11].month === 10, 'the calendar covers the next 12 months');
  const sum = S.monthSummary(S.monthGrid(c, 2027, 1)); ok(sum.term + sum.holiday + sum.weekend === 28, 'each month’s summary counts every day once');
}
// learning time and the rest reminder
{ const c = kid({}); const now = D(2026, 12, 5).getTime(); let r;
  for (let i = 0; i < 149; i++) r = S.addStudy(c, 1, now); ok(!r.crossed && !S.overLimit(c, now), '2 hours 29 minutes: no reminder yet');
  r = S.addStudy(c, 1, now); ok(r.crossed && S.overLimit(c, now) && S.STUDY_LIMIT_MINS === 150, 'after 2 hours 30 minutes of learning, the rest reminder is due');
  r = S.addStudy(c, 1, now); ok(!r.crossed, 'the reminder is only triggered once a day');
  ok(S.studiedOn(c, now + S.DAY) === 0, 'a new day starts from zero');
  ok(/Concentration/.test(S.REST_MESSAGE) && S.fmtMins(150) === '2 hours 30 minutes', 'the reminder explains why a rest helps');
}
// speech: long text is spoken in short pieces, all of it, in order
{ const long = 'Let’s try one together. A train leaves at 9:45 and the journey takes 2 hours and 35 minutes, stopping at four stations on the way, each for about three minutes, before it finally reaches the coast. What time does it arrive? Show your working, then check it by counting on.';
  const parts = chunksOf(long);
  ok(parts.length > 1 && parts.every(p => p.length <= 160), 'long text is split into pieces short enough not to be cut off');
  ok(parts.join(' ').replace(/\s+/g, ' ') === long.replace(/\s+/g, ' '), 'every word is kept, in order: nothing is dropped at the end');
  ok(chunksOf('It is 3.5 metres long. Yes.').length === 1 && chunksOf('').length === 0, 'short text stays in one piece, and decimals are not split');
}
console.log(`\n${passed} schedule checks passed`);
