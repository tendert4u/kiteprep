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

// spoken timer cues for timed work in the members' area: start, one minute left (once), time's up (once)
{ const said = []; const c = timerCues(600, t => said.push(t)); c.start(); for (let left = 600; left >= 0; left -= 0.5) c.tick(left); c.end(); c.end();
  ok(said.join('|') === [CUE.start, CUE.minute, CUE.end].join('|'), 'timed session: start, one minute left once, time up once');
  const short = []; const d = timerCues(60, t => short.push(t)); d.start(); for (let left = 60; left >= 0; left--) d.tick(left); d.end();
  ok(short.join('|') === [CUE.start, CUE.end].join('|'), 'no one-minute warning when the whole session is a minute or so'); }

console.log(`skills: ${passed} checks passed`);
