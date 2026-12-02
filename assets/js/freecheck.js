// Free readiness check (no account): 12 questions matched to the child's year group and target test, with difficulty that
// adapts per subject, then an honest snapshot with next steps. Pure functions, used by check.html, the server email and tests.
import { EXAMS, SUBJECTS } from './data/exams.js';

export const CHECK_LENGTH = 12;
/** Topics suitable for each year group (younger children never meet ratio, algebra or long passages). */
export const POOLS = {
  maths: { 3: ['m-place-value', 'm-calculation', 'm-measures', 'm-fractions'], 4: ['m-place-value', 'm-calculation', 'm-measures', 'm-fractions', 'm-problem-solving'],
    5: ['m-place-value', 'm-calculation', 'm-fractions', 'm-fdp', 'm-ratio', 'm-area', 'm-statistics', 'm-problem-solving', 'm-factors'], 6: ['m-calculation', 'm-fractions', 'm-fdp', 'm-ratio', 'm-algebra', 'm-area', 'm-geometry', 'm-problem-solving', 'm-factors'] },
  english: { 3: ['e-synonyms', 'e-spelling', 'e-cloze', 'e-grammar'], 4: ['e-synonyms', 'e-antonyms', 'e-spelling', 'e-cloze', 'e-grammar', 'e-punctuation'],
    5: ['e-synonyms', 'e-antonyms', 'e-cloze', 'e-punctuation', 'e-figurative', 'e-comprehension'], 6: ['e-synonyms', 'e-antonyms', 'e-cloze', 'e-figurative', 'e-comprehension', 'e-spelling'] },
  vr: { 3: ['v-compound', 'v-analogies', 'v-odd-two-out', 'v-letter-series'], 4: ['v-compound', 'v-analogies', 'v-hidden-words', 'v-letter-series', 'v-number-series', 'v-odd-two-out'],
    5: ['v-letter-codes', 'v-analogies', 'v-hidden-words', 'v-number-series', 'v-compound', 'v-logic'], 6: ['v-letter-codes', 'v-number-codes', 'v-analogies', 'v-hidden-words', 'v-letter-sums', 'v-logic'] },
  nvr: { 3: ['n-odd-one-out', 'n-series', 'n-reflection'], 4: ['n-odd-one-out', 'n-series', 'n-reflection', 'n-analogies'], 5: ['n-odd-one-out', 'n-series', 'n-analogies', 'n-rotation', 'n-matrices'], 6: ['n-series', 'n-analogies', 'n-rotation', 'n-matrices', 'n-codes'] }
};
/** SATs (Year 6) uses the SATs-format topics. */
const SATS_POOLS = { maths: ['m-arithmetic', 'm-fractions', 'm-fdp', 'm-ratio', 'm-problem-solving', 'm-statistics'], english: ['e-gps', 'e-spelling', 'e-comprehension', 'e-synonyms'] };
/** Starting difficulty: 1 = Years 3–4, 2 = Year 5, 3 = Year 6 / 11+ standard. */
export const START_LEVEL = { 3: 1, 4: 1, 5: 2, 6: 3 };
export const EXPECTED = { 3: 1, 4: 2, 5: 2, 6: 3 };
export const EXAM_CHOICES = ['universal', 'kent', 'bucks', 'gl', 'csse', 'sutton', 'fsce', 'iseb', 'independent', 'sats'];

export const subjectsFor = exam => (EXAMS[exam] || EXAMS.universal).subjects.filter(s => SUBJECTS[s]);

/** The order of subjects and topics for the whole check (difficulty is decided question by question). */
export function planCheck({ year, exam = 'universal', rnd = Math.random }) {
  const y = Math.min(6, Math.max(3, +year || 5)); const subs = subjectsFor(exam); const per = Math.floor(CHECK_LENGTH / subs.length);
  const pick = list => list.splice(Math.floor(rnd() * list.length), 1)[0];
  const plan = [];
  for (const s of subs) {
    const src = exam === 'sats' && SATS_POOLS[s] ? SATS_POOLS[s] : POOLS[s][y]; const pool = src.slice(); let comp = false;
    for (let i = 0; i < per; i++) {
      if (!pool.length) pool.push(...src.filter(t => t !== 'e-comprehension'));
      let t = pick(pool); if (t === 'e-comprehension') { if (comp) t = pick(pool) || 'e-cloze'; comp = true; } // at most one long passage
      plan.push({ subject: s, topic: t });
    }
  }
  // interleave subjects so the check feels varied, but keep each subject's own order
  const bySub = subs.map(s => plan.filter(p => p.subject === s)); const out = [];
  for (let i = 0; i < per; i++) for (const l of bySub) if (l[i]) out.push(l[i]);
  return { year: y, exam, items: out };
}
/** Next difficulty for a subject after an answer. */
export const nextLevel = (level, correct) => Math.max(1, Math.min(3, level + (correct ? 1 : -1)));

const BAND = {
  ahead: { key: 'ahead', label: 'Ahead of the standard', short: 'Ahead' },
  secure: { key: 'secure', label: 'Working at the standard', short: 'On track' },
  developing: { key: 'developing', label: 'Working towards the standard', short: 'Developing' },
  foundations: { key: 'foundations', label: 'Building the foundations', short: 'Foundations' }
};
/**
 * Score the answers. Each answer is { subject, topic, level, correct }. A subject's score weighs harder questions more,
 * compared with the expected level for the year group, so a Year 3 and a Year 6 child are each judged against their own year.
 */
export function scoreCheck({ year, exam, answers }) {
  const E = EXPECTED[year] || 2; const subs = subjectsFor(exam);
  const subjects = subs.map(s => {
    const a = answers.filter(x => x.subject === s); const correct = a.filter(x => x.correct).length;
    const pts = a.reduce((t, x) => t + (x.correct ? x.level / E : 0), 0) / Math.max(1, a.length); // 1.0 = every answer right at the year's level
    return subjectResult(s, correct, a.length, Math.round(pts * 100), [...new Set(a.filter(x => !x.correct).map(x => x.topic))]);
  });
  return overallResult(year, exam, subjects);
}
const bandOf = score => score >= 110 ? BAND.ahead : score >= 70 ? BAND.secure : score >= 30 ? BAND.developing : BAND.foundations;
const subjectResult = (s, correct, total, score, missed) => { const b = bandOf(score); return { subject: s, name: SUBJECTS[s].name, correct, total, score, band: b.key, label: b.label, short: b.short, missed }; };
function overallResult(year, exam, subjects) {
  const avg = subjects.reduce((t, x) => t + x.score, 0) / Math.max(1, subjects.length); const o = bandOf(avg);
  return { year, exam, examName: (EXAMS[exam] || EXAMS.universal).name, correct: subjects.reduce((t, x) => t + x.correct, 0), total: subjects.reduce((t, x) => t + x.total, 0), overall: o.key, overallLabel: o.label, subjects, at: Date.now() };
}
/** Rebuild a result from the numbers a browser sends (labels and wording are always recomputed, never taken from it). */
export function resultFromSummary(input, topicIds = null) {
  const year = +input?.year; if (![3, 4, 5, 6].includes(year)) return null; const exam = EXAM_CHOICES.includes(input.exam) ? input.exam : 'universal';
  const n = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(+v || 0)));
  const subjects = subjectsFor(exam).map(s => { const x = (Array.isArray(input.subjects) ? input.subjects : []).find(y => y && y.subject === s) || {}; const total = n(x.total, 0, CHECK_LENGTH), correct = n(x.correct, 0, total);
    const missed = (Array.isArray(x.missed) ? x.missed : []).map(String).filter(t => /^[a-z]-[a-z0-9-]{2,30}$/.test(t) && (!topicIds || topicIds.includes(t))).slice(0, 6);
    return subjectResult(s, correct, total, n(x.score, 0, 200), [...new Set(missed)]); });
  const r = overallResult(year, exam, subjects); return r.total ? r : null;
}

/** What a parent should do next, by year group and result. Written to be specific and calm, never alarming. */
export function nextSteps(r, now = new Date()) {
  const y = r.year; const weak = r.subjects.filter(s => s.band === 'developing' || s.band === 'foundations').map(s => s.name); const strong = r.subjects.filter(s => s.band === 'ahead' || s.band === 'secure').map(s => s.name);
  const list = (a) => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0];
  const out = [];
  if (r.exam === 'sats') {
    out.push('SATs are sat in May of Year 6. Short, regular practice of arithmetic and grammar terms makes the biggest difference.');
  } else if (y <= 4) {
    out.push(`In Year ${y} there's no rush: the 11+ is sat in September of Year 6. The best preparation now is daily reading, quick-fire times tables and a little reasoning practice each week.`);
    out.push('Verbal and non-verbal reasoning aren\'t taught in most schools, so 10–15 minutes a week of puzzles builds familiarity without pressure.');
  } else if (y === 5) {
    const m = now.getMonth(); out.push(m >= 8 || m <= 1 ? 'Year 5 is the main preparation year. Starting now leaves time to cover every topic calmly before the test in September of Year 6.' : 'The test is in September of Year 6, so the next few months matter most. Aim for 20–30 minutes on most days.');
    out.push('Most areas close 11+ registration in the summer of Year 5. Check your local authority\'s date now so it isn\'t missed.');
  } else {
    out.push('In Year 6 the focus is on timed practice in the exact format of your child\'s test, and on closing the specific gaps below.');
  }
  if (weak.length) out.push(`Start with ${list(weak)}: these gave the most trouble in the check.`);
  if (strong.length) out.push(`${list(strong)} ${strong.length > 1 ? 'look' : 'looks'} secure for Year ${y}, so keep ${strong.length > 1 ? 'them' : 'it'} ticking over with mixed practice.`);
  return out;
}
export { BAND };
