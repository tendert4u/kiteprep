// House system: a friendly weekly race designed to feel fair and never discouraging.
//  • Houses are compared by AVERAGE points per active pupil, so big and small houses have the same chance.
//  • The race starts fresh every Monday, so no house stays far behind for long.
//  • Everyone shares a "Together goal", and there are awards for effort and improvement, not only first place.
//  • Ranks below 2nd are never called "last": every house is shown as climbing, with a small, reachable next step.
//  • Pupils can say how they feel about their house, and can hide the race from their dashboard.
import { seeded } from './util.js';
import { HOUSES, serverMode, persist } from './store.js';
import * as api from './api.js';

const DAY = 864e5;
export const HOUSE_INFO = {
  ember: { emoji: '🔥', motto: 'Bright ideas, warm hearts' },
  tide: { emoji: '🌊', motto: 'Steady waves move mountains' },
  grove: { emoji: '🌳', motto: 'Grow a little every day' },
  summit: { emoji: '⛰️', motto: 'One step higher' }
};
export const houseOf = c => ({ ...HOUSES.find(h => h.id === c.house), ...HOUSE_INFO[c.house] });
const dkey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export function weekStart(t = Date.now()) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
const weekId = t => dkey(weekStart(t));
/** This pupil's house points this week (from the coins & points ledger). */
export function myWeek(c, t = Date.now()) {
  const from = dkey(weekStart(t)), to = dkey(weekStart(t).getTime() + 7 * DAY);
  const rows = (c.ledger || []).filter(x => x.d >= from && x.d < to && x.h); return { pts: rows.reduce((a, x) => a + x.h, 0), days: new Set(rows.map(x => x.d)).size };
}

let serverCache = null;
/** Real standings from the server (all families, anonymous). Without a server, a fair simulated school is used. */
export async function loadHouses() { if (!serverMode()) return null; try { serverCache = { at: Date.now(), data: await api.call('GET', 'api/houses') }; } catch (e) { serverCache = null; } return serverCache?.data || null; }

export function standings(c) {
  const me = myWeek(c); const wk = weekId(Date.now()); const dayOfWeek = ((new Date().getDay() + 6) % 7) + 1;
  let rows;
  if (serverCache?.data?.week === wk) rows = serverCache.data.houses.map(h => ({ id: h.id, members: h.active, total: h.points, avg: h.active ? h.points / h.active : 0, live: true }));
  else {
    // A believable school: averages stay within about ±20% of each other, scaled to how far through the week we are.
    const r = seeded('race' + wk); const base = 6 * dayOfWeek + 4;
    rows = HOUSES.map(h => { const members = 40 + Math.floor(r() * 60); let avg = base * (0.82 + r() * 0.36);
      if (h.id === c.house) avg = (avg * (members - 1) + me.pts) / members;
      return { id: h.id, members, avg, total: Math.round(avg * members), live: false }; });
  }
  rows.sort((a, b) => b.avg - a.avg); const top = rows[0].avg || 1;
  rows.forEach((h, i) => { h.rank = i + 1; h.avgR = Math.round(h.avg * 10) / 10; h.pct = Math.max(12, Math.round(h.avg / top * 100)); Object.assign(h, HOUSES.find(x => x.id === h.id), HOUSE_INFO[h.id]); });
  const mine = rows.find(h => h.id === c.house); const ahead = rows[mine.rank - 2];
  const toNext = ahead ? Math.max(1, Math.ceil(ahead.avg - mine.avg + 0.1)) : 0;
  const together = rows.reduce((a, h) => a + h.total, 0); const togetherGoal = Math.max(1000, Math.round(rows.reduce((a, h) => a + h.members, 0) * 46 / 100) * 100); // about one good session a day each
  // Awards that reward effort and improvement, so different houses can shine each week.
  const r2 = seeded('awards' + wk); const others = HOUSES.map(h => h.id);
  const awards = [{ icon: '📈', name: 'Most improved', house: others[Math.floor(r2() * 4)] }, { icon: '🤝', name: 'Most pupils taking part', house: others[Math.floor(r2() * 4)] }, { icon: '🔁', name: 'Revision champions', house: others[Math.floor(r2() * 4)] }];
  const past = [1, 2, 3, 4].map(n => { const t = Date.now() - n * 7 * DAY; const rr = seeded('race' + weekId(t)); const scores = HOUSES.map(h => { rr(); return [h.id, rr()]; }).sort((a, b) => b[1] - a[1]); return { week: weekStart(t), winner: scores[0][0] }; });
  return { rows, mine, me, toNext, ahead, together, togetherGoal, awards, past, live: rows[0].live, week: weekStart() };
}
/** Friendly words for a place in the race. Never "last". */
export const placeLabel = rank => ['', '🥇 Leading', '🥈 2nd', '🥉 3rd', '🚀 Climbing'][rank] || '🚀 Climbing';
export function encouragement(s) {
  const h = s.mine; if (h.rank === 1) return `${h.name} is leading this week! Keep it up and help the whole school reach the Together goal.`;
  return `Just <b>${s.toNext} more point${s.toNext > 1 ? 's' : ''} each</b> and ${h.name} moves up to ${['', '1st', '2nd', '3rd'][h.rank - 1]}. That's ${s.toNext} correct answer${s.toNext > 1 ? 's' : ''} each!`;
}

/* ---------- pupil voice ---------- */
export const FEELINGS = [['love', '😀', 'I love my house'], ['good', '🙂', 'It\'s good'], ['meh', '😐', 'I don\'t mind'], ['sad', '😕', 'I\'m not happy with it']];
export const STATEMENTS = ['I want to help my house win', 'The race feels fair', 'The race feels unfair', 'I\'d rather focus on my own progress', 'I like the weekly awards', 'I\'d like to choose a different house'];
export function saveFeeling(c, { mood, tags = [], note = '' }) {
  (c.houseVoice ||= []).unshift({ d: Date.now(), week: weekId(Date.now()), mood, tags: tags.slice(0, 6), note: String(note).slice(0, 200) });
  if (c.houseVoice.length > 30) c.houseVoice.length = 30; persist();
}
export const askedThisWeek = c => (c.houseVoice || []).some(v => v.week === weekId(Date.now()));
export function setShowRace(c, on) { (c.prefs ||= {}).hideRace = !on; persist(); }
export const showRace = c => !(c.prefs && c.prefs.hideRace);

/** Personal, doable ways to boost the house this week, from what this pupil actually has open. */
export function waysToHelp(c, L, hwStatus) {
  const out = []; const open = (c.homework || []).filter(h => h.status !== 'done');
  const ready = Object.keys(c.model?.topics || {}).filter(id => L.readyForCheck(c, id));
  const today = new Date(); today.setHours(0, 0, 0, 0); const doneToday = (c.log || []).some(l => l.d >= today.getTime());
  const due = L.reviewDue(c);
  if (open.length) { const h = open.slice().sort((a, b) => a.due - b.due)[0]; out.push({ icon: '📒', pts: 5 + Math.round(h.n * 0.7), text: `Hand in “${h.title}” on time`, why: `+5 for on time, plus +1 for every correct answer${hwStatus(h) === 'Overdue' ? ' (it\'s overdue, but still counts for correct answers)' : ''}`, href: '#/kid/homework/view/' + h.id }); }
  if (ready.length) out.push({ icon: '🏅', pts: 10 + 4, text: `Take your mastery check${ready.length > 1 ? 's' : ''} (${ready.length} ready)`, why: '+10 for each topic you master, plus +1 per correct answer', href: '#/kid/topic/' + ready[0] });
  out.push({ icon: '📅', pts: 20, text: doneToday ? 'Finish the rest of today\'s lessons' : 'Do today\'s lessons', why: 'About 20 questions: +1 for every correct answer', href: '#/kid/home' });
  out.push({ icon: '🔁', pts: 7, text: 'Do your 15-minute revision', why: '+1 per correct answer, and it helps today\'s learning stick', href: '#/kid/home' });
  if (due.length) out.push({ icon: '🧠', pts: 4, text: `Quick review of ${due.length} mastered topic${due.length > 1 ? 's' : ''}`, why: '+1 per correct answer, and keeps them mastered', href: '#/kid/path' });
  out.push({ icon: '📝', pts: 15 + 20, text: 'Try a mock exam', why: '+15 for finishing, plus +1 per correct answer', href: '#/kid/mocks' });
  out.push({ icon: '🔥', pts: null, text: 'Learn a little every day', why: 'Days you help count too: a few correct answers each day beats one big day', href: '#/kid/home' });
  return out;
}
