// Free readiness check, vocabulary builder and public pages.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as FC from '../assets/js/freecheck.js';
import { WORDS, BANDS, wordsFor, bandForYear } from '../assets/js/data/words.js';
import { GAMES, related, similar, wordOfDay, dueCards, review, BOX_DAYS, WORD_COINS, WORD_DAILY_COINS } from '../assets/js/vocab.js';
import { capDaily } from '../assets/js/util.js';
import { TOPICS } from '../assets/js/data/syllabus.js';
import { makeQuestion, TYPES, LEVELS, award, COINS, DAILY_COINS } from '../assets/js/fractions.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

// ---- readiness check plan
for (const y of [3, 4, 5, 6]) {
  const p = FC.planCheck({ year: y, exam: 'universal', rnd });
  ok(p.items.length === 12 && ['maths', 'english', 'vr', 'nvr'].every(s => p.items.filter(i => i.subject === s).length === 3), `Year ${y}: 12 questions, 3 per subject`);
  ok(p.items.every(i => TOPICS[i.topic] && FC.POOLS[i.subject][y].includes(i.topic)), `Year ${y}: every topic is on that year's list`);
}
ok(Object.values(FC.POOLS).every(sub => !sub[3].some(t => ['m-ratio', 'm-algebra', 'e-comprehension', 'm-fdp', 'v-logic', 'n-matrices'].includes(t))), 'Year 3 never meets ratio, algebra, percentages, long passages or matrices');
ok(Array.from({ length: 200 }, () => FC.planCheck({ year: 6, exam: 'universal' })).every(p => p.items.filter(i => i.topic === 'e-comprehension').length <= 1), 'at most one long comprehension passage per check');
const cs = FC.planCheck({ year: 5, exam: 'csse', rnd }); ok(cs.items.length === 12 && cs.items.every(i => ['maths', 'english'].includes(i.subject)), 'English-and-maths tests (CSSE): 6 questions each');
const sats = FC.planCheck({ year: 6, exam: 'sats', rnd }); ok(sats.items.every(i => ['maths', 'english'].includes(i.subject)) && sats.items.some(i => i.topic === 'm-arithmetic' || i.topic === 'e-gps'), 'SATs check uses SATs-format topics');
ok(FC.subjectsFor('fsce').join() === 'english,maths,vr', 'FSCE: English, maths and verbal reasoning');
ok(FC.nextLevel(3, true) === 3 && FC.nextLevel(1, false) === 1 && FC.nextLevel(2, true) === 3, 'difficulty moves up after a right answer, down after a wrong one, within levels 1–3');

// ---- scoring is relative to the year group
const same = s => Array.from({ length: 3 }, () => ({ subject: s, topic: 'x', level: 1, correct: true }));
const ans = ['maths', 'english', 'vr', 'nvr'].flatMap(same);
const y3 = FC.scoreCheck({ year: 3, exam: 'universal', answers: ans }), y6 = FC.scoreCheck({ year: 6, exam: 'universal', answers: ans });
ok(y3.overall === 'secure' || y3.overall === 'ahead', 'all right at Year 3 level → on track (or ahead) for Year 3');
ok(y6.overall === 'developing', 'the same answers at the easiest level → working towards the standard in Year 6');
const mixed = FC.scoreCheck({ year: 5, exam: 'universal', answers: ans.map((a, i) => ({ ...a, level: 2, correct: i % 3 !== 0, topic: i % 3 ? 'm-area' : 'm-ratio' })) });
ok(mixed.correct === 8 && mixed.subjects[0].missed.includes('m-ratio') && mixed.subjects.every(s => s.total === 3), 'results list the topics that were missed');
const steps5 = FC.nextSteps({ ...mixed, subjects: mixed.subjects.map((s, i) => ({ ...s, band: i ? 'secure' : 'foundations' })) });
ok(steps5.some(s => /registration/.test(s)) && steps5.some(s => /Start with Maths/.test(s)), 'Year 5 next steps mention registration and the weakest subject');
ok(FC.nextSteps({ ...y3 }).some(s => /no rush/.test(s)), 'Year 3 advice is low-pressure');

// ---- the server rebuilds results from numbers only
const evil = FC.resultFromSummary({ year: 5, exam: 'kent', subjects: [{ subject: 'maths', correct: 99, total: 3, score: 9999, missed: ['m-ratio', '<script>', 'zz'] }, { subject: 'english', correct: 1, total: 3, score: 30, label: 'HACKED' }] }, Object.keys(TOPICS));
ok(evil && evil.subjects.find(s => s.subject === 'maths').correct === 3 && evil.subjects.find(s => s.subject === 'maths').score === 200 && evil.subjects.find(s => s.subject === 'maths').missed.join() === 'm-ratio', 'numbers are clamped and only real topic codes are kept');
ok(!JSON.stringify(evil).includes('HACKED') && evil.examName.startsWith('Kent'), 'labels are always recomputed, never taken from the browser');
ok(FC.resultFromSummary({ year: 9 }) === null && FC.resultFromSummary({ year: 5, subjects: [] }) === null, 'missing or impossible results are rejected');

// ---- word list
ok(WORDS.length >= 140 && new Set(WORDS.map(w => w.word)).size === WORDS.length, `${WORDS.length} words, no duplicates`);
ok(['y34', 'y5', 'y6'].every(b => wordsFor(b).length >= 45), 'at least 45 words for each year band');
ok(WORDS.every(w => w.def && w.ex && w.syn.length >= 1 && ['adjective', 'verb', 'noun'].includes(w.cls) && !w.syn.includes(w.word) && w.ant !== w.word), 'every word has a class, meaning, example and synonyms');
ok(WORDS.every(w => w.ex.toLowerCase().includes(w.word.split(' ')[0].slice(0, 4))), 'every example sentence uses its word');
ok(bandForYear(3) === 'y34' && bandForYear(4) === 'y34' && bandForYear(5) === 'y5' && bandForYear(6) === 'y6', 'year groups map to word bands');
ok(wordOfDay('y5', new Date(2026, 11, 3)).word === wordOfDay('y5', new Date(2026, 11, 3)).word && wordOfDay('y5', new Date(2026, 11, 3)).word !== wordOfDay('y5', new Date(2026, 11, 4)).word, 'word of the day is the same all day and changes daily');

// ---- games never have two right answers
const byWord = Object.fromEntries(WORDS.map(w => [w.word, w]));
const synOwner = s => WORDS.filter(w => w.syn.includes(s) || w.word === s);
for (const band of ['y34', 'y5', 'y6']) {
  const L = wordsFor(band); let n = 0, bad = [];
  for (let k = 0; k < 300; k++) for (const [g, G] of Object.entries(GAMES)) {
    const t = L[k % L.length]; const q = G.make(t, L); if (!q) continue; n++;
    if (q.typed) { if (!new RegExp(`\\b${t.word}\\b`, 'i').test(t.ex)) bad.push(`${g}:${t.word}`); continue; }
    if (new Set(q.options).size !== q.options.length || !q.options.includes(q.answer)) bad.push(`${g}:${t.word}:options`);
    for (const o of q.options.filter(x => x !== q.answer)) {
      if (g === 'meaning' && similar(t, byWord[o])) bad.push(`meaning:${t.word}≈${o}`);
      if (g === 'synonym' && o !== t.ant && synOwner(o).some(u => similar(t, u))) bad.push(`synonym:${t.word}≈${o}`);
      if (g === 'opposite' && !t.syn.includes(o) && o === t.ant) bad.push(`opposite:${t.word}`);
    }
  }
  ok(n > 500 && bad.length === 0, `${band}: ${n} game questions, none with a second plausible answer${bad.length ? ' — ' + bad.slice(0, 5).join(', ') : ''}`);
}
ok(related(byWord.drowsy, byWord.weary) && related(byWord.anxious, byWord.nervous) && !related(byWord.ancient, byWord.journey), 'near-synonyms are recognised (drowsy/weary, anxious/nervous)');

// ---- flash cards
const boxes = {}; const now = Date.UTC(2026, 11, 1);
review(boxes, 'brave', true, now); review(boxes, 'brave', true, now); ok(boxes.brave.box === 2 && boxes.brave.due === now + BOX_DAYS[1] * 864e5, 'a known card moves up a box and comes back later');
review(boxes, 'brave', false, now); ok(boxes.brave.box === 1 && boxes.brave.due === now, 'a missed card goes back to box 1');
const L = wordsFor('y34'); const b2 = { [L[0].word]: { box: 3, due: now + 5 * 864e5 }, [L[1].word]: { box: 1, due: now - 1 } };
const deck = dueCards(L, b2, now); ok(deck.length === 10 && deck[0].word === L[1].word && !deck.some(w => w.word === L[0].word), 'due cards first, cards not yet due are left out');

// ---- public pages
for (const f of ['check.html', 'try.html', 'guides/index.html', 'guides/what-is-the-11-plus.html', 'guides/exams.html', 'guides/key-dates.html', 'guides/schools.html', 'guides/sats.html', 'guides/11-plus-by-year.html', 'guides/help-at-home.html']) {
  const h = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  ok(h.startsWith('<!doctype html>') && /<title>[^<]{10,}<\/title>/.test(h) && /<meta name="description" content="[^"]{40,}"/.test(h) && h.includes('privacy.html') && (h.match(/<h1/g) || []).length === 1, `${f}: complete page with title, description, one heading and legal links`);
}

// ---- Fraction Arcade: every generated question is well formed and its answer is right
{
  const g = (a, b) => b ? g(b, a % b) : a; let bad = [];
  for (const diff of Object.keys(LEVELS)) for (const type of Object.keys(TYPES)) for (let i = 0; i < 400; i++) {
    const q = makeQuestion(type, diff), fail = m => bad.push(`${type}/${diff}: ${m} ${JSON.stringify(q)}`);
    if (type === 'build' && !(q.num >= 1 && q.num <= q.den)) fail('shade count');
    if (type === 'numberline' && !(q.num >= 1 && q.num < q.den)) fail('point not between 0 and 1');
    if (type === 'compare') { const a = q.n1 * q.d2, b = q.n2 * q.d1; if (q.answer !== (a === b ? '=' : a > b ? '>' : '<') || q.n1 < 1 || q.n2 < 1 || q.n1 >= q.d1 || q.n2 >= q.d2) fail('compare'); }
    if (type === 'equivalent') { const right = q.options.filter(o => o.n * q.td === q.tn * o.d); if (q.options.length !== 4 || right.length !== 1 || !right[0].correct || new Set(q.options.map(o => o.n + '/' + o.d)).size !== 4) fail('options'); }
    if (type === 'addsub') { const v = q.op === '+' ? q.n1 / q.d1 + q.n2 / q.d2 : q.n1 / q.d1 - q.n2 / q.d2; if (Math.abs(v - q.an / q.ad) > 1e-9 || q.an <= 0 || g(q.an, q.ad) !== 1 || (q.op === '+' && v > 1 + 1e-9)) fail('sum'); if (diff === 'easy' && q.d1 !== q.d2) fail('easy should share a denominator'); }
  }
  ok(!bad.length, 'Fraction Arcade: 6,000 generated questions all have one right answer, in lowest terms' + (bad.length ? '\n' + bad.slice(0, 3).join('\n') : ''));
}
{
  const t = {}; const got = d => award(t, '2026-12-03', d).coins;
  ok(got('easy') === 1 && got('medium') === 2 && got('hard') === 3 && COINS.hard > COINS.medium && COINS.medium > COINS.easy, 'Fraction Arcade: harder levels earn more coins');
  got('easy'); while (got('hard')); // 7 so far, then 3s until a 2 tips it to the limit until the day's limit stops the coins
  ok(t.n === DAILY_COINS && award(t, '2026-12-03', 'easy').coins === 0, `Fraction Arcade: coins stop at ${DAILY_COINS} a day, even on the last answer that tips over`);
  t.told = true; ok(award(t, '2026-12-04', 'medium').coins === 2 && t.n === 2 && !t.told, 'Fraction Arcade: the limit resets the next day');
}
{
  const t = {}, day = '2026-12-03', rounds = [10, 10, 8, 10, 10].map(n => capDaily(t, day, n, WORD_DAILY_COINS).coins);
  ok(rounds.join() === '10,10,8,2,0' && t.n === WORD_DAILY_COINS, `Word games: 1 coin a word, up to ${WORD_DAILY_COINS} a day (a round that tips over pays only what's left)`);
  ok(capDaily(t, '2026-12-04', 10, WORD_DAILY_COINS).coins === 10, 'Word games: the limit resets the next day');
  ok(WORD_COINS.y34 < WORD_COINS.y5 && WORD_COINS.y5 < WORD_COINS.y6 && Object.keys(WORD_COINS).join() === Object.keys(BANDS).join(), 'Word games: harder word levels earn more coins, for every level');
}
const links = ['check.html', 'try.html', 'guides/index.html'].flatMap(f => [...readFileSync(new URL('../' + f, import.meta.url), 'utf8').matchAll(/href="((?:\.\.\/)?[a-z0-9-/]+\.html)/g)].map(m => [f, m[1]]));
ok(links.every(([f, h]) => existsSync(new URL((f.startsWith('guides/') ? '../guides/' : '../') + h, import.meta.url))), 'no broken internal links on the new pages');
{ const { INDEPENDENCE } = await import('../assets/js/brand.js');
  const pages = ['index.html', 'check.html', 'try.html', 'privacy.html', 'terms.html', 'guides/index.html', 'guides/what-is-the-11-plus.html', 'guides/exams.html', 'guides/schools.html', 'guides/key-dates.html', 'guides/sats.html', 'guides/help-at-home.html', 'guides/11-plus-by-year.html'];
  const missing = pages.filter(f => !readFileSync(new URL('../' + f, import.meta.url), 'utf8').includes(INDEPENDENCE));
  ok(/CSSE/.test(INDEPENDENCE) && !missing.length, 'every public page says KitePrep is independent of CSSE and the other exam bodies' + (missing.length ? ' (missing: ' + missing + ')' : ''));
  ok(pages.filter(f => f.startsWith('guides/')).every(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').includes('g-indep')), 'each guide also carries the statement in the article'); }
console.log(`\n${passed} free-tools checks passed`);
