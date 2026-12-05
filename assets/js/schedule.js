// When each child studies: main school or home school, study start times, term dates, days off and the family calendar.
// Pure (no DOM): used by the pupil's timetable (kid.js), the study plan (learner.js), the parent calendar (calendar.js)
// and the tests. Everything is stored on the child as c.schedule (and c.studyLog for minutes studied each day).
//
// c.schedule = {
//   setting: 'school' | 'home',              main school (lessons after school in term time) or home school
//   times: { term, weekend, holiday },        usual start times, 'HH:MM' (24-hour)
//   week: { 1: '17:30' | 'off', ... },        a different start (or no study) on a weekday; 0 = Sunday … 6 = Saturday
//   overrides: { 'YYYY-MM-DD': { start } | { off: true } },   one-off changes to a single day
//   terms: [{ id, name, start, end }],        term dates, 'YYYY-MM-DD', first and last day in school
//   closures: [{ id, date, end?, title }],    INSET days, bank holidays and other days off inside a term
//   events: [{ id, date, title }],            the family's own important dates
//   extra: 'flexible' | 'always' | 'never',   when extra lessons can be added (flexible = weekends and holidays)
// }
import { keyDates } from './dates.js';

export const DAY = 864e5;
/** After this much learning in a day, the child and parent are reminded to rest. */
export const STUDY_LIMIT_MINS = 150;
/** A main-school child is at school until about this time on a term day, so lessons can't start earlier. */
export const SCHOOL_ENDS = '15:30';
export const SETTINGS = {
  school: { label: 'Main school', icon: '🏫', blurb: 'Goes to school in term time. KitePrep lessons are after school on school days, with more flexible times at weekends and in the holidays.' },
  home: { label: 'Home school', icon: '🏡', blurb: 'Learns at home. Lessons can start in the morning on any learning day, and you set your own terms and breaks.' },
};
const DEFAULT_TIMES = { school: { term: '16:30', weekend: '10:00', holiday: '10:00' }, home: { term: '09:30', weekend: '10:00', holiday: '10:00' } };
export const EXTRA = { flexible: 'At weekends and in the holidays', always: 'Any day', never: 'Not at the moment' };

export const pad = n => String(n).padStart(2, '0');
/** Local date key, 'YYYY-MM-DD'. */
export const ymd = d => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const parseDay = k => { const [y, m, d] = String(k).split('-').map(Number); return new Date(y, m - 1, d); };
export const validTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || ''));
export const validDay = k => /^\d{4}-\d{2}-\d{2}$/.test(String(k || '')) && ymd(parseDay(k)) === k;
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hhmm = n => `${pad(Math.floor(n / 60) % 24)}:${pad(n % 60)}`;
/** '16:30' → '4:30pm'. */
export function fmtTime(t) { if (!validTime(t)) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)}${h < 12 ? 'am' : 'pm'}`; }
export function fmtMins(n) { const h = Math.floor(n / 60), m = n % 60; return [h ? `${h} hour${h > 1 ? 's' : ''}` : '', m ? `${m} minute${m > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ') || '0 minutes'; }

/** The child's schedule with defaults filled in. `chosen` is false until a parent picks main school or home school. */
export function scheduleOf(c) {
  const s = c?.schedule || {}; const setting = s.setting === 'home' ? 'home' : 'school';
  const times = { ...DEFAULT_TIMES[setting] }; for (const k of Object.keys(times)) if (validTime(s.times?.[k])) times[k] = s.times[k];
  return { setting, chosen: !!s.setting, times, week: s.week || {}, overrides: s.overrides || {}, terms: (s.terms || []).filter(t => validDay(t.start) && validDay(t.end) && t.start <= t.end).sort((a, b) => a.start.localeCompare(b.start)),
    closures: (s.closures || []).filter(x => validDay(x.date)), events: (s.events || []).filter(x => validDay(x.date)), extra: EXTRA[s.extra] ? s.extra : 'flexible' };
}

/** Is this start time allowed? A main-school child can't start before school ends on a term day. Returns a message, or ''. */
export function timeProblem(c, type, t, name = c?.name || 'Your child') {
  if (!validTime(t)) return 'Choose a time.';
  const s = scheduleOf(c);
  if (s.setting === 'school' && type === 'term' && mins(t) < mins(SCHOOL_ENDS)) return `On school days ${name} is at school until about ${fmtTime(SCHOOL_ENDS)}, so lessons need to start at ${fmtTime(SCHOOL_ENDS)} or later.`;
  if (mins(t) < mins('07:00')) return 'That’s very early. Choose 7:00am or later.';
  if (mins(t) > mins('19:30')) return 'That’s late in the day for learning. Choose 7:30pm or earlier, so there’s time to wind down before bed.';
  return '';
}

/** What kind of day it is: 'term' (school or learning day), 'weekend' or 'holiday'. */
export function dayType(c, date) {
  const s = scheduleOf(c); const d = new Date(date); const k = ymd(d); const dow = d.getDay();
  if (dow === 0 || dow === 6) return { type: 'weekend', label: 'Weekend' };
  const cl = s.closures.find(x => x.date === k || (x.end && x.date <= k && k <= x.end));
  if (cl) return { type: 'holiday', label: cl.title || 'Day off' };
  if (!s.terms.length) return { type: 'term', label: s.setting === 'home' ? 'Learning day' : 'School day', assumed: true };
  const t = s.terms.find(x => x.start <= k && k <= x.end);
  return t ? { type: 'term', label: s.setting === 'home' ? `Learning day (${t.name})` : `School day (${t.name})`, term: t.name } : { type: 'holiday', label: s.setting === 'home' ? 'Break' : 'School holiday' };
}

/** Everything about one day: its type, whether there's study, when it starts, and whether times are flexible. */
export function dayInfo(c, date) {
  const s = scheduleOf(c); const d = new Date(date); const k = ymd(d); const dow = d.getDay(); const t = dayType(c, d);
  const o = s.overrides[k]; const wk = t.type === 'holiday' ? null : s.week[dow];
  const off = o ? !!o.off : wk === 'off';
  const start = o?.start && validTime(o.start) ? o.start : validTime(wk) ? wk : s.times[t.type];
  return { key: k, ...t, off, start, custom: !!o, flexible: t.type !== 'term', extraAllowed: s.extra === 'always' || (s.extra === 'flexible' && t.type !== 'term') };
}
/** True when this is a day with no study (a day off chosen by the parent). */
export const studyOff = (c, date) => dayInfo(c, date).off;

/** Clock times for the day's timetable rows. lengths: minutes for each row, in order. */
export function rowTimes(start, lengths) { let t = mins(validTime(start) ? start : '16:30'); return lengths.map(n => { const s = hhmm(t); t += n; return s; }); }
/** When the day's planned work should end, given its start and total minutes. */
export const endTime = (start, total) => hhmm(mins(start) + total);

/* ---------- time spent learning today ---------- */
export function studiedOn(c, date = Date.now()) { return c?.studyLog?.[ymd(date)] || 0; }
/** Add minutes of learning to today. Keeps the last 62 days. Returns { total, crossed } (crossed: this took it past the limit). */
export function addStudy(c, minutes = 1, now = Date.now()) {
  const k = ymd(now); const log = c.studyLog ||= {}; const before = log[k] || 0; log[k] = before + minutes;
  const cutoff = ymd(now - 62 * DAY); for (const x of Object.keys(log)) if (x < cutoff) delete log[x];
  return { total: log[k], crossed: before < STUDY_LIMIT_MINS && log[k] >= STUDY_LIMIT_MINS };
}
export const overLimit = (c, now = Date.now()) => studiedOn(c, now) >= STUDY_LIMIT_MINS;
export const REST_MESSAGE = 'Concentration naturally drops after a long time spent learning, and rest helps new learning sink in. Take a proper break now: move about, have a drink and a snack, or get some fresh air, then come back another time.';

/* ---------- calendar ---------- */
const EV = { term: '🏫', holiday: '🌴', closure: '🚪', event: '⭐', key: '📌', mock: '📝', test: '📋', homework: '📒', change: '🕒' };
/** Events on each day (key 'YYYY-MM-DD' → list) between two dates, from the term dates, the family's own dates, key 11+ and SATs dates, mocks and homework. */
export function eventsBetween(c, from, to) {
  const s = scheduleOf(c); const a = ymd(from), b = ymd(to); const out = {}; const add = (k, e) => { if (k >= a && k <= b) (out[k] ||= []).push(e); };
  for (const t of s.terms) { add(t.start, { kind: 'term', icon: EV.term, title: `${t.name} starts` }); add(t.end, { kind: 'term', icon: EV.term, title: `${t.name} ends` }); }
  for (const x of s.closures) add(x.date, { kind: 'closure', icon: EV.closure, title: x.end ? `${x.title || 'Days off'} (to ${parseDay(x.end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })})` : x.title || 'Day off' });
  for (const x of s.events) add(x.date, { kind: 'event', icon: EV.event, title: x.title, id: x.id });
  for (const e of keyDates(c, Date.now())) add(ymd(e.date), { kind: 'key', icon: EV.key, title: e.title + (e.confirmed ? '' : ' (usual date)') });
  for (const w of c.plan?.weeks || []) for (const ses of w.sessions) { if (ses.items.some(i => i.kind === 'mock')) add(ses.date, { kind: 'mock', icon: EV.mock, title: w.phase === 'exam' || w.phase === 'final' ? 'Mock exam' : 'Monthly mock exam' }); if (ses.items.some(i => i.kind === 'weekly')) add(ses.date, { kind: 'test', icon: EV.test, title: 'Weekly test' }); }
  for (const h of c.homework || []) if (h.status !== 'done' && h.due) add(ymd(h.due), { kind: 'homework', icon: EV.homework, title: `Homework due: ${h.title || 'homework'}` });
  for (const [k, o] of Object.entries(s.overrides)) add(k, { kind: 'change', icon: EV.change, title: o.off ? 'No study (changed)' : `Study time changed to ${fmtTime(o.start)}` });
  return out;
}
/** One month for the calendar: weeks (Monday first) of days, each with its day info and events. */
export function monthGrid(c, year, month) {
  const first = new Date(year, month, 1); const lead = (first.getDay() + 6) % 7; const start = new Date(year, month, 1 - lead);
  const last = new Date(year, month + 1, 0); const days = Math.ceil((lead + last.getDate()) / 7) * 7;
  const ev = eventsBetween(c, start, new Date(start.getFullYear(), start.getMonth(), start.getDate() + days - 1));
  const weeks = []; const today = ymd(Date.now());
  for (let i = 0; i < days; i++) { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); const k = ymd(d);
    if (i % 7 === 0) weeks.push([]); weeks.at(-1).push({ key: k, day: d.getDate(), inMonth: d.getMonth() === month, today: k === today, past: k < today, info: dayInfo(c, d), events: ev[k] || [] }); }
  return { year, month, title: first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), weeks };
}
/** The 12 months shown in the calendar, starting with this month. */
export function calendarMonths(now = new Date()) { return Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() + i, 1); return { year: d.getFullYear(), month: d.getMonth() }; }); }
/** Counts for a month: term days, holidays, weekends, study days. */
export function monthSummary(grid) { const ds = grid.weeks.flat().filter(d => d.inMonth); return { term: ds.filter(d => d.info.type === 'term').length, holiday: ds.filter(d => d.info.type === 'holiday').length, weekend: ds.filter(d => d.info.type === 'weekend').length, events: ds.reduce((n, d) => n + d.events.length, 0) }; }

/* ---------- editing (returns a new schedule; the caller saves it on the child) ---------- */
const id = p => p + Math.random().toString(36).slice(2, 9);
export function withSchedule(c, patch) { return { ...(c.schedule || {}), ...patch }; }
export function addTerm(c, { name, start, end }) {
  if (!validDay(start) || !validDay(end)) throw new Error('Enter the first and last day of the term.');
  if (start > end) throw new Error('The term has to end after it starts.');
  const s = scheduleOf(c); if (s.terms.some(t => !(end < t.start || start > t.end))) throw new Error('Those dates overlap a term you have already added.');
  return withSchedule(c, { terms: [...(c.schedule?.terms || []), { id: id('t_'), name: String(name || 'Term').trim().slice(0, 40) || 'Term', start, end }] });
}
export function addClosure(c, { date, end, title }) {
  if (!validDay(date) || (end && (!validDay(end) || end < date))) throw new Error('Enter a valid date (and an end date after it, for more than one day).');
  return withSchedule(c, { closures: [...(c.schedule?.closures || []), { id: id('x_'), date, ...(end && end !== date ? { end } : {}), title: String(title || 'Day off').trim().slice(0, 60) || 'Day off' }] });
}
export function addEvent(c, { date, title }) {
  if (!validDay(date)) throw new Error('Choose a date.'); const t = String(title || '').trim().slice(0, 80); if (!t) throw new Error('Give the date a name.');
  return withSchedule(c, { events: [...(c.schedule?.events || []), { id: id('e_'), date, title: t }] });
}
export function removeItem(c, list, itemId) { return withSchedule(c, { [list]: (c.schedule?.[list] || []).filter(x => x.id !== itemId) }); }
export function setOverride(c, key, value) {
  const o = { ...(c.schedule?.overrides || {}) }; if (!validDay(key)) throw new Error('Invalid day');
  if (!value) delete o[key]; else if (value.off) o[key] = { off: true }; else { const p = timeProblem(c, dayType(c, parseDay(key)).type, value.start); if (p) throw new Error(p); o[key] = { start: value.start }; }
  // forget changes for days that have passed more than a month ago
  const old = ymd(Date.now() - 31 * DAY); for (const k of Object.keys(o)) if (k < old) delete o[k];
  return withSchedule(c, { overrides: o });
}
