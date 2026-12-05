// Weekly progress tests and monthly mocks: choosing the questions, recording results, and what they mean for the plan.
// Weekly test: 20 questions in 20 minutes, no hints: this week's topics (does the learning stick?), current gaps (are
// they closing?) and a few strong topics (are they staying strong?). Topics under 60% get extra practice next week;
// 85% and over count as strong. The monthly mock is a full practice paper on the Mocks page.
import { TOPICS } from './data/syllabus.js';

const DAY = 864e5;
export const WEEKLY = { questions: 20, minutes: 20, weak: 0.6, strong: 0.85 };

/** Questions for this week's test. gaps / strong: topic ids (weakest / strongest first) from the learner model. */
export function weeklyTopics(c, { gaps = [], strong = [] } = {}, now = Date.now()) {
  const ok = id => TOPICS[id] && !TOPICS[id].writing;
  const week = [...new Set((c.log || []).filter(l => l.d >= now - 7 * DAY).map(l => l.topic))].filter(ok);
  const pick = []; const add = (ids, n) => { for (const id of ids) { if (pick.filter(p => p.why === n.why).length >= n.max) break; if (ok(id) && !pick.some(p => p.topic === id)) pick.push({ topic: id, why: n.why }); } };
  add(week, { why: 'week', max: 4 }); add(gaps, { why: 'gap', max: 3 }); add(strong, { why: 'strong', max: 2 });
  if (pick.length < 4) add(Object.keys(c.model?.topics || {}), { why: 'review', max: 4 - pick.length });
  if (!pick.length) return [];
  // share out 20 questions: more for this week's topics and gaps
  const w = p => p.why === 'strong' ? 1 : 2; const total = pick.reduce((t, p) => t + w(p), 0); let left = WEEKLY.questions;
  return pick.map((p, i) => { const n = i === pick.length - 1 ? left : Math.max(1, Math.round(WEEKLY.questions * w(p) / total)); left -= n; return { ...p, n }; }).filter(p => p.n > 0);
}

/** Score a finished test by topic and keep it on the child's record (the last 60). Returns the record. */
export function recordTest(c, res, kind = 'weekly', now = Date.now()) {
  const topics = {}; for (const a of res.answers || []) { const id = a.q?.topic; if (!id) continue; const t = topics[id] ||= [0, 0]; t[0]++; if (a.correct) t[1]++; }
  const rec = { at: now, kind, n: res.total || (res.answers || []).length, correct: res.correct || 0, secs: Math.round(res.seconds || 0), topics };
  rec.pct = rec.n ? Math.round(rec.correct / rec.n * 100) : 0;
  (c.tests ||= []).push(rec); if (c.tests.length > 60) c.tests.splice(0, c.tests.length - 60);
  return rec;
}
/** Which topics in a test were weak (under 60%, at least 2 questions), fine, or strong (85%+). */
export function testSummary(rec) {
  const out = { weak: [], ok: [], strong: [] };
  for (const [id, [n, k]] of Object.entries(rec?.topics || {})) { const p = k / n; (n >= 2 && p < WEEKLY.weak ? out.weak : p >= WEEKLY.strong ? out.strong : out.ok).push({ id, n, k, pct: Math.round(p * 100) }); }
  out.weak.sort((a, b) => a.pct - b.pct); out.strong.sort((a, b) => b.pct - a.pct); return out;
}
/** Topics the latest weekly test (in the last 14 days) found weak: the plan gives them extra practice. */
export function lastWeak(c, now = Date.now()) {
  const t = (c.tests || []).filter(x => x.kind === 'weekly' && x.at >= now - 14 * DAY).at(-1);
  return new Set(t ? testSummary(t).weak.map(x => x.id) : []);
}
/** Weekly test and mock scores over time, oldest first, for the parent's progress chart. */
export function progressSeries(c) {
  const weekly = (c.tests || []).filter(x => x.kind === 'weekly').map(x => ({ at: x.at, pct: x.pct }));
  const mocks = (c.mocks || []).filter(m => m.at || m.date).map(m => ({ at: m.at || m.date, pct: m.pct ?? (m.total ? Math.round((m.correct || m.score || 0) / m.total * 100) : null), std: m.std ?? null })).filter(m => m.pct != null);
  return { weekly, mocks };
}
/** Did the child already do a mock in this calendar month? */
export const mockThisMonth = (c, date = new Date()) => (c.mocks || []).some(m => { const d = new Date(m.at || m.date || 0); return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth(); });
