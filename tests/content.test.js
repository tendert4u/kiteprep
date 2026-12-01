// Content quality checks for the question banks: every item must be well-formed and have exactly one right answer.
// (Compound words and hidden words were also checked against an English word list when they were written.)
import assert from 'node:assert/strict';
import * as E from '../assets/js/data/bank-english.js';
import { PASSAGES } from '../assets/js/gen/english.js';
import { _VR_BANKS as V } from '../assets/js/gen/vr.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; };
const low = s => String(s).toLowerCase().trim();
const distinct = a => new Set(a.map(low)).size === a.length;

for (const [w, s, d, lv] of E.SYN) ok(d.length === 4 && distinct([s, ...d]) && !d.map(low).includes(low(w)) && [1, 2, 3].includes(lv), `synonym ${w}: 4 different traps, answer not repeated, level set`);
for (const [w, a, d, lv] of E.ANT) ok(d.length === 4 && distinct([a, ...d]) && [1, 2, 3].includes(lv), `antonym ${w}`);
for (const [w, wrong] of E.SPELL) ok(wrong.length === 3 && distinct([w, ...wrong]), `spelling ${w}: three different misspellings`);
for (const [s, a, d] of E.CLOZE) ok(s.includes('<u>____</u>') && d.length === 4 && distinct([a, ...d]), `cloze "${a}"`);
const TECH = ['simile', 'metaphor', 'personification', 'alliteration', 'onomatopoeia', 'hyperbole'];
for (const [s, t, why] of E.FIG) ok(TECH.includes(t) && why.length > 10, `figurative: ${s.slice(0, 30)}`);
ok(E.FIG.filter(f => f[1] === 'simile').every(f => /\b(like|as)\b/i.test(f[0])), 'every simile uses "like" or "as"');
ok(E.FIG.filter(f => f[1] === 'metaphor').every(f => !/\blike\b/i.test(f[0])), 'no metaphor uses "like"');
for (const [s, c] of E.WORDCLASS) ok(/<b>[^<]+<\/b>/.test(s) && ['noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction'].includes(c), `word class: ${s.slice(0, 30)}`);
for (const [p, a, d, why, sub] of E.PUNCT) ok(d.length === 3 && distinct([a, ...d]) && why && sub, `punctuation: ${a.slice(0, 30)}`);

// comprehension
ok(PASSAGES.length >= 12, `${PASSAGES.length} comprehension passages`);
ok(new Set(PASSAGES.map(p => p.genre)).size >= 5, 'passages cover at least 5 genres (fiction, non-fiction, poetry, history, letters…)');
ok([1, 2, 3].every(l => PASSAGES.some(p => p.level === l)), 'passages at every level');
for (const p of PASSAGES) for (const [q, a, d, why] of p.qs) ok(d.length === 3 && distinct([a, ...d]) && why && q.length > 5, `${p.title}: ${q.slice(0, 40)}`);
ok(PASSAGES.reduce((n, p) => n + p.qs.length, 0) >= 80, 'at least 80 comprehension questions');

// verbal reasoning
for (const [g1, g2, a, b, w] of V.COMPOUND) ok(g1.includes(a) && g2.includes(b) && a + b === w && distinct([...g1, ...g2]), `compound ${w}`);
for (const [s, w] of V.HW) {
  const ws = s.replace(/[.?!,']/g, '').split(' ').map(low); const hits = [];
  for (let i = 0; i < ws.length - 1; i++) { const j = ws[i] + ws[i + 1]; const at = j.indexOf(w); if (at > -1 && at < ws[i].length && at + w.length > ws[i].length) hits.push(i); }
  ok(hits.length === 1 && !ws.includes(w), `hidden word "${w}" crosses exactly one word boundary in "${s}"`);
}
for (const [a, b, c, d, ds] of V.ANALOGY) ok(ds.length === 4 && distinct([d, ...ds]), `analogy ${a}:${b}::${c}:${d}`);
for (const [three, two] of V.ODDTWO) ok(three.length === 3 && two.length === 2 && distinct([...three, ...two]), `odd two out: ${two.join(', ')}`);
console.log(`\n${passed} content checks passed`);
