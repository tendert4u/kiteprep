// Monthly progress report: built from a child's record for one calendar month.
// Pure (no DOM, no storage): the browser uses it for the parent dashboard, the server uses it for the monthly email.
import { TOPICS, SYLLABUS } from './data/syllabus.js';
import { SUBJECTS, profileFor } from './data/exams.js';
import * as L from './learner.js';

const DAY = 864e5;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const profile = c => profileFor((c.exams || []).filter(e => e !== 'universal').length ? c.exams.filter(e => e !== 'universal') : ['universal']);
export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const prevMonthKey = (d = new Date()) => monthKey(new Date(d.getFullYear(), d.getMonth() - 1, 1));
export const monthName = key => { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); };
const range = key => { const [y, m] = key.split('-').map(Number); return [new Date(y, m - 1, 1).getTime(), new Date(y, m, 1).getTime()]; };
const dk = t => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Months that have any activity, newest first (plus the current month). */
export function reportMonths(c) { const s = new Set([monthKey()]); for (const l of c.log || []) s.add(monthKey(new Date(l.d))); return [...s].sort().reverse(); }

export function buildMonthlyReport(c, key = prevMonthKey()) {
  const [from, to] = range(key); const now = Date.now(); const partial = to > now; const pr = profile(c);
  const log = (c.log || []).filter(l => l.d >= from && l.d < to); const ok = log.filter(l => l.c).length;
  const days = new Set(log.map(l => dk(l.d))); const mins = Math.round(log.reduce((a, l) => a + (l.s || 0), 0) / 60);
  const bySubject = {}; for (const l of log) { const s = TOPICS[l.topic]?.subject; if (!s) continue; const b = bySubject[s] ||= { n: 0, k: 0 }; b.n++; b.k += l.c; }
  // Same subjects, the month before: to show the direction of travel
  const [pf, pt] = range(prevMonthKey(new Date(from))); const prevLog = (c.log || []).filter(l => l.d >= pf && l.d < pt); const prevAcc = pct(prevLog.filter(l => l.c).length, prevLog.length);
  const mastered = Object.entries(c.progress || {}).filter(([, p]) => p.done && p.doneAt >= from && p.doneAt < to).map(([id]) => id);
  const hist = (c.model?.history || []).filter(h => { const t = new Date(h.d).getTime(); return t >= from && t < to; });
  const rStart = hist.length ? hist[0].r : null, rEnd = hist.length ? hist[hist.length - 1].r : null;
  const toStd = r => L.toScore(c, r);
  const hw = (c.homework || []).filter(h => (h.due >= from && h.due < to) || (h.completedAt >= from && h.completedAt < to));
  const hwOnTime = hw.filter(h => h.status === 'done' && h.completedAt <= h.due).length, hwLate = hw.filter(h => h.status === 'done' && h.completedAt > h.due).length, hwOverdue = hw.filter(h => h.status !== 'done' && h.due < Math.min(to, now)).length;
  const mocks = (c.mocks || []).filter(m => m.date >= from && m.date < to);
  const mis = L.misconceptions(c, { days: 400 }).filter(m => m.last >= from && m.last < to);
  const fixed = Object.entries(c.model?.fixes || {}).filter(([, t]) => t >= from && t < to).map(([id]) => id);
  const recent = Object.entries(c.model?.topics || {}).flatMap(([id, t]) => (t.recent || []).filter(x => x.d >= from && x.d < to && !x.x).map(x => ({ ...x, id })));
  const hintRate = recent.length ? pct(recent.filter(x => x.h > 0).length, recent.length) : null;
  const sureWrong = recent.filter(x => x.f === 'sure'); const overconf = sureWrong.length >= 5 ? pct(sureWrong.filter(x => !x.c).length, sureWrong.length) : null;
  const housePts = (c.ledger || []).filter(x => x.d >= dk(from) && x.d < dk(to)).reduce((a, x) => a + (x.h || 0), 0);
  const coins = (c.ledger || []).filter(x => x.d >= dk(from) && x.d < dk(to) && x.c > 0).reduce((a, x) => a + x.c, 0);
  const below = L.belowList(c); const reachedLevel = Object.entries(c.model?.topics || {}).filter(([, t]) => t.reachedExpected >= from && t.reachedExpected < to && t.placement && t.placement.level < L.expectedLevel(c)).map(([id]) => id);
  const r = L.readinessModel(c); const gaps = L.gaps(c, { limit: 5 }); const next = L.recommend(c, 6).filter(x => x.kind !== 'diagnostic');
  const strongSubj = Object.entries(bySubject).filter(([, b]) => b.n >= 10).sort((a, b) => b[1].k / b[1].n - a[1].k / a[1].n);
  const voice = (c.houseVoice || []).filter(v => v.d >= from && v.d < to);
  const acc = pct(ok, log.length); const daysInPeriod = Math.max(1, Math.round((Math.min(to, now) - from) / DAY));
  const expectedDays = Math.round(daysInPeriod * ((c.planSettings?.daysPerWeek || 5) / 7));

  // ---------- what went well ----------
  const positives = [];
  if (mastered.length) positives.push(`Mastered ${plural(mastered.length, 'topic')}: ${mastered.map(id => TOPICS[id].title).join(', ')}. Each was confirmed by a no-hints mastery check.`);
  if (rStart != null && rEnd - rStart >= 2) positives.push(`Exam readiness rose from ${rStart}% to ${rEnd}% (predicted score ${toStd(rStart)} → ${toStd(rEnd)}).`);
  if (log.length && prevLog.length >= 20 && acc - prevAcc >= 3) positives.push(`Accuracy improved to ${acc}%, up from ${prevAcc}% last month.`);
  if (days.size >= Math.min(expectedDays, 16) && days.size >= 8) positives.push(`Great routine: learned on ${days.size} days this month.`);
  if (hwOnTime && !hwLate && !hwOverdue) positives.push(`Every homework handed in on time (${hwOnTime}).`); else if (hwOnTime) positives.push(`${plural(hwOnTime, 'homework')} handed in on time.`);
  if (fixed.length) positives.push(`Fixed ${plural(fixed.length, 'common mix-up')} with Pip's fix lessons (${[...new Set(fixed)].map(id => TOPICS[id].title).join(', ')}).`);
  if (reachedLevel.length) positives.push(`Caught up to the ${L.levelName(L.expectedLevel(c))} in ${reachedLevel.map(id => TOPICS[id].title).join(', ')}.`);
  if (strongSubj[0] && strongSubj[0][1].k / strongSubj[0][1].n >= 0.8) positives.push(`${SUBJECTS[strongSubj[0][0]].name} was a strength: ${pct(strongSubj[0][1].k, strongSubj[0][1].n)}% correct over ${strongSubj[0][1].n} questions.`);
  if (mocks.length) positives.push(`Completed ${plural(mocks.length, 'mock exam')}${mocks.length ? ` (best estimated score ${Math.max(...mocks.map(m => m.std))})` : ''}.`);
  if (hintRate != null && hintRate <= 10 && recent.length >= 30) positives.push(`Working independently: hints on only ${hintRate}% of questions.`);
  if (housePts >= 50) positives.push(`Earned ${housePts} house points for ${({ ember: 'Ember', tide: 'Tide', grove: 'Grove', summit: 'Summit' })[c.house] || 'their house'}.`);

  // ---------- concerns (flagged honestly, framed constructively) ----------
  const concerns = [];
  if (!log.length) concerns.push({ text: 'No learning recorded this month.', action: 'Agree a regular time for Studywise (even 30 minutes on 4–5 days a week makes a big difference).' });
  else if (days.size < Math.min(8, expectedDays)) concerns.push({ text: `Only ${plural(days.size, 'active day')} this month.`, action: `A short daily routine works better than long, occasional sessions. The plan is set for ${c.planSettings?.daysPerWeek || 5} days a week.` });
  if (log.length >= 20 && acc < 60) concerns.push({ text: `Accuracy was ${acc}%, so questions may feel hard at the moment.`, action: 'Encourage watching Pip\'s lesson before practising and using the step-by-step hints. Guided practice is already on the path.' });
  if (rStart != null && rEnd < rStart - 2) concerns.push({ text: `Exam readiness dipped from ${rStart}% to ${rEnd}%.`, action: 'This usually follows a quieter spell or new, harder topics. The plan has added reviews of recently mastered topics.' });
  if (hwOverdue || hwLate >= 2) concerns.push({ text: `${hwOverdue ? plural(hwOverdue, 'homework') + ' overdue' : ''}${hwOverdue && hwLate ? ' and ' : ''}${hwLate ? plural(hwLate, 'homework') + ' handed in late' : ''}.`, action: 'Homework is due by 7pm and can still be completed when late. A quick look at the homework diary together each evening helps.' });
  if (r.onTrack === false && r.neededPerWeek) concerns.push({ text: `At the current pace, the target score (${r.target}) may not be reached by ${r.goalLabel}.`, action: `Readiness needs to rise by about ${r.neededPerWeek} points a week. Adding one more study day a week would help.` });
  if (hintRate != null && hintRate >= 40 && recent.length >= 30) concerns.push({ text: `Hints were used on ${hintRate}% of questions.`, action: 'Hints are there to help, but trying first builds confidence. Praise attempts, even wrong ones.' });
  if (overconf != null && overconf >= 30) concerns.push({ text: `When “very sure”, answers were wrong ${overconf}% of the time.`, action: 'Encourage a quick check before moving on: rereading the question catches most of these.' });
  if (mis.filter(m => !m.fixed).length) concerns.push({ text: `Repeated mix-up${mis.filter(m => !m.fixed).length > 1 ? 's' : ''}: ${mis.filter(m => !m.fixed).slice(0, 3).map(m => `“${m.label}” (${TOPICS[m.topic].title})`).join('; ')}.`, action: 'A Pip fix lesson for each is first on the learning path.' });
  if (below.length) concerns.push({ text: `${plural(below.length, 'topic')} still below the ${L.levelName(L.expectedLevel(c))}: ${below.slice(0, 5).map(id => TOPICS[id].title).join(', ')}${below.length > 5 ? '…' : ''}.`, action: 'These are first in the plan. Each steps up automatically once answers at the higher level are reliable.' });
  if (voice.some(v => v.mood === 'sad' || (v.tags || []).includes('The race feels unfair'))) concerns.push({ text: 'Said they weren\'t enjoying the house race.', action: 'Have a chat about it. The race can be hidden from their dashboard in the Rewards tab.' });

  if (!concerns.length && gaps.length) concerns.push({ text: `Next area to strengthen: ${TOPICS[gaps[0].topic].title}${gaps[0].name ? ' (' + gaps[0].name + ')' : ''}.`, action: 'Nothing to worry about. It is simply the next step up, and it is already on the learning path.' });
  // ---------- focus for next month ----------
  const focus = next.slice(0, 4).map(x => ({ title: `${x.icon} ${x.verb}${x.title ? ': ' + x.title : ''}`, why: x.reason }));
  const subjects = pr.subjects.map(s => ({ id: s, name: SUBJECTS[s].name, n: bySubject[s]?.n || 0, acc: bySubject[s] ? pct(bySubject[s].k, bySubject[s].n) : null, mastery: r.bySubject[s] }));
  return {
    v: 1, key, month: monthName(key), partial, generatedAt: now, child: { id: c.id, name: c.name, year: c.year, exam: pr.name, house: c.house },
    stats: { questions: log.length, accuracy: acc, prevAccuracy: prevLog.length ? prevAcc : null, minutes: mins, activeDays: days.size, mastered: mastered.length, readinessStart: rStart, readinessEnd: rEnd ?? r.readiness, predicted: r.predictedStd, predictedRange: r.rangeText, target: r.target, goal: r.goalLabel, daysLeft: r.daysLeft, onTrack: r.onTrack, homeworkOnTime: hwOnTime, homeworkLate: hwLate, homeworkOverdue: hwOverdue, mocks: mocks.length, housePoints: housePts, coins, hintRate },
    subjects, positives, concerns, focus, masteredTopics: mastered.map(id => TOPICS[id].title), gaps: gaps.map(g => `${TOPICS[g.topic].title}${g.name ? ' (' + g.name + ')' : ''}`), ai: null
  };
}

/** Email-safe HTML (tables, inline styles), also shown on the parent dashboard. */
export function renderReportHTML(rep, { appUrl = '', parentName = '' } = {}) {
  const s = rep.stats; const C = { ink: '#18203A', muted: '#5A6482', line: '#DDE3F0', soft: '#F4F6FB', brand: '#3B5BDB', good: '#1D8F52', goodBg: '#E4F5EB', warn: '#A86A00', warnBg: '#FFF3D9' };
  const kpi = (v, l) => `<td style="padding:6px;width:25%"><div style="background:${C.soft};border-radius:12px;padding:12px;text-align:center"><div style="font-size:22px;font-weight:800;color:${C.ink}">${v}</div><div style="font-size:12px;color:${C.muted};font-weight:700">${l}</div></div></td>`;
  const list = (items, color, bg, icon) => items.map(x => `<tr><td style="padding:4px 0"><div style="background:${bg};border-left:4px solid ${color};border-radius:8px;padding:10px 12px;font-size:14px;color:${C.ink}">${icon} ${typeof x === 'string' ? esc(x) : `<b>${esc(x.text)}</b><br><span style="color:${C.muted}">What helps: ${esc(x.action)}</span>`}</div></td></tr>`).join('');
  const subj = rep.subjects.map(x => `<tr><td style="padding:6px 0;font-size:14px;color:${C.ink}">${esc(x.name)}</td><td style="padding:6px 0;font-size:14px;color:${C.muted};text-align:right">${x.n} questions${x.acc != null ? ` · ${x.acc}% correct` : ''}</td><td style="padding:6px 0 6px 12px;width:40%"><div style="background:${C.line};border-radius:99px;height:10px"><div style="background:${C.brand};border-radius:99px;height:10px;width:${Math.max(3, x.mastery)}%"></div></div></td><td style="padding:6px 0 6px 8px;font-size:13px;font-weight:800;color:${C.ink};text-align:right">${x.mastery}%</td></tr>`).join('');
  const change = s.readinessStart != null ? `${s.readinessStart}% → ${s.readinessEnd}%` : `${s.readinessEnd}%`;
  return `<div style="font-family:Nunito,Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;color:${C.ink};border:1px solid ${C.line};border-radius:16px;overflow:hidden">
  <div style="background:${C.brand};color:#ffffff;padding:20px 24px"><div style="font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.85">Studywise monthly report${rep.partial ? ' · month so far' : ''}</div><div style="font-size:24px;font-weight:800;margin-top:4px">${esc(rep.child.name)} · ${esc(rep.month)}</div><div style="font-size:14px;opacity:.9">Year ${rep.child.year} · ${esc(rep.child.exam)}</div></div>
  <div style="padding:20px 24px">
    ${parentName ? `<p style="font-size:15px;margin:0 0 12px">Dear ${esc(parentName.split(' ')[0])},</p>` : ''}
    <p style="font-size:15px;margin:0 0 14px;color:${C.ink}">Here's how ${esc(rep.child.name)} got on in ${esc(rep.month)}: what went well, what to keep an eye on, and the focus for next month.</p>
    <table role="presentation" style="width:100%;border-collapse:collapse"><tr>${kpi(s.questions, 'Questions')}${kpi(s.accuracy + '%', 'Accuracy')}${kpi(s.activeDays, 'Active days')}${kpi(s.mastered, 'Topics mastered')}</tr><tr>${kpi(change, 'Exam readiness')}${kpi(s.predictedRange || s.predicted, `Estimated score range (target ${s.target})`)}${kpi(s.minutes + 'm', 'Learning time')}${kpi(`${s.homeworkOnTime}/${s.homeworkOnTime + s.homeworkLate + s.homeworkOverdue}`, 'Homework on time')}</tr></table>
    ${rep.ai ? `<h2 style="font-size:17px;margin:20px 0 6px">🤖 Coach's summary</h2>${rep.ai.split(/\n+/).map(p => `<p style="font-size:14px;line-height:1.55;margin:6px 0">${esc(p)}</p>`).join('')}` : ''}
    <h2 style="font-size:17px;margin:20px 0 6px;color:${C.good}">🌟 What went well</h2><table role="presentation" style="width:100%">${rep.positives.length ? list(rep.positives, C.good, C.goodBg, '✓') : `<tr><td style="font-size:14px;color:${C.muted}">Not much activity to celebrate yet. Next month is a fresh start!</td></tr>`}</table>
    <h2 style="font-size:17px;margin:20px 0 6px;color:${C.warn}">🧭 Areas to work on</h2><table role="presentation" style="width:100%">${rep.concerns.length ? list(rep.concerns, C.warn, C.warnBg, '•') : `<tr><td style="font-size:14px;color:${C.muted}">No concerns this month. 🎉</td></tr>`}</table>
    <h2 style="font-size:17px;margin:20px 0 6px">📚 Subjects</h2><table role="presentation" style="width:100%;border-collapse:collapse">${subj}</table>
    <h2 style="font-size:17px;margin:20px 0 6px">🎯 Focus for next month</h2><table role="presentation" style="width:100%">${rep.focus.map(f => `<tr><td style="padding:4px 0;font-size:14px"><b>${esc(f.title)}</b><br><span style="color:${C.muted}">${esc(f.why)}</span></td></tr>`).join('')}</table>
    <p style="font-size:14px;margin:18px 0 0;color:${C.muted}">Goal: 11+ ready by ${esc(s.goal)}${s.daysLeft > 0 ? ` (${s.daysLeft} days to go)` : ''}. ${s.onTrack === true ? 'On track ✓' : s.onTrack === false ? 'Needs a push: see the areas above.' : ''}</p>
    ${appUrl ? `<p style="margin:20px 0 0"><a href="${esc(appUrl)}" style="background:${C.brand};color:#ffffff;text-decoration:none;font-weight:800;padding:12px 20px;border-radius:99px;display:inline-block">Open the full report</a></p>` : ''}
  </div>
  <div style="background:${C.soft};padding:12px 24px;font-size:12px;color:${C.muted}">Figures are Studywise estimates from ${esc(rep.child.name)}'s answers. You receive this on the 1st of each month; change it in Plan &amp; billing → Email settings.</div></div>`;
}
export const reportSubject = rep => `${rep.child.name}'s Studywise report for ${rep.month}`;
export function reportText(rep) {
  return [`${rep.child.name}: ${rep.month}`, `Questions ${rep.stats.questions}, accuracy ${rep.stats.accuracy}%, active days ${rep.stats.activeDays}, topics mastered ${rep.stats.mastered}.`, '', 'What went well:', ...rep.positives.map(x => '- ' + x), '', 'Areas to work on:', ...rep.concerns.map(x => `- ${x.text} What helps: ${x.action}`), '', 'Focus for next month:', ...rep.focus.map(f => `- ${f.title}: ${f.why}`)].join('\n');
}
