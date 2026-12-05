// Skills Studio engine: assessments vary by seed, every answer key marks itself correct,
// timings match the published overview, and the report maths (age adjustment, bands, range, plan) holds together.
import assert from 'node:assert/strict';
import * as S from '../assets/js/skills.js';
import { timerCues, CUE } from '../assets/js/cues.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; };
const low = s => String(s).toLowerCase().trim();

for (const subject of ['maths', 'english']) for (const year of [3, 4, 5]) {
  const o = S.overview(subject, year); const prompts = new Set();
  for (let seed = 1; seed <= 150; seed++) {
    const A = S.buildAssessment({ subject, year, seed });
    if (seed === 1) {
      ok(A.total === o.questions && A.seconds === o.seconds && A.sections.length === o.parts, `${subject} Y${year}: assessment matches overview`);
      ok(JSON.stringify(S.buildAssessment({ subject, year, seed })) === JSON.stringify(A), `${subject} Y${year}: same seed rebuilds the same check`);
    }
    prompts.add(A.sections.flatMap(s => s.questions.map(q => q.prompt)).join('|'));
    const ids = new Set();
    for (const s of A.sections) {
      ok(s.seconds > 0 && s.questions.length > 0, `${subject} Y${year} ${s.key}: has time and questions`);
      for (const q of s.questions) {
        ids.add(q.id);
        ok(S.markQuestion(q, q.answer).status === 'correct', `${subject} Y${year} seed ${seed} ${q.id}: answer key marks correct`);
        ok(S.markQuestion(q, '').status === 'blank', `${q.id}: blank is blank`);
        ok(S.SKILLS[q.skill], `${q.id}: skill ${q.skill} is described`);
        if (q.kind === 'choice') {
          ok(q.choices.length >= 3 && new Set(q.choices).size === q.choices.length, `${q.id}: choices are distinct`);
          ok(q.choices.filter(c => c === q.answer).length === 1, `${q.id}: exactly one right choice`);
          const wrong = q.choices.find(c => c !== q.answer);
          ok(S.markQuestion(q, wrong).status === 'incorrect', `${q.id}: a wrong choice marks incorrect`);
        }
      }
    }
    ok(ids.size === A.total, `${subject} Y${year} seed ${seed}: question ids are unique`);
  }
  ok(prompts.size >= 145, `${subject} Y${year}: questions change between attempts (${prompts.size}/150 different)`);
}

// age adjustment and bands
ok(S.ageAdjustment(9) === -3 && S.ageAdjustment(8) === 3 && S.ageAdjustment(null) === 0, 'age adjustment: September oldest, August youngest, none when unknown');
ok(S.MONTHS.length === 12, 'twelve months listed');
ok(S.bandFor(95).key === 'secure' && S.bandFor(80).key === 'good' && S.bandFor(65).key === 'building' && S.bandFor(20).key === 'first', 'bands by adjusted score');

// a full analysis
const A = S.buildAssessment({ subject: 'maths', year: 5, seed: 42 });
const all = Object.fromEntries(A.sections.flatMap(s => s.questions.map(q => [q.id, q.answer])));
const timing = Object.fromEntries(A.sections.map(s => [s.key, { used: s.seconds - 10, timedOut: false }]));
const full = S.analyse({ assessment: A, responses: all, timing, birthMonth: 7 });
ok(full.correct === A.total && full.raw === 100 && full.adjusted === 100 && full.gaps.length === 0, 'all correct: 100%, capped after age adjustment, no gaps');
ok(full.plan.days.length === 10, 'plan has ten days');

const none = S.analyse({ assessment: A, responses: {}, timing: Object.fromEntries(A.sections.map(s => [s.key, { used: s.seconds, timedOut: true }])), birthMonth: 9 });
ok(none.correct === 0 && none.adjusted === 0 && none.band.key === 'first', 'nothing answered: 0%, never below zero');
ok(none.gaps.every(g => g.type === 'unreached'), 'nothing reached in time: gaps say so rather than guessing the cause');
const stopped = S.analyse({ assessment: A, responses: {}, timing: Object.fromEntries(A.sections.map(s => [s.key, { used: 0, timedOut: false, ended: true }])) });
ok(stopped.gaps.every(g => g.type === 'unreached') && stopped.sections.every(s => s.ended), 'check ended early: unanswered skills are "not reached", not blamed on speed or understanding');

const half = Object.fromEntries(Object.entries(all).filter((_, i) => i % 2));
const mid = S.analyse({ assessment: A, responses: half, timing, birthMonth: 11 });
ok(mid.adjustment === -2 && mid.adjusted === Math.max(0, mid.raw - 2), 'November birthday: 2 points off');
ok(mid.range[0] <= mid.adjusted && mid.range[1] >= mid.adjusted && mid.range[1] - mid.range[0] >= 6, 'range surrounds the adjusted score');
ok(mid.plan.days.length === 10 && mid.plan.focus.length >= 1, 'plan focuses on the gaps');
ok(mid.sections.every(s => s.correct <= s.total && s.attempted >= s.correct), 'section counts are consistent');

// KS2 SATs standard check: separate from the 11+ check, Years 3 to 6, ranges on the 80–120 scale
{ const { numValue } = await import('../assets/js/sats-check.js');
  for (const [g, v] of [['1 3/4', 1.75], ['7/4', 1.75], ['14/8', 1.75], ['1.75', 1.75], ['−5', -5], ['-5°C', -5], ['£4.90', 4.9], ['12,345', 12345], ['0.347', .347]]) ok(Math.abs(numValue(g) - v) < 1e-9, `SATs answers: "${g}" reads as ${v}`);
  ok(Number.isNaN(numValue('abc')) && Number.isNaN(numValue('3/0')), 'SATs answers: nonsense is not a number');
  ok(S.buildAssessment({ subject: 'maths', year: 4, seed: 'x', standard: 'sats' }).year === 4, 'KS2 check: built for the chosen year');
  for (const y of [2, 7]) assert.throws(() => S.buildAssessment({ subject: 'maths', year: y, seed: 'x', standard: 'sats' }), undefined, `KS2 check: no Year ${y}`);
  ok(S.overview('maths', 3, 'sats').questions < S.overview('maths', 6, 'sats').questions && S.overview('english', 3, 'sats').seconds < S.overview('english', 6, 'sats').seconds, 'KS2 check: shorter for younger children');
  for (const year of [3, 4, 5, 6]) for (const subject of ['maths', 'english']) { const o = S.overview(subject, year, 'sats'); const prompts = new Set();
    for (let seed = 1; seed <= 200; seed++) { const A = S.buildAssessment({ subject, year, seed: 'k' + seed, standard: 'sats' }); prompts.add(A.sections.flatMap(s => s.questions.map(q => q.prompt)).join('|'));
      if (seed === 1) ok(A.standard === 'sats' && A.total === o.questions && A.seconds === o.seconds && A.year === year && JSON.stringify(S.buildAssessment({ subject, year, seed: 'k1', standard: 'sats' })) === JSON.stringify(A), `KS2 Y${year} ${subject}: matches overview and rebuilds from its seed`);
      const all = {};
      for (const s of A.sections) for (const q of s.questions) { all[q.id] = q.answer;
        ok(S.SKILLS[q.skill] && S.markQuestion(q, q.answer).status === 'correct' && !/NaN|undefined|Infinity/.test(q.prompt + q.answer + q.explain), `SATs ${subject} ${seed} ${q.id}: described skill, answer marks itself correct, clean text`);
        if (q.kind === 'choice') ok(new Set(q.choices).size === q.choices.length && q.choices.length >= 3 && q.choices.includes(q.answer), `SATs ${q.id}: distinct choices`);
        ok(!q.num || numValue(q.answer) >= 0 || /°C/.test(q.prompt), `KS2 ${q.id}: no negative answers outside temperatures`);
        if (q.num && q.answer.includes('/')) { const [w, fr] = q.answer.includes(' ') ? q.answer.split(' ') : ['0', q.answer]; const [n, d] = fr.split('/').map(Number);
          ok(S.markQuestion(q, `${+w * d + n}/${d}`).status === 'correct' && S.markQuestion(q, `${(+w * d + n) * 2}/${d * 2}`).status === 'correct', `SATs ${q.id}: improper and equivalent fractions accepted`); } }
      const full = S.analyse({ assessment: A, responses: all, birthMonth: 8 });
      ok(full.adjustment === 0 && full.sats.every(x => x.lo >= 110 && x.hi <= 120 && x.outcome === 'high'), `SATs ${subject}: full marks is in the high range, with no age adjustment`); }
    ok(prompts.size >= 190, `KS2 Y${year} ${subject}: new questions each time (${prompts.size} of 200 different)`); }
  const A = S.buildAssessment({ subject: 'english', year: 6, seed: 'r', standard: 'sats' });
  const none = S.analyse({ assessment: A, responses: {} });
  ok(none.sats.length === 2 && none.sats.every(x => x.hi < 100 && x.outcome === 'towards' && x.est === 79), 'SATs: nothing answered is "below 80", working towards');
  const half = {}; let k = 0; for (const s of A.sections) for (const q of s.questions) if (k++ % 2) half[q.id] = q.answer;
  const mid = S.analyse({ assessment: A, responses: half });
  ok(mid.sats.every(x => x.lo < 100 && x.hi >= 100 && x.outcome === 'close'), 'SATs: about half the marks spans 100, the expected standard');
  ok(mid.sats.find(x => x.key === 'reading').hi - mid.sats.find(x => x.key === 'reading').lo > mid.sats.find(x => x.key === 'gps').hi - mid.sats.find(x => x.key === 'gps').lo, 'SATs: fewer questions give a wider range');
  ok(/SATs standard/.test(mid.plan.days[9].items[0]) && /over time/.test(mid.plan.recheck), 'SATs: the plan points back to the SATs check and builds the picture over time');
  const M = S.buildAssessment({ subject: 'maths', year: 6, seed: 'm', standard: 'sats' }); const m = S.analyse({ assessment: M, responses: {} });
  ok(m.sats.length === 1 && m.sats[0].key === 'maths' && m.sats[0].questions === M.total, 'SATs maths: one estimate from both sections'); }

// spoken timer cues for timed work in the members' area: start, one minute left (once), time's up (once)
{ const said = []; const c = timerCues(600, t => said.push(t)); c.start(); for (let left = 600; left >= 0; left -= 0.5) c.tick(left); c.end(); c.end();
  ok(said.join('|') === [CUE.start, CUE.minute, CUE.end].join('|'), 'timed session: start, one minute left once, time up once');
  const short = []; const d = timerCues(60, t => short.push(t)); d.start(); for (let left = 60; left >= 0; left--) d.tick(left); d.end();
  ok(short.join('|') === [CUE.start, CUE.end].join('|'), 'no one-minute warning when the whole session is a minute or so'); }

// --- Version 2: more questions, challenge questions, and a plan that covers every skill tested
{
  const OLD = { maths: { 3: 37, 4: 36, 5: 56 }, english: { 3: 21, 4: 21, 5: 21 } };
  for (const subject of ['maths', 'english']) for (const year of [3, 4, 5]) {
    const v1 = S.buildAssessment({ subject, year, seed: 'old', v: 1 }), v2 = S.buildAssessment({ subject, year, seed: 'new' });
    ok(v1.total === OLD[subject][year] && !v1.v && !v1.sections.some(s => s.questions.some(q => q.challenge)), `${subject} Y${year}: a report saved before version 2 rebuilds with its original questions`);
    ok(v2.v === 2 && v2.total > v1.total + 5, `${subject} Y${year}: version 2 has more questions (${v2.total})`);
    const written = v2.sections.filter(s => !['facts', 'divfacts', 'reading'].includes(s.key));
    ok(written.every(s => s.questions.some(q => q.challenge)) && written.every(s => { const i = s.questions.findIndex(q => q.challenge); return s.questions.slice(i).every(q => q.challenge); }), `${subject} Y${year}: every written section ends with challenge questions`);
  }
  // a skill with every core question right but the challenge questions wrong is not called a strength
  const A = S.buildAssessment({ subject: 'maths', year: 5, seed: 'deep' }); const qs = A.sections.flatMap(s => s.questions);
  const coreOnly = Object.fromEntries(qs.filter(q => !q.challenge).map(q => [q.id, q.answer]));
  const r = S.analyse({ assessment: A, responses: coreOnly });
  ok(r.challenge.total === qs.filter(q => q.challenge).length && r.challenge.correct === 0, 'challenge questions are counted separately');
  ok(!r.strengths.some(k => k.chTotal) && r.depth.length && r.depth.every(k => k.corePct === 100 && k.status === 'depth'), 'easy questions alone never make a skill a strength: it shows as "basics secure, go deeper"');
  ok(r.insights.some(x => /challenge questions/.test(x)), 'the report says when the basics are right but the challenge questions are not');
  const all = Object.fromEntries(qs.map(q => [q.id, q.answer])); const full = S.analyse({ assessment: A, responses: all });
  ok(full.strengths.length === full.skills.filter(k => k.total >= 2).length && !full.depth.length, 'with the challenge questions right too, the skills are strengths');
  for (const x of [r, full]) {
    ok(x.skills.every(k => x.plan.coverage[k.key]?.days.length), 'the plan includes every skill tested, strong ones too, each on at least one day');
    ok(x.plan.days.filter(d => d.day % 5).every(d => d.items.length >= 3 && d.minutes <= 30), 'plan days stay short (30 minutes at most)');
  }
  ok(full.plan.days.some(d => d.items.some(i => i.startsWith('Keep it strong'))), 'strong skills get “keep it strong” stretch activities');
  ok(Object.values(S.SKILLS).filter(k => !k.key && k.area).length === 0 || Object.entries(S.SKILLS).filter(([k]) => !k.startsWith('sats') && !k.startsWith('gps')).every(([, s]) => s.stretch || !['maths', 'english'].includes(s.area)), 'every foundation skill has a stretch activity');
}

console.log(`skills: ${passed} checks passed`);
