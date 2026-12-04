// 11+ English practice papers (independent-school style): an original passage with numbered lines,
// written comprehension, a short grammar and vocabulary section, and a choice of extended writing tasks.
// The answer booklet gives model answers, other acceptable points, marking guidance and writing mark bands.
import { shell, cover, writeLines, esc } from './lib.mjs';
import { TEXTS_A } from './english-texts-a.mjs';
import { TEXTS_B } from './english-texts-b.mjs';

export const NAME = 'English';
export const ANSWERS = 'Mark scheme and model answers';
const TEXTS = [...TEXTS_A, ...TEXTS_B];
const WIDTH = 74; // characters per printed passage line (lines are fixed so that line references are exact)
const strip = s => s.replace(/<[^>]+>/g, '');

/** Break the passage into numbered lines. Prose paragraphs are wrapped; poem lines are kept as written. */
function layout(t) {
  const out = []; // { html, plain, kind: 'line' | 'gap' | 'head', ind }
  for (const para of t.text.split(/\n\s*\n/)) {
    if (t.poem) { for (const l of para.split('\n')) out.push({ html: l, plain: strip(l), kind: 'line' }); out.push({ kind: 'gap' }); continue; }
    if (/^<b>[^<]+<\/b>$/.test(para.trim())) { out.push({ html: para.trim(), plain: strip(para), kind: 'head' }); continue; }
    let cur = [], len = 0, first = true;
    for (const w of para.replace(/\s+/g, ' ').trim().split(' ')) {
      const wl = strip(w).length, lim = WIDTH - (first ? 4 : 0);
      if (cur.length && len + 1 + wl > lim) { out.push({ html: cur.join(' '), plain: strip(cur.join(' ')), kind: 'line', ind: first }); cur = []; len = 0; first = false; }
      cur.push(w); len += (cur.length > 1 ? 1 : 0) + wl;
    }
    if (cur.length) out.push({ html: cur.join(' '), plain: strip(cur.join(' ')), kind: 'line', ind: first });
  }
  if (out.at(-1)?.kind === 'gap') out.pop();
  let n = 0; for (const l of out) if (l.kind === 'line') l.n = ++n;
  return out;
}

/** Turn {L:phrase} and {R:from|to} into real line numbers, checking each phrase is found (and unique for {L}). */
function resolver(lines, title) {
  const numbered = lines.filter(l => l.n);
  let text = '', starts = [];
  for (const l of numbered) { starts.push(text.length); text += l.plain + ' '; }
  const norm = s => s.replace(/\s+/g, ' ');
  const lineAt = off => { let i = 0; while (i + 1 < starts.length && starts[i + 1] <= off) i++; return numbered[i].n; };
  const find = (ph, from = 0) => { const i = text.indexOf(norm(ph), from); if (i < 0) throw new Error(`${title}: phrase not found: “${ph}”`); return i; };
  return s => s.replace(/\{L:([^}]+)\}/g, (_, ph) => { const i = find(ph); if (text.indexOf(norm(ph), i + 1) >= 0) throw new Error(`${title}: phrase not unique: “${ph}”`); return `line ${lineAt(i)}`; })
    .replace(/\{R:([^|}]+)\|([^}]+)\}/g, (_, a, b) => { const i = find(a), j = find(b, i); const x = lineAt(i), y = lineAt(j + norm(b).length - 1); return x === y ? `line ${x}` : `lines ${x}–${y}`; });
}

function passageHTML(t, lines) {
  const body = lines.map(l => l.kind === 'gap' ? '<div>&nbsp;</div>' : l.kind === 'head' ? `<div style="margin-top:1.5mm">${l.html}</div>` : `<div class="${l.n % 5 === 0 ? 'n' : ''}${l.ind ? ' ind' : ''}" data-n="${l.n}">${l.html}</div>`).join('');
  const gloss = t.gloss?.length ? `<div class="gloss" style="break-inside:avoid"><b>Glossary</b>${t.gloss.map(([w, m]) => `<div><b>${w}</b>: ${m}</div>`).join('')}</div>` : '';
  return `<section class="passage"><h2>${t.title}</h2><p class="lead">${t.lead}</p><div class="plines${t.poem ? ' poem' : ''}" style="line-height:1.55">${body}</div>${gloss}<p style="font-size:9pt;margin-top:3mm;color:#555">This ${t.kind.toLowerCase()} was written for KitePrep.</p></section>`;
}

const BANDS = `<table class="bands"><tr><th style="width:22%">Strand</th><th>What to look for</th><th style="width:30%">Marks</th></tr>
<tr><td><b>Composition and effect</b><br>(15 marks)</td><td>Ideas are imaginative or well informed and suit the task and reader. Writing is well organised: a clear opening, development and ending, with paragraphs that link. A consistent viewpoint and voice. For non-fiction, the features of the form are used (e.g. letter layout, headings, persuasive devices).</td><td>13–15: assured, original and controlled throughout<br>10–12: clear and engaging, mostly well organised<br>7–9: relevant with some development; some organisation<br>4–6: simple ideas, limited development<br>1–3: brief or unclear</td></tr>
<tr><td><b>Vocabulary and sentences</b><br>(5 marks)</td><td>Words chosen for effect and precision; a variety of sentence types and openings used deliberately (short sentences for impact, complex sentences to add detail).</td><td>5: ambitious and precise · 4: varied and well chosen · 3: some variety · 2: simple · 1: very limited</td></tr>
<tr><td><b>Spelling, punctuation and grammar</b><br>(5 marks)</td><td>Accurate spelling, including more ambitious words; full stops, commas, apostrophes and speech punctuation correct; consistent tense; Standard English.</td><td>5: almost always accurate, including ambitious punctuation · 4: mostly accurate · 3: generally accurate in simple writing · 2: frequent errors · 1: errors make meaning unclear</td></tr></table>`;

export function paper(no) {
  const t = TEXTS[no - 1]; const lines = layout(t); const L = resolver(lines, t.title);
  const qs = t.qs.map(q => ({ ...q, q: L(q.q) }));
  const mA = qs.reduce((s, q) => s + q.m, 0), mB = t.grammar.reduce((s, g) => s + g.m, 0), mC = 25, marks = mA + mB + mC;
  const count = qs.length + t.grammar.length + 1;

  const instr = [
    'Write your name and the date at the top of this page.',
    `This paper has three sections. <b>Section A</b>: Reading (${mA} marks). <b>Section B</b>: Grammar and vocabulary (${mB} marks). <b>Section C</b>: Writing (25 marks).`,
    'Spend about 10 minutes reading the passage carefully before you start. You may underline or make notes on it.',
    'Spend about 35 minutes on Sections A and B and about 30 minutes on Section C, including 5 minutes to plan and 5 minutes to check.',
    'Answer in full sentences where you can. When a question asks you to explain, use evidence (short quotations) from the passage.',
    'The number of marks for each question is shown in brackets. Use it to judge how much to write.',
  ];
  const secA = `<section class="sec"><h2>Section A: Reading</h2><p class="intro">Answer these questions about “${t.title}”. Line numbers are given to help you find the right part of the text.</p>${qs.map((q, i) => `<div class="q"><div class="qn">${i + 1}.</div><div class="qb"><span class="mk">[${q.m}]</span>${q.q}${writeLines(q.n)}</div></div>`).join('')}</section>`;
  const secB = `<section class="sec"><h2>Section B: Grammar and vocabulary</h2><p class="intro">Answer all the questions in this section.</p>${t.grammar.map((g, i) => `<div class="q"><div class="qn">${qs.length + i + 1}.</div><div class="qb"><span class="mk">[${g.m}]</span>${g.q}${writeLines(g.m > 1 ? 2 : 1)}</div></div>`).join('')}</section>`;
  const secC = `<section class="sec"><h2>Section C: Writing</h2><p class="intro">Choose <u>one</u> of the following tasks. You have about 30 minutes. [25 marks]</p>
    <div class="q"><div class="qn">${count}.</div><div class="qb"><p><b>Either</b></p><p style="margin-left:6mm">(a) ${t.write[0]}</p><p><b>Or</b></p><p style="margin-left:6mm">(b) ${t.write[1]}</p>
    <p style="margin-top:4mm"><i>You will be marked on your ideas and how you organise them, your choice of words and sentences, and your spelling, punctuation and grammar.</i></p>
    <p><b>Planning space</b> (this will not be marked)</p><div style="height:52mm;border:1px dashed #999;border-radius:2mm"></div></div></div>
    <div style="page-break-before:always"><p><b>Task chosen: (a) / (b)</b> &nbsp; <i>(circle one)</i></p>${writeLines(26)}</div><div style="page-break-before:always">${writeLines(28)}<div class="endnote">End of paper. Check your work.</div></div></section>`;
  const questions = shell(`KitePrep 11+ English Paper ${no}`, cover({ subject: 'English', no, minutes: 75, marks, count, instructions: instr, style: `Reading and writing · ${t.kind}` }) + passageHTML(t, lines) + secA + secB + secC);

  const item = (n, m, body, long) => `<div class="item${long ? ' long' : ''}"><div class="qn">${n}.</div><div><span class="m">${m} mark${m > 1 ? 's' : ''}</span>${body}</div></div>`;
  const ansA = qs.map((q, i) => {
    const model = q.a.startsWith('Model answer:') ? `<div class="model">${q.a}</div>` : `<span class="a"><span class="lab">Answer: </span>${q.a}</span>`;
    return item(i + 1, q.m, `<div style="font-size:10pt;color:#333;margin-bottom:1mm">${strip(q.q).replace(/\s+/g, ' ').slice(0, 170)}${strip(q.q).length > 170 ? '…' : ''}</div>${model}${q.pts?.length ? `<div style="margin-top:1mm"><b>Also accept:</b> ${q.pts.join('; ')}.</div>` : ''}${q.g ? `<div class="note"><b>Marking:</b> ${q.g}</div>` : ''}`, q.m >= 5);
  }).join('');
  const ansB = t.grammar.map((g, i) => item(qs.length + i + 1, g.m, `<span class="a"><span class="lab">Answer: </span>${g.a}</span><ol class="steps"><li>${g.why}</li></ol>`)).join('');
  const ansC = `<h2>Section C: Writing (25 marks)</h2><p>Read the whole piece once before marking. Mark positively: reward what the writer does well, then use the bands to settle on a mark for each strand. A best-fit judgement is more reliable than counting errors.</p>${BANDS}
    <h3 style="font-size:12.5pt;margin:5mm 0 1mm">Planning tips for this paper</h3><ul>${t.plan.map(p => `<li>${p}</li>`).join('')}</ul>
    <h3 style="font-size:12.5pt;margin:5mm 0 1mm">An example of a strong opening for task (a)</h3><div class="model">${t.exemplar}</div>
    <p style="font-size:10pt"><i>This is one possible opening written for KitePrep, not a full answer. Notice the precise vocabulary, the mix of sentence lengths and how quickly the problem is set up. Children should write in their own voice, not copy it.</i></p>`;
  const answers = shell(`KitePrep 11+ English Paper ${no} answers`, cover({ subject: 'English', no, kind: 'Mark scheme and model answers', marks, count, answers: true, instructions: [
    'For reading questions, the model answer shows the kind of response that gets full marks. Accept any answer that makes the same points in different words.',
    '“Also accept” lists other valid points. For longer questions, use the marking guidance to judge the level of the answer as a whole.',
    'Where a question asks for evidence, a short, relevant quotation is better than a long one. Explanation earns more marks than quotation alone.',
    `Total: ${marks} marks (Reading ${mA}, Grammar and vocabulary ${mB}, Writing 25). Scores are a guide to strengths and gaps only, not a prediction of any exam result.`,
  ] }) + `<section class="ab"><h2>Section A: Reading (${mA} marks)</h2>${ansA}<h2>Section B: Grammar and vocabulary (${mB} marks)</h2>${ansB}${ansC}</section>`);
  return { questions, answers, count, marks };
}
export { esc };
