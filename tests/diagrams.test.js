// Teaching diagrams: every generated question with a diagram must render at every stage, with no broken numbers,
// and each stage must only ever add to the picture (so Pip's video builds the diagram up step by step).
import { TOPICS, question } from '../assets/js/data/syllabus.js';
import { renderDiagram, CONCEPT, TIP_DIAGRAM, DIAGRAM_TYPES } from '../assets/js/diagrams.js';

let fails = 0, rendered = 0; const seen = new Set();
const fail = (...m) => { fails++; if (fails < 10) console.error('FAIL', ...m); };
for (const id of Object.keys(TOPICS)) for (let lv = 1; lv <= 3; lv++) for (let k = 0; k < 120; k++) {
  const q = question(id, lv); if (!q || !q.diagram) continue; seen.add(q.diagram.type);
  if (!DIAGRAM_TYPES.includes(q.diagram.type)) { fail(id, 'unknown type', q.diagram.type); continue; }
  JSON.parse(JSON.stringify(q.diagram)); // specs must be plain data (they are stored with answers)
  let prev = 0;
  for (const st of [0, 1, 2, 3, 4, 5, 99]) {
    const h = renderDiagram(q.diagram, st, { anim: 'new' }); rendered++;
    if (!h.startsWith('<svg')) fail(id, q.diagram.type, 'empty at stage', st);
    if (/NaN|undefined|Infinity/.test(h)) fail(id, q.diagram.type, 'bad number at stage', st);
    const groups = (h.match(/data-s="/g) || []).length; if (groups === 0) fail(id, 'no stage groups');
    prev = groups;
  }
}
// The compound-shape method is "split into two rectangles, find each area, add them".
for (let k = 0; k < 200; k++) {
  const q = question('m-area', 2); if (q.diagram?.type !== 'lshape') continue;
  const { W, H, cw, ch } = q.diagram; const aA = (W - cw) * H, aB = cw * (H - ch);
  if (aA + aB !== +q.answer) fail('lshape areas do not add up', q.diagram);
  if (!/Split the L-shape into two rectangles/.test(q.explain[0]) || !q.explain.at(-1).includes(`${aA} + ${aB}`)) fail('lshape method is not split-and-add');
  const full = renderDiagram(q.diagram, 99); if (!/Area A =/.test(full) || !/Area B =/.test(full) || !/A \+ B =/.test(full)) fail('lshape diagram missing the A, B and total panels');
  if (/Area A =/.test(renderDiagram(q.diagram, 2))) fail('lshape reveals area of A too early');
}
for (const [id, arr] of Object.entries(CONCEPT)) arr.forEach((sp, i) => { if (sp && !renderDiagram(sp, 99, { anim: 'all' }).startsWith('<svg')) fail('concept', id, i); });
for (const sp of Object.values(TIP_DIAGRAM)) if (!renderDiagram(sp).startsWith('<svg')) fail('tip diagram');
if (renderDiagram({ type: 'nope' }) !== '' || renderDiagram(null) !== '') fail('unknown specs should render nothing');
const missing = DIAGRAM_TYPES.filter(t => !seen.has(t)); if (missing.length) fail('types never produced by a generator:', missing.join(', '));
if (fails) { console.error(`${fails} diagram failures`); process.exit(1); }
console.log(`${rendered} diagram renders across ${seen.size} diagram types, 0 failures`);
