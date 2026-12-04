// 11+ Non-Verbal Reasoning practice papers (multiple choice, A–E). 40 questions in 40 minutes: eight question
// types, five of each, each introduced by an example. Every figure is described as data (shapes, positions,
// fills, angles) and drawn as SVG; answers and wrong options are made by applying rules to that data, and every
// question is checked so that no two options look the same.
import { rng, shell, cover, answerSheet, keyTable } from './lib.mjs';

export const NAME = 'Non-Verbal Reasoning';
export const ANSWERS = 'Answers and explanations';
const LET = 'ABCDE';
const FILLS = ['w', 'b', 'g', 's'];
const FNAME = { w: 'white', b: 'black', g: 'grey', s: 'striped' };
const PAINT = { w: '#fff', b: '#111', g: '#9a9a9a', s: 'url(#nvs)' };
const SHAPES = { 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon', 0: 'circle', 9: 'star' };
const sname = n => SHAPES[n] || `${n}-sided shape`;
const SLOTS = [[-22, -22], [0, -22], [22, -22], [-22, 0], [0, 0], [22, 0], [-22, 22], [0, 22], [22, 22]];

// ── figure model: a figure is a list of elements ─────────────────────────
// { t:'poly', n, r, x, y, rot, f } regular polygon (n=0 circle, n=9 five-point star) · { t:'arrow', x, y, len, a } · { t:'line', x1,y1,x2,y2 }
const norm = a => ((Math.round(a) % 360) + 360) % 360;
function keyOf(fig) {
  return JSON.stringify(fig.map(e => e.t === 'poly' ? ['p', e.n, Math.round(e.r), Math.round(e.x), Math.round(e.y), e.n === 0 ? 0 : norm(e.rot) % (e.n === 9 ? 72 : 360 / e.n), e.f]
    : e.t === 'arrow' ? ['a', Math.round(e.x), Math.round(e.y), e.len, norm(e.a)] : ['l', ...[[e.x1, e.y1], [e.x2, e.y2]].map(p => p.map(Math.round)).sort().flat()]).sort());
}
const T = {
  rot: (fig, d) => fig.map(e => { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180), R = (x, y) => [x * c - y * s, x * s + y * c];
    if (e.t === 'line') { const [a, b] = R(e.x1, e.y1), [p, q] = R(e.x2, e.y2); return { ...e, x1: a, y1: b, x2: p, y2: q }; }
    const [x, y] = R(e.x, e.y); return e.t === 'arrow' ? { ...e, x, y, a: e.a + d } : { ...e, x, y, rot: e.rot + d }; }),
  refV: fig => fig.map(e => e.t === 'line' ? { ...e, x1: -e.x1, x2: -e.x2 } : e.t === 'arrow' ? { ...e, x: -e.x, a: -e.a } : { ...e, x: -e.x, rot: -e.rot }),
  refH: fig => fig.map(e => e.t === 'line' ? { ...e, y1: -e.y1, y2: -e.y2 } : e.t === 'arrow' ? { ...e, y: -e.y, a: 180 - e.a } : { ...e, y: -e.y, rot: 180 - e.rot }),
  invert: fig => fig.map(e => e.t === 'poly' ? { ...e, f: e.f === 'b' ? 'w' : e.f === 'w' ? 'b' : e.f } : e),
};

function polyPts(e) {
  if (e.n === 9) { const p = []; for (let i = 0; i < 10; i++) { const a = (e.rot + i * 36) * Math.PI / 180, rr = i % 2 ? e.r * .45 : e.r; p.push(`${(e.x + rr * Math.sin(a)).toFixed(1)},${(e.y - rr * Math.cos(a)).toFixed(1)}`); } return p.join(' '); }
  const p = []; for (let i = 0; i < e.n; i++) { const a = (e.rot + i * 360 / e.n) * Math.PI / 180; p.push(`${(e.x + e.r * Math.sin(a)).toFixed(1)},${(e.y - e.r * Math.cos(a)).toFixed(1)}`); } return p.join(' ');
}
function draw(fig, size = 82, frame = true) {
  const g = fig.map(e => {
    if (e.t === 'line') return `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="#111" stroke-width="2"/>`;
    if (e.t === 'arrow') { const a = e.a * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), h = e.len / 2; const tx = e.x + dx * h, ty = e.y + dy * h, bx = e.x - dx * h, by = e.y - dy * h;
      const w = 5.5, px = -dy, py = dx; return `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${(tx - dx * 6).toFixed(1)}" y2="${(ty - dy * 6).toFixed(1)}" stroke="#111" stroke-width="2.2"/><polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${(tx - dx * 9 + px * w).toFixed(1)},${(ty - dy * 9 + py * w).toFixed(1)} ${(tx - dx * 9 - px * w).toFixed(1)},${(ty - dy * 9 - py * w).toFixed(1)}" fill="#111"/>`; }
    const st = `fill="${PAINT[e.f]}" stroke="#111" stroke-width="1.6"`;
    return e.n === 0 ? `<circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="${e.r}" ${st}/>` : `<polygon points="${polyPts(e)}" ${st} stroke-linejoin="round"/>`;
  }).join('');
  return `<svg viewBox="-41 -41 82 82" width="${size}" height="${size}">${frame ? '<rect x="-40" y="-40" width="80" height="80" fill="#fff" stroke="#333" stroke-width="1"/>' : ''}${g}</svg>`;
}
const DEFS = `<svg width="0" height="0" style="position:absolute"><defs><pattern id="nvs" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#fff"/><line x1="0" y1="0" x2="0" y2="4" stroke="#111" stroke-width="1.5"/></pattern></defs></svg>`;

const P = (n, r, x, y, f, rot = 0) => ({ t: 'poly', n, r, x, y, f, rot });
const smallShape = r => r.pick([3, 4, 0, 9]); // shapes that stay easy to tell apart when drawn small

/** Check options are all different, then shuffle in the answer. */
function mc(r, ans, wrong) {
  const seen = new Set([keyOf(ans)]), w = [];
  for (const x of wrong) { const k = keyOf(x); if (!seen.has(k)) { seen.add(k); w.push(x); } if (w.length === 4) break; }
  if (w.length < 4) return null;
  const opts = r.shuffle([ans, ...w]); return { opts, key: LET[opts.findIndex(o => keyOf(o) === keyOf(ans))] };
}
function scatter(r, items) { const slots = r.sample(SLOTS, items.length); return items.map((it, i) => ({ ...it, x: slots[i][0], y: slots[i][1] })); }
function asym(r) { // an asymmetric figure for rotation / reflection questions
  for (;;) { const fig = [{ t: 'arrow', x: r.pick([-10, 0, 10]), y: r.pick([-10, 0, 10]), len: 34, a: r.pick([0, 45, 90, 135, 180, 225, 270, 315]) },
    ...scatter(r, [P(r.pick([3, 4, 5, 0]), 7, 0, 0, r.pick(['b', 'w', 'g'])), P(r.pick([3, 0, 9]), 6, 0, 0, r.pick(['b', 's', 'w']), r.pick([0, 30, 60]))]).map(e => ({ ...e, x: e.x * 1.2, y: e.y * 1.2 }))];
    const ks = [fig, T.refV(fig), T.refH(fig), T.rot(fig, 90), T.rot(fig, 180), T.rot(fig, 270), T.rot(T.refV(fig), 90), T.rot(T.refV(fig), 270)].map(keyOf);
    if (new Set(ks).size === 8) return fig; }
}

// ── question types ───────────────────────────────────────────────────────
const Q = {
  odd: r => {
    const rule = r.pick(['count', 'match', 'fill', 'arrow']); const odd = r.R(0, 4); const figs = [];
    for (let i = 0; i < 5; i++) {
      if (rule === 'count') { const n = 3 + (i === odd ? r.pick([-1, 1]) : 0); figs.push(scatter(r, [...Array(n)].map(() => P(smallShape(r), 8, 0, 0, r.pick(FILLS))))); }
      if (rule === 'match') { const o = r.pick([3, 4, 5, 6, 0]); let inner = o; if (i === odd) inner = r.pick([3, 4, 5, 6, 0].filter(v => v !== o)); figs.push([P(o, 32, 0, 0, 'w'), P(inner, 12, 0, 0, r.pick(['b', 'g', 's']), r.pick([0, 0, 45]))]); }
      if (rule === 'fill') { const f = FILLS[i % 4]; const items = [...Array(3)].map(() => P(smallShape(r), 8, 0, 0, f)); if (i === odd) items[1].f = FILLS[(i + 1 + r.R(0, 2)) % 4]; figs.push(scatter(r, items)); }
      if (rule === 'arrow') { const a = r.pick([0, 45, 90, 135, 180, 225, 270, 315]); const rad = a * Math.PI / 180; const dot = P(0, 6, 28 * Math.sin(rad), -28 * Math.cos(rad), 'b'); figs.push([dot, { t: 'arrow', x: 0, y: 0, len: 30, a: i === odd ? a + r.pick([90, 180, 270]) : a }]); }
    }
    const why = { count: 'Four of the figures contain exactly three shapes. The odd one out has a different number of shapes.', match: 'In four figures the small shape inside is the same type of shape as the large outer shape. In the odd one out it is different.', fill: 'In four figures all three shapes have the same shading. The odd one out has one shape shaded differently.', arrow: 'In four figures the arrow points towards the black dot. In the odd one out it points away from it.' }[rule];
    return { kind: 'pick', figs, key: LET[odd], why };
  },
  series: r => {
    const kind = r.pick(['arrowDots', 'sidesFill', 'orbit']); const step = r.pick([45, 90, -45]); const a0 = r.pick([0, 45, 90]);
    let make, desc;
    if (kind === 'arrowDots') { make = (i, da = 0, dn = 0) => [{ t: 'arrow', x: 0, y: 6, len: 30, a: a0 + step * i + da }, ...[...Array(Math.max(1, i + 1 + dn))].map((_, k) => P(0, 3.5, -28 + k * 9, -30, 'b'))]; desc = `The arrow turns ${Math.abs(step)}° ${step > 0 ? 'clockwise' : 'anticlockwise'} each time, and one more dot is added each time.`; }
    else if (kind === 'sidesFill') { const f = r.sample(['b', 'w', 'g', 's'], 2); make = (i, ds = 0, df = 0) => [P(3 + i + ds, 26, 0, 0, f[(i + df) % 2])]; desc = `The shape gains one side each time (triangle, square, pentagon, hexagon, …) and the shading alternates ${FNAME[f[0]]}, ${FNAME[f[1]]}.`; }
    else { const s = r.pick([3, 4, 9]); make = (i, da = 0, df = 0) => { const a = (a0 + step * i + da) * Math.PI / 180; return [P(0, 30, 0, 0, 'w'), P(s, 8, 27 * Math.sin(a) * .0 + 20 * Math.sin(a), -20 * Math.cos(a), (i + df) % 2 ? 'b' : 'w', 0), P(0, 4, 0, 0, 'b')]; }; desc = `The small shape moves ${Math.abs(step)}° ${step > 0 ? 'clockwise' : 'anticlockwise'} round the circle each time, and it is alternately white and black.`; }
    const seq = [0, 1, 2, 3].map(i => make(i)); const ans = make(4);
    const wrong = kind === 'sidesFill' ? [make(4, 0, 1), make(4, 1, 0), make(4, -1, 0), make(4, 1, 1), make(3)] : [make(4, step, 0), make(4, 0, 1), make(4, -step, 0), make(4, step, 1), make(4, 90, 0), make(3)];
    const m = mc(r, ans, wrong); if (!m) return Q.series(r);
    return { kind: 'series', seq, ...m, why: desc };
  },
  analogy: r => {
    const ts = [['rot90', f => T.rot(f, 90), 'turned 90° clockwise'], ['rot180', f => T.rot(f, 180), 'turned 180° (half a turn)'], ['refV', T.refV, 'reflected in a vertical mirror line'], ['invert', T.invert, 'given opposite shading (black ↔ white)'], ['rot270', f => T.rot(f, 270), 'turned 90° anticlockwise']];
    for (;;) { const [, f, d] = r.pick(ts); const A = asym(r), C = asym(r); const ans = f(C); const wrong = ts.filter(t => t[2] !== d).map(t => t[1](C)).concat([C, T.refH(C)]);
      if (keyOf(f(A)) === keyOf(A) || keyOf(ans) === keyOf(C)) continue; const m = mc(r, ans, wrong); if (!m) continue;
      return { kind: 'analogy', A, B: f(A), C, ...m, why: `The second figure is the first figure ${d}. Do the same to the third figure.` }; }
  },
  matrix: r => {
    const mode = r.pick(['fill', 'count']); const shapes = r.sample(mode === 'count' ? [3, 4, 0, 9] : [3, 4, 5, 6, 0, 9], 3), fills = r.sample(FILLS, 3);
    const cell = (i, j, si = i, fj = j) => mode === 'fill' ? [P(shapes[si], 22, 0, 0, fills[fj])] : [...Array(fj + 1)].map((_, k) => P(shapes[si], 10, (k - fj / 2) * 24, 0, fills[0]));
    const grid = [0, 1, 2].map(i => [0, 1, 2].map(j => cell(i, j))); const ans = grid[2][2];
    const wrong = [cell(2, 2, 2, 0), cell(2, 2, 2, 1), cell(2, 2, 1, 2), cell(2, 2, 0, 2), cell(2, 2, 1, 1), cell(2, 2, 0, 0)];
    const m = mc(r, ans, r.shuffle(wrong)); if (!m) return Q.matrix(r);
    return { kind: 'matrix', grid, ...m, why: mode === 'fill' ? `Each row has the same shape and each column has the same shading. The missing square needs the shape from the bottom row (${sname(shapes[2])}) and the shading from the right-hand column (${FNAME[fills[2]]}).` : `Each row has the same shape, and the number of shapes goes 1, 2, 3 across each row. The missing square needs three ${sname(shapes[2])}s.` };
  },
  reflect: r => { const F = asym(r); const ans = T.refV(F); const m = mc(r, ans, [F, T.rot(F, 180), T.refH(F), T.rot(ans, 90), T.invert(ans)]); if (!m) return Q.reflect(r);
    return { kind: 'reflect', F, ...m, why: 'In a reflection in a vertical mirror line, things on the left move to the right and things on the right move to the left, but nothing moves up or down. Check the arrow and the position of each small shape.' }; },
  rotate: r => { const F = asym(r); const d = r.pick([90, 180, 270]); const ans = T.rot(F, d); const m = mc(r, ans, [T.refV(F), T.refH(F), T.refV(T.rot(F, 90)), T.refV(T.rot(F, 270)), T.invert(ans)]); if (!m) return Q.rotate(r);
    return { kind: 'rotate', F, ...m, why: `The correct figure is the first figure turned ${d === 180 ? '180°' : `90° ${d === 90 ? 'clockwise' : 'anticlockwise'}`}. The other options are reflections (mirror images) or have a change in shading, so they cannot be made just by turning.` }; },
  codes: r => {
    const shapes = r.sample([3, 4, 5, 0, 9], 3), fills = r.sample(FILLS, 3); const L1 = r.sample('FGHJKLMNP'.split(''), 3), L2 = r.sample('QRSTVWXYZ'.split(''), 3);
    const fig = (s, f) => [P(shapes[s], 24, 0, 0, fills[f])]; const code = (s, f) => L1[s] + L2[f];
    for (;;) { const pairs = r.shuffle([[0, 0], [0, 1], [1, 1], [1, 2], [2, 0], [2, 2], [0, 2], [1, 0], [2, 1]]); const ex = pairs.slice(0, 4), target = pairs[4];
      const seenS = new Set(ex.map(p => p[0])), seenF = new Set(ex.map(p => p[1])); if (seenS.size < 3 || seenF.size < 3) continue;
      const ans = code(...target); const wrong = [code(target[0], (target[1] + 1) % 3), code((target[0] + 1) % 3, target[1]), code((target[0] + 2) % 3, (target[1] + 2) % 3), L2[target[1]] + L1[target[0]], code((target[0] + 1) % 3, (target[1] + 1) % 3)];
      const opts = r.shuffle([ans, ...[...new Set(wrong)].filter(w => w !== ans).slice(0, 4)]);
      return { kind: 'codes', ex: ex.map(p => [fig(...p), code(...p)]), T: fig(...target), opts, key: LET[opts.indexOf(ans)], why: `The first letter stands for the shape (${shapes.map((s, i) => `${L1[i]} = ${sname(s)}`).join(', ')}). The second letter stands for the shading (${fills.map((f, i) => `${L2[i]} = ${FNAME[f]}`).join(', ')}). So the code is <b>${ans}</b>.` }; }
  },
  like: r => {
    const rule = r.pick(['match', 'oneBlack', 'count']); const make = ok => {
      if (rule === 'match') { const o = r.pick([3, 4, 5, 6, 0]); const inn = ok ? o : r.pick([3, 4, 5, 6, 0].filter(v => v !== o)); return [P(o, 32, 0, 0, 'w'), P(inn, 12, 0, 0, r.pick(['b', 'g', 's']))]; }
      if (rule === 'oneBlack') { const n = r.R(3, 4); const items = [...Array(n)].map(() => P(smallShape(r), 7, 0, 0, r.pick(['w', 'g', 's']))); const nb = ok ? 1 : r.pick([0, 2]); for (let k = 0; k < nb; k++) items[k].f = 'b'; return scatter(r, items); }
      const n = ok ? 4 : r.pick([3, 5]); return scatter(r, [...Array(n)].map(() => P(smallShape(r), 7, 0, 0, r.pick(FILLS))));
    };
    const given = [make(true), make(true), make(true)]; const ans = make(true); const m = mc(r, ans, [make(false), make(false), make(false), make(false), make(false), make(false)]); if (!m) return Q.like(r);
    return { kind: 'like', given, ...m, why: { match: 'In each figure on the left, the small inner shape is the same type of shape as the large outer one. Only the answer follows this rule.', oneBlack: 'Each figure on the left has exactly one black shape (the other shapes can be any shading). Only the answer has exactly one black shape.', count: 'Each figure on the left has exactly four shapes. Only the answer has four shapes.' }[rule] };
  },
};

const TYPES = [
  ['odd', 'Odd one out', 'Which figure is the odd one out?'],
  ['like', 'Most like', 'The figures on the left are alike in some way. Which figure on the right is most like them?'],
  ['series', 'Complete the series', 'Which figure comes next in the series?'],
  ['analogy', 'Analogies', 'The first figure is changed to make the second. Which figure is made when the third figure is changed in the same way?'],
  ['matrix', 'Complete the grid', 'Which figure completes the grid?'],
  ['reflect', 'Reflections', 'Which figure shows the first figure reflected in the dashed mirror line?'],
  ['rotate', 'Rotations', 'Which figure is the first figure turned round? (It has not been flipped over.)'],
  ['codes', 'Codes', 'Each letter stands for a feature of the figures. Work out the code for the last figure.'],
];

const row = (figs, cls = '') => `<div class="nvrow ${cls}">${figs.join('')}</div>`;
const opt = (o, i, s = 70) => `<span><b>${LET[i]}</b>${draw(o, s)}</span>`;
const arrowSym = '<span style="font-size:20pt;padding:0 2mm;align-self:center">→</span>';
function render(it) {
  switch (it.kind) {
    case 'pick': return `<div class="opts pics">${it.figs.map((f, i) => opt(f, i, 76)).join('')}</div>`;
    case 'series': return `${row([...it.seq.map(f => draw(f, 66)), `<span class="qbox">?</span>`])}<div class="opts pics">${it.opts.map((o, i) => opt(o, i, 62)).join('')}</div>`;
    case 'analogy': return `${row([draw(it.A, 62), arrowSym, draw(it.B, 62), '<span style="width:8mm"></span>', draw(it.C, 62), arrowSym, '<span class="qbox sm">?</span>'])}<div class="opts pics">${it.opts.map((o, i) => opt(o, i, 62)).join('')}</div>`;
    case 'matrix': return `<div style="display:flex;gap:8mm;align-items:center"><div class="grid3">${it.grid.flat().map((c, k) => k === 8 ? '<span class="qbox sm">?</span>' : draw(c, 54)).join('')}</div><div class="opts pics" style="flex:1">${it.opts.map((o, i) => opt(o, i, 56)).join('')}</div></div>`;
    case 'reflect': return `${row([`<span style="position:relative;display:inline-block">${draw(it.F, 70)}<span style="position:absolute;right:-3.2mm;top:-2mm;bottom:-2mm;border-left:1.6px dashed #111"></span></span>`])}<div class="opts pics">${it.opts.map((o, i) => opt(o, i, 62)).join('')}</div>`;
    case 'rotate': return `${row([draw(it.F, 70)])}<div class="opts pics">${it.opts.map((o, i) => opt(o, i, 62)).join('')}</div>`;
    case 'like': return `<div style="display:flex;gap:6mm;align-items:flex-end"><div style="display:flex;gap:2mm;padding:1.5mm;border:1px solid #bbb;border-radius:2mm">${it.given.map(g => draw(g, 56)).join('')}</div><div class="opts pics">${it.opts.map((o, i) => opt(o, i, 56)).join('')}</div></div>`;
    case 'codes': return `<div style="display:flex;gap:3mm;align-items:flex-end;flex-wrap:wrap">${it.ex.map(([f, c]) => `<span style="text-align:center">${draw(f, 54)}<br><b style="font-family:'DejaVu Sans',sans-serif">${c}</b></span>`).join('')}<span style="text-align:center;margin-left:5mm">${draw(it.T, 54)}<br><b>?</b></span></div><div class="opts">${it.opts.map((o, i) => `<span><b>${LET[i]}</b>${o}</span>`).join('')}</div>`;
  }
}
const EXAMPLES = {
  odd: () => { const f = [[P(4, 22, 0, 0, 'b')], [P(4, 22, 0, 0, 'b', 45)], [P(3, 24, 0, 4, 'b')], [P(4, 16, 0, 0, 'b')], [P(4, 22, 0, 0, 'b', 20)]]; return `${row(f.map((x, i) => `<span style="text-align:center"><b>${LET[i]}</b><br>${draw(x, 44)}</span>`))} Answer <b>C</b>: it is the only triangle; the others are squares.`; },
  like: () => `${row([[P(0, 20, 0, 0, 'g')], [P(4, 20, 0, 0, 'g')], [P(3, 22, 0, 3, 'g')]].map(x => draw(x, 44)))} are all grey, so the answer is the grey option.`,
  series: () => `${row([0, 1, 2, 3].map(i => draw([{ t: 'arrow', x: 0, y: 0, len: 34, a: i * 90 }], 44)))} → the next arrow points up again (it turns 90° clockwise each time).`,
  analogy: () => `${row([draw([P(3, 22, 0, 3, 'w')], 44), arrowSym, draw([P(3, 22, 0, 3, 'b')], 44), '<span style="width:6mm"></span>', draw([P(0, 20, 0, 0, 'w')], 44), arrowSym, draw([P(0, 20, 0, 0, 'b')], 44)])} White becomes black.`,
  matrix: () => 'Look along each row and down each column. Usually one feature (shape, shading or number) stays the same along a row and another changes in a pattern.',
  reflect: () => 'Imagine folding the page along the mirror line. A reflection is a mirror image: left and right swap, but top and bottom stay the same.',
  rotate: () => 'Turn the page in your mind (or turn the paper). A rotated figure keeps the same arrangement; a reflected (flipped) figure does not.',
  codes: () => 'Find two figures that share a letter, and see what else they have in common: that feature is what the letter stands for.',
};

export function paper(no) {
  const blocks = TYPES.map(([t, title, how], ti) => ({ t, title, how, items: [0, 1, 2, 3, 4].map(k => Q[t](rng(no * 7919 + ti * 131 + k * 17))) }));
  let n = 0; const keys = [], whys = [];
  const body = blocks.map(b => `<div class="block"><h3>${b.title}</h3><p class="how">${b.how}</p><div class="ex"><b class="t">Example</b> &nbsp; ${EXAMPLES[b.t]()}</div></div>` + b.items.map(it => { n++; keys.push(it.key); whys.push({ n, it, title: b.title });
    return `<div class="mcq"><div class="qn">${n}.</div><div>${render(it)}</div></div>`; }).join('')).join('');
  const css = `<style>.nvrow{display:flex;gap:3mm;align-items:center;margin:1mm 0 2mm}.qbox{display:inline-flex;width:66px;height:66px;border:1.4px dashed #333;align-items:center;justify-content:center;font:600 20pt Fredoka,sans-serif}.qbox.sm{width:54px;height:54px}.grid3{display:grid;grid-template-columns:repeat(3,54px);gap:0}.grid3 svg{display:block}.opts.pics svg{display:block}</style>`;
  const instr = ['Write your name and the date at the top of this page.', 'There are <b>40 questions</b> in 8 sections. Each section starts with an example.', 'For each question choose <b>one</b> answer, A, B, C, D or E, and mark it on the answer sheet at the back of this booklet.', 'Look carefully at every part of each figure: shape, size, shading, position, direction and number.', 'If you get stuck, make your best choice and move on. You do not lose marks for wrong answers.', 'You have <b>40 minutes</b>.'];
  const questions = shell(`KitePrep 11+ Non-Verbal Reasoning Paper ${no}`, DEFS + css + cover({ subject: 'Non-Verbal Reasoning', no, minutes: 40, marks: 40, count: 40, instructions: instr, style: 'Multiple choice' }) + `<section class="sec">${body}<div class="endnote">End of paper. Check your answer sheet.</div></section>` + answerSheet(`Non-Verbal Reasoning Practice Paper ${no}`, 40));
  const exp = whys.map(({ n, it, title }, i) => `${i % 5 === 0 ? `<h2>${title}</h2>` : ''}<div class="item"><div class="qn">${n}.</div><div><span class="a"><span class="lab">Answer: </span>${it.key}</span>${it.kind === 'codes' ? '' : `<span style="display:inline-block;vertical-align:middle;margin-left:4mm">${draw(it.kind === 'pick' ? it.figs[LET.indexOf(it.key)] : it.opts[LET.indexOf(it.key)], 40)}</span>`}<ol class="steps"><li>${it.why}</li></ol></div></div>`).join('');
  const answers = shell(`KitePrep 11+ Non-Verbal Reasoning Paper ${no} answers`, DEFS + cover({ subject: 'Non-Verbal Reasoning', no, kind: 'Answers and explanations', marks: 40, count: 40, answers: true, instructions: ['Use the quick key to mark the answer sheet: one mark per correct answer.', 'For each wrong answer, look at the explanation together and ask your child to point to the feature that decides the answer.', 'Common slips: confusing reflections with rotations, and miscounting small shapes. Encourage checking every feature, not just the first one noticed.', 'As a rough guide: 34–40 very secure; 28–33 good; below 28, revisit the sections with most errors. This is a guide only, not a prediction of any exam result.'] }) + `<section class="ab"><h2>Quick key</h2>${keyTable(keys)}${exp}</section>`);
  return { questions, answers, count: 40, marks: 40, keys };
}
