// Fuzz every generator: answers must be present in choices, explanations non-empty, no NaN/undefined text.
import { TOPICS, question } from '../assets/js/data/syllabus.js';
import { ckey } from '../assets/js/util.js';
let fails = 0, total = 0;
for (const id of Object.keys(TOPICS)) {
  if (TOPICS[id].writing) continue;
  for (let i = 0; i < 400; i++) {
    total++;
    let q;
    try { q = question(id, 1 + (i % 3)); } catch (e) { fails++; console.log('THROW', id, e.message); break; }
    const txt = JSON.stringify(q);
    const bad = [];
    if (/NaN|undefined|Infinity/.test(txt.replace(/"answerFig":\{[^}]*\}/, ''))) bad.push('NaN/undefined in text');
    if (!q.explain || !q.explain.length) bad.push('no explanation');
    if (q.choices) {
      if (!q.choices.includes(q.answer)) bad.push('answer not in choices');
      if (new Set(q.choices.map(ckey)).size !== q.choices.length) bad.push('duplicate choices');
      if (q.choices.length < 3) bad.push('too few choices: ' + q.choices.length);
    } else if (q.answer === '' || q.answer == null) bad.push('empty answer');
    if (bad.length) { fails++; if (fails < 25) console.log('FAIL', id, bad.join('; '), '\n   ', q.prompt.slice(0, 160), '| ans:', String(q.answer).slice(0, 60), q.choices ? '| ' + q.choices.map(c => c.slice(0, 30)).join(' / ') : ''); }
  }
}
console.log(`${total} questions generated across ${Object.keys(TOPICS).length} topics, ${fails} failures`);
process.exit(fails ? 1 : 0);
