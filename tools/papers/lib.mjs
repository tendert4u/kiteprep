// Shared building blocks for the KitePrep practice papers: a seeded random generator (so every paper is
// reproducible), small helpers, and the HTML templates for question booklets and answer booklets.
// The HTML is turned into A4 PDFs by build.mjs.

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = arr => arr[Math.floor(next() * arr.length)];
  const shuffle = arr => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const sample = (arr, n) => shuffle(arr).slice(0, n);
  return { next, R, pick, shuffle, sample };
}

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => a / gcd(a, b) * b;
export const fmt = n => (Number.isInteger(n) ? n.toLocaleString('en-GB') : String(+n.toFixed(4)));
export const money = p => `£${(p / 100).toFixed(2)}`; // p in pence
export const frac = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
export const mixed = (w, n, d) => `${w}${frac(n, d)}`;
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const LETTERS = 'ABCDE';

const BRAND = 'KitePrep';
const COPY = '© ABC Study Prep Ltd. Original KitePrep practice material. Not affiliated with any school or exam board.';
const KITE = `<svg viewBox="0 0 42 32" width="34" height="26" aria-hidden="true"><g transform="rotate(12 21 15)"><path d="M21 1L33 11L21 29L9 11Z" fill="#fff" stroke="#22304d" stroke-width="1.4"/><path d="M21 1L9 11H21Z" fill="#E8553A"/><path d="M21 1L33 11H21Z" fill="#FFC23D"/><path d="M9 11L21 29V11Z" fill="#0E9488"/><path d="M33 11L21 29V11Z" fill="#5B55D6"/></g></svg>`;

export const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&display=swap');
@page { size: A4; margin: 16mm 17mm 20mm 17mm; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: 'Bitstream Charter', 'Charter', 'DejaVu Serif', serif; font-size: 11.6pt; line-height: 1.42; color: #111; margin: 0; }
h1, h2, h3, .brand { font-family: 'Fredoka', 'DejaVu Sans', sans-serif; font-weight: 600; }
.cover { height: 257mm; display: flex; flex-direction: column; page-break-after: always; }
.cover .brand { display: flex; align-items: center; gap: 8px; font-size: 22pt; color: #22304d; }
.cover .band { margin: 24mm 0 10mm; border-top: 3px solid #3B5BDB; padding-top: 8mm; }
.cover .kind { font: 600 13pt 'Fredoka', sans-serif; color: #3B5BDB; letter-spacing: .06em; text-transform: uppercase; }
.cover h1 { font-size: 30pt; margin: 2mm 0 1mm; line-height: 1.1; }
.cover .sub { font-size: 14pt; color: #333; }
.cover .meta { display: flex; gap: 10mm; margin: 8mm 0; font-size: 12.5pt; }
.cover .meta b { display: block; font: 600 10pt 'Fredoka', sans-serif; color: #555; text-transform: uppercase; letter-spacing: .05em; }
.cover .name { margin: 4mm 0; font-size: 12.5pt; } .cover .name span { display: inline-block; width: 120mm; border-bottom: 1px dotted #000; }
.cover .instr { margin-top: 6mm; border: 1.2px solid #22304d; border-radius: 3mm; padding: 4mm 6mm; }
.cover .instr h3 { margin: 0 0 2mm; font-size: 12.5pt; } .cover .instr ul { margin: 0; padding-left: 5mm; } .cover .instr li { margin: 1.2mm 0; }
.cover .score { margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; font-size: 9pt; color: #555; }
.cover .score .box { border: 1.2px solid #000; width: 34mm; height: 18mm; padding: 1.5mm 2mm; font-size: 9pt; color: #000; display: flex; flex-direction: column; justify-content: space-between; }
.cover .score .box i { font-style: normal; text-align: right; font-size: 12pt; }
.sec { page-break-before: always; } .sec:first-of-type { page-break-before: auto; }
.sec > h2 { font-size: 16pt; margin: 0 0 1mm; } .sec > .intro { font-weight: bold; margin: 0 0 4mm; }
.q { page-break-inside: avoid; border-bottom: 1px solid #999; padding: 3.5mm 0 3mm; display: grid; grid-template-columns: 9mm 1fr; }
.q.split { page-break-inside: auto; } .q:last-child { border-bottom: 0; }
.qn { font-weight: bold; } .qb { min-width: 0; } .qb p { margin: 0 0 1.6mm; }
.part { display: grid; grid-template-columns: 8mm 1fr; margin-top: 2mm; page-break-inside: avoid; } .part > .pl { font-style: normal; }
.mk { float: right; font-size: 10pt; color: #333; margin-left: 4mm; }
.work { height: var(--h, 14mm); }
.ans { text-align: right; margin-top: 1mm; } .ans .dots { display: inline-block; min-width: 46mm; border-bottom: 1px dotted #000; height: 1.1em; vertical-align: bottom; }
.lines div { border-bottom: 1px dotted #555; height: 8.4mm; }
.fig { text-align: center; margin: 2mm 0; } .fig svg { max-width: 100%; }
.fr { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; font-size: .86em; line-height: 1.05; margin: 0 .15em; } .fr span:first-child { border-bottom: 1px solid currentColor; padding: 0 .12em; }
table.t { border-collapse: collapse; margin: 2mm auto; } table.t td, table.t th { border: 1px solid #000; padding: 1.4mm 3.5mm; text-align: center; min-width: 14mm; } table.t th { background: #e6e6e6; font-weight: normal; }
.boxes span { display: inline-block; border: 1px solid #000; min-width: 12mm; height: 8mm; vertical-align: middle; margin: 0 1mm; }
.endnote { text-align: center; font: 600 13pt 'Fredoka', sans-serif; margin-top: 6mm; }
/* multiple choice */
.mcq { page-break-inside: avoid; display: grid; grid-template-columns: 9mm 1fr; padding: 2.4mm 0; border-bottom: 1px solid #ccc; }
.opts { display: flex; flex-wrap: wrap; gap: 2mm 7mm; margin-top: 1.4mm; } .opts span b { font-family: 'Fredoka', sans-serif; margin-right: 1.6mm; }
.opts.pics { gap: 2mm 4mm; } .opts.pics span { display: inline-flex; flex-direction: column; align-items: center; } .opts.pics span b { margin: 0 0 .5mm; }
.ex { border: 1.2px dashed #3B5BDB; border-radius: 2.5mm; padding: 2.5mm 4mm; margin: 0 0 3mm; background: #f3f5ff; page-break-inside: avoid; } .ex b.t { font-family: 'Fredoka', sans-serif; color: #3B5BDB; }
.block { page-break-inside: avoid; } .block > h3 { font-size: 12.5pt; margin: 5mm 0 1.4mm; color: #22304d; } .block > .how { margin: 0 0 2mm; font-style: italic; }
.sheet { page-break-before: always; } .sheet h2 { font-size: 16pt; margin: 0 0 1mm; } .sheet .grid { columns: 4; column-gap: 6mm; margin-top: 4mm; font-family: 'DejaVu Sans', sans-serif; font-size: 9.6pt; }
.sheet .row { break-inside: avoid; display: flex; align-items: center; gap: 1.4mm; margin: 0 0 1.8mm; } .sheet .row b { width: 7mm; text-align: right; }
.sheet .row i { font-style: normal; display: inline-flex; width: 5.2mm; height: 5.2mm; border: 1px solid #000; border-radius: 1mm; align-items: center; justify-content: center; font-size: 7.6pt; }
/* passages */
.passage { page-break-before: always; } .passage h2 { font-size: 16pt; margin: 0 0 1mm; } .passage .lead { font-weight: bold; margin: 0 0 4mm; }
.plines { counter-reset: ln; font-size: 11.8pt; line-height: 1.62; } .plines div { position: relative; padding-left: 12mm; white-space: pre-wrap; min-height: 1.62em; }
.plines div.n::before { content: attr(data-n); position: absolute; left: 0; width: 8mm; text-align: right; font-size: 9pt; color: #444; top: .2em; }
.plines div.ind { text-indent: 7mm; } .plines.poem div { padding-left: 22mm; }
.gloss { font-size: 9.6pt; font-style: italic; margin-top: 4mm; } .gloss div { margin: .4mm 0; }
/* answer booklet */
.ab .item { page-break-inside: avoid; padding: 2.6mm 0 2.4mm; border-bottom: 1px solid #ddd; display: grid; grid-template-columns: 11mm 1fr; }
.ab .item.long { page-break-inside: auto; }
.ab .a { font-weight: bold; color: #0b5d3a; } .ab .a .lab { color: #111; font-weight: normal; }
.ab .steps { margin: 1mm 0 0; padding-left: 5mm; } .ab .steps li { margin: .6mm 0; }
.ab .note { font-size: 10pt; color: #6b3a00; margin-top: 1mm; } .ab .note b { color: #6b3a00; }
.ab .m { float: right; font-size: 9.6pt; color: #333; }
.ab h2 { font-size: 15pt; margin: 6mm 0 2mm; break-after: avoid; } .ab h2:first-child { margin-top: 0; }
.keytab { width: 100%; border-collapse: collapse; font-family: 'DejaVu Sans', sans-serif; font-size: 9.4pt; margin-bottom: 4mm; } .keytab td { border: 1px solid #bbb; padding: 1mm 1.6mm; text-align: center; } .keytab td:nth-child(odd) { background: #f1f1f1; font-weight: bold; }
.model { background: #f6f8f4; border-left: 3px solid #0b5d3a; padding: 2mm 3.5mm; margin: 1.2mm 0; }
.bands { border-collapse: collapse; width: 100%; font-size: 10pt; margin: 2mm 0; } .bands td, .bands th { border: 1px solid #999; padding: 1.4mm 2mm; vertical-align: top; text-align: left; } .bands th { background: #eee; }
`;

export function shell(title, body) {
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`;
}

/** Cover page for a question booklet or an answer booklet. */
export function cover({ subject, no, kind = 'Question booklet', minutes, marks, count, instructions, answers = false, style }) {
  const name = answers ? '' : `<div class="name">Name: <span></span></div><div class="name">Date: <span style="width:60mm"></span></div>`;
  return `<section class="cover">
  <div class="brand">${KITE}<span>${BRAND}</span></div>
  <div class="band"><div class="kind">${kind}</div><h1>11+ ${subject}</h1><div class="sub">Practice Paper ${no}${style ? ` · ${style}` : ''}</div></div>
  <div class="meta">${minutes ? `<div><b>Time allowed</b>${minutes} minutes</div>` : ''}${count ? `<div><b>Questions</b>${count}</div>` : ''}${marks ? `<div><b>Total marks</b>${marks}</div>` : ''}</div>
  ${name}
  <div class="instr"><h3>${answers ? 'How to use this booklet' : 'Instructions'}</h3><ul>${instructions.map(i => `<li>${i}</li>`).join('')}</ul></div>
  <div class="score"><span>${COPY}</span>${answers ? '' : `<span class="box">Score<i>/ ${marks}</i></span>`}</div>
</section>`;
}

export const footer = (label) => `<div style="width:100%;font-family:'DejaVu Sans',sans-serif;font-size:7.5px;color:#555;padding:0 17mm;display:flex;justify-content:space-between"><span>${esc(label)}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`;

export const answerLine = (label = 'Answer:', unit = '', pre = '') => `<div class="ans">${label} ${pre}<span class="dots"></span> ${unit}</div>`;
export const writeLines = n => `<div class="lines">${'<div></div>'.repeat(n)}</div>`;
export const work = mm => `<div class="work" style="--h:${mm}mm"></div>`;

/** A multiple-choice answer sheet with a box per option, for the back of a question booklet. */
export function answerSheet(title, n, letters = 'ABCDE') {
  let rows = '';
  for (let i = 1; i <= n; i++) rows += `<div class="row"><b>${i}</b>${letters.split('').map(l => `<i>${l}</i>`).join('')}</div>`;
  return `<section class="sheet"><h2>Answer sheet</h2><p>${esc(title)}. Mark your answer to each question with a clear line through one box, like this: <i style="font-style:normal;display:inline-block;width:5mm;height:5mm;border:1px solid #000;text-align:center;line-height:5mm;font-size:8pt;background:linear-gradient(to top right,transparent 46%,#000 47%,#000 53%,transparent 54%)">B</i>. If you change your mind, rub it out fully.</p><div class="grid">${rows}</div></section>`;
}

/** Quick answer key table: question number → letter. */
export function keyTable(answers, per = 10) {
  let html = '<table class="keytab">';
  for (let i = 0; i < answers.length; i += per) {
    html += '<tr>' + answers.slice(i, i + per).map((a, j) => `<td>${i + j + 1}</td><td>${a}</td>`).join('') + '</tr>';
  }
  return html + '</table>';
}
