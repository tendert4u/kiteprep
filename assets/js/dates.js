// Key dates and deadlines for each child: 11+ registration, test days, results, the secondary school application,
// offer day, SATs week and the Year 4 multiplication tables check. Dates follow each area's usual pattern;
// parents can set the confirmed date and tick off deadlines. Pure: used by the app and by the server's email reminders.
const DAY = 864e5;
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const nthWeekday = (y, m, weekday, n) => { const d = new Date(y, m, 1); d.setDate(1 + ((weekday - d.getDay() + 7) % 7) + (n - 1) * 7); return d; };
const LINKS = {
  apply: { text: 'gov.uk: apply for a secondary school place', url: 'https://www.gov.uk/apply-for-secondary-school-place' },
  kent: { text: 'Kent County Council: the Kent Test', url: 'https://www.kent.gov.uk/education-and-children/schools/school-places/kent-test' },
  bucks: { text: 'The Buckinghamshire Grammar Schools', url: 'https://www.thebucksgrammarschools.org/' },
  csse: { text: 'CSSE (Essex)', url: 'https://www.csse.org.uk/' }
};
// when: the child's school year (2–6), month (0 = Jan), and a day number or { nth, weekday }
const D = (id, o) => ({ id, ...o });
export const KEY_DATES = [
  D('mtc', { exams: '*', year: 4, month: 5, when: { nth: 1, weekday: 1 }, kind: 'test', title: 'Multiplication tables check', detail: 'Every Year 4 child takes the 25-question times tables check at school during a 3-week window from early June. There is no pass mark.', action: 'Practise with the Times tables check in Studywise', usual: 'Usually a 3-week window from the first Monday in June (Year 4)' }),
  // Kent
  D('kent-reg-open', { exams: ['kent'], year: 5, month: 5, day: 1, kind: 'info', title: 'Kent Test registration opens', detail: 'Register online with Kent County Council (you must live in Kent, or apply as an out-of-county parent).', action: 'Have your child\'s details ready', link: LINKS.kent, usual: 'Usually early June of Year 5' }),
  D('kent-reg-close', { exams: ['kent'], year: 5, month: 6, day: 1, kind: 'deadline', title: 'Kent Test registration closes', detail: 'Miss this and your child can\'t sit the Kent Test with their year group.', action: 'Register before the deadline', link: LINKS.kent, usual: 'Usually the start of July of Year 5' }),
  D('kent-test', { exams: ['kent'], year: 6, month: 8, when: { nth: 2, weekday: 4 }, kind: 'test', title: 'Kent Test day', detail: 'Usually sat at the child\'s primary school (or a test centre for out-of-county children).', usual: 'Usually early-to-mid September of Year 6' }),
  D('kent-results', { exams: ['kent'], year: 6, month: 9, day: 14, kind: 'result', title: 'Kent Test results', detail: 'Results arrive before the secondary school application deadline, so you can choose schools with them.', usual: 'Usually mid-October of Year 6' }),
  // Buckinghamshire
  D('bucks-reg-open', { exams: ['bucks'], year: 5, month: 4, day: 1, kind: 'info', title: 'Bucks Secondary Transfer Test registration opens', action: 'Register through The Buckinghamshire Grammar Schools', link: LINKS.bucks, usual: 'Usually May of Year 5' }),
  D('bucks-reg-close', { exams: ['bucks'], year: 5, month: 5, day: 20, kind: 'deadline', title: 'Bucks Transfer Test registration closes', detail: 'Late registrations may not be accepted.', action: 'Register before the deadline', link: LINKS.bucks, usual: 'Usually mid-to-late June of Year 5' }),
  D('bucks-test', { exams: ['bucks'], year: 6, month: 8, when: { nth: 2, weekday: 4 }, kind: 'test', title: 'Bucks Secondary Transfer Test', usual: 'Usually September of Year 6' }),
  D('bucks-results', { exams: ['bucks'], year: 6, month: 9, day: 12, kind: 'result', title: 'Bucks Transfer Test results', usual: 'Usually mid-October of Year 6' }),
  // Essex (CSSE)
  D('csse-reg-close', { exams: ['csse'], year: 5, month: 6, day: 1, kind: 'deadline', title: 'CSSE registration closes', detail: 'Register with CSSE to sit the Essex 11+.', action: 'Register before the deadline', link: LINKS.csse, usual: 'Usually around the start of July of Year 5' }),
  D('csse-test', { exams: ['csse'], year: 6, month: 8, when: { nth: 3, weekday: 6 }, kind: 'test', title: 'CSSE 11+ test', usual: 'Usually a Saturday in mid-September of Year 6' }),
  D('csse-results', { exams: ['csse'], year: 6, month: 9, day: 8, kind: 'result', title: 'CSSE results', usual: 'Usually early October of Year 6' }),
  // Sutton
  D('sutton-reg-close', { exams: ['sutton'], year: 5, month: 7, day: 15, kind: 'deadline', title: 'Sutton SET registration closes', detail: 'Register for the Selective Eligibility Test through the Sutton grammar schools.', action: 'Check the exact date on the schools\' admissions pages', usual: 'Usually in the summer of Year 5' }),
  D('sutton-test', { exams: ['sutton'], year: 6, month: 8, when: { nth: 3, weekday: 6 }, kind: 'test', title: 'Sutton SET (stage 1)', usual: 'Usually mid-to-late September of Year 6' }),
  // GL areas, FSCE, CEM-style and All-Rounder
  D('gl-reg-close', { exams: ['gl', 'fsce', 'cem', 'universal'], year: 5, month: 6, day: 1, kind: 'deadline', title: '11+ registration (most areas)', detail: 'Most grammar school areas close 11+ registration in the summer of Year 5. Check your local authority or the schools\' admissions pages for your exact date.', action: 'Find and register by your area\'s deadline', usual: 'Usually May–July of Year 5' }),
  D('gl-test', { exams: ['gl', 'fsce', 'cem', 'universal'], year: 6, month: 8, day: 14, kind: 'test', title: '11+ test (most areas)', usual: 'Usually September of Year 6' }),
  // Independent schools
  D('iseb', { exams: ['iseb'], year: 6, month: 10, day: 1, kind: 'test', title: 'ISEB Common Pre-Test window', detail: 'The school you apply to books the online pre-test, often at your child\'s primary school or the senior school.', usual: 'Usually between October and January of Year 6' }),
  D('indep-reg', { exams: ['independent', 'iseb'], year: 6, month: 10, day: 1, kind: 'deadline', title: 'Independent school registration deadlines', detail: 'Many independent schools close registration in October–November for entry the following September. Each school sets its own date.', action: 'Check each school\'s registration deadline', usual: 'Usually October–November of Year 6' }),
  D('indep-exams', { exams: ['independent'], year: 6, month: 0, day: 10, kind: 'test', title: 'Independent school entrance exams', usual: 'Usually December–January of Year 6' }),
  // Everyone
  D('apply', { exams: '*', year: 6, month: 9, day: 31, kind: 'deadline', title: 'Secondary school application deadline', detail: 'Apply to your home local authority for ALL state secondary schools, grammar schools included, in order of preference.', action: 'Submit your application, ranking your schools', link: LINKS.apply, usual: '31 October of Year 6 (every year)' }),
  D('offer', { exams: '*', year: 6, month: 2, day: 1, kind: 'result', title: 'National Offer Day', detail: 'Secondary school offers are sent out.', link: LINKS.apply, usual: '1 March of Year 6 (the next working day if it falls at a weekend)' }),
  D('sats', { exams: '*', year: 6, month: 4, when: { nth: 2, weekday: 1 }, kind: 'test', title: 'KS2 SATs week', detail: 'Every Year 6 pupil in England sits the SATs in school.', usual: 'Usually the second week of May of Year 6' })
];
export const KIND = { deadline: { icon: '⏰', label: 'Deadline' }, test: { icon: '📝', label: 'Test' }, result: { icon: '📬', label: 'Results' }, info: { icon: 'ℹ️', label: 'Opens' } };

/** The usual date of an event for this child (the year they will be in that school year). */
export function usualDate(c, e, now = new Date()) {
  const startYear = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1; // current school year starts in September
  const syStart = startYear + (e.year - (c.year || 4)); const y = e.month >= 8 ? syStart : syStart + 1;
  return (e.when ? nthWeekday(y, e.month, e.when.weekday, e.when.nth) : new Date(y, e.month, e.day)).getTime();
}
/** All key dates for a child, with confirmed dates and ticks applied. Past events stay listed for 60 days. */
export function keyDates(c, now = Date.now()) {
  const exams = (c.exams || []).length ? c.exams : ['universal']; const own = c.dates || {}; const today = sod(now);
  return KEY_DATES.filter(e => (e.exams === '*' || e.exams.some(x => exams.includes(x))) && (c.year || 4) <= e.year && !(e.id === 'mtc' && (c.year || 4) > 4))
    .map(e => { const o = own[e.id] || {}; const date = o.date ? new Date(o.date + 'T09:00:00').getTime() : usualDate(c, e, new Date(now)); const days = Math.round((sod(date) - today) / DAY);
      return { ...e, date, confirmed: !!o.date, done: !!o.done, days, past: days < 0, soon: days >= 0 && days <= 30 }; })
    .filter(e => e.days >= -60).sort((a, b) => a.date - b.date);
}
/** Reminder stages: 21 and 3 days before deadlines and tests (and 7 days before the times tables check). */
export function dueReminders(c, now = Date.now()) {
  return keyDates(c, now).filter(e => !e.done && (e.kind === 'deadline' || e.kind === 'test')).flatMap(e => {
    const stages = e.kind === 'deadline' ? [21, 3] : e.id === 'mtc' ? [7] : [14, 3];
    const st = stages.find((s, i) => e.days <= s && e.days > (stages[i + 1] ?? -1)); return st != null && e.days >= 0 ? [{ event: e, stage: st }] : [];
  });
}
/** An .ics calendar file for one event (all-day). */
export function icsFor(e, childName) {
  const d = new Date(e.date); const ymd = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`; const next = new Date(d.getTime() + DAY);
  const clean = s => String(s || '').replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Studywise//Key dates//EN', 'BEGIN:VEVENT', `UID:${e.id}-${ymd(d)}@studywise`, `DTSTAMP:${ymd(new Date())}T000000Z`, `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(next)}`,
    `SUMMARY:${clean(`${childName}: ${e.title}`)}`, `DESCRIPTION:${clean([e.detail, e.action, e.confirmed ? '' : `Estimated date. ${e.usual}. Check the official date.`, e.link?.url].filter(Boolean).join('\n'))}`,
    'BEGIN:VALARM', 'TRIGGER:-P3D', 'ACTION:DISPLAY', `DESCRIPTION:${clean(e.title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
