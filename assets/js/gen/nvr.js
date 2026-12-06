// 11+ Non-Verbal Reasoning — generated SVG puzzles
import { R, pick, shuffle, mc } from '../util.js';

const Q = (o) => Object.assign({ target: 45, pics: true, sub: 'core' }, o);
const SHAPES = ['circle', 'square', 'triangle', 'pentagon', 'hexagon', 'star', 'diamond'];
const SIDES = { circle: 0, square: 4, triangle: 3, pentagon: 5, hexagon: 6, star: 10, diamond: 4 };
const FILLS = ['none', 'black', 'grey', 'stripe'];
const FILLNAME = { none: 'white (unshaded)', black: 'black', grey: 'grey', stripe: 'striped' };

function poly(n, r, cx = 50, cy = 44, start = -90) { const p = []; for (let i = 0; i < n; i++) { const a = (start + 360 / n * i) * Math.PI / 180; p.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`); } return p.join(' '); }
function starPts(r1, r2, cx = 50, cy = 44) { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = (-90 + 36 * i) * Math.PI / 180; p.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`); } return p.join(' '); }
function shapeEl(s, fill) {
  const f = fill === 'black' ? 'class="nf-k"' : fill === 'grey' ? 'class="nf-g"' : fill === 'stripe' ? 'fill="url(#nvr-stripe)" class="nf-s"' : 'class="nf-n"';
  switch (s) {
    case 'circle': return `<circle cx="50" cy="44" r="28" ${f}/>`;
    case 'square': return `<rect x="24" y="18" width="52" height="52" ${f}/>`;
    case 'diamond': return `<polygon points="${poly(4, 32, 50, 44, -90)}" ${f}/>`;
    case 'triangle': return `<polygon points="${poly(3, 33, 50, 48)}" ${f}/>`;
    case 'pentagon': return `<polygon points="${poly(5, 30)}" ${f}/>`;
    case 'hexagon': return `<polygon points="${poly(6, 30)}" ${f}/>`;
    case 'star': return `<polygon points="${starPts(32, 14)}" ${f}/>`;
    case 'arrow': return `<polygon points="50,14 72,40 58,40 58,74 42,74 42,40 28,40" ${f}/>`;
    case 'flag': return `<polygon points="30,16 72,16 60,30 72,44 40,44 40,74 30,74" ${f}/>`;
    case 'boot': return `<polygon points="34,14 50,14 50,52 74,52 74,72 34,72" ${f}/>`;
  }
}
/** Figure spec: { s: shape, f: fill, r: rotation°, n: dots, m: mirrored, sm: small-corner-shape } */
export function fig(o, size = 86) {
  const tr = `${o.m ? 'translate(100 0) scale(-1 1) ' : ''}rotate(${o.r || 0} 50 44)`;
  let dots = '';
  for (let i = 0; i < (o.n || 0); i++) dots += `<circle cx="${50 - (o.n - 1) * 6 + i * 12}" cy="89" r="4" class="nf-k"/>`;
  const corner = o.c ? `<g transform="translate(70 2) scale(.26)">${shapeEl(o.c, 'black')}</g>` : '';
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="nvr" aria-hidden="true"><g transform="${tr}">${shapeEl(o.s, o.f)}${o.inner ? `<g transform="translate(25 22) scale(.5)">${shapeEl(o.inner, o.f === 'black' ? 'none' : 'black')}</g>` : ''}</g>${corner}${dots}</svg>`;
}
const key = o => JSON.stringify([o.s, o.f, ((o.r || 0) % 360 + 360) % 360, o.n || 0, !!o.m, o.c || '', o.inner || '']);
const row = (figs, q = false) => `<div class="nvr-row">${figs.map(f => `<div class="nvr-box">${fig(f)}</div>`).join('')}${q ? '<div class="nvr-box q">?</div>' : ''}</div>`;
function choicesFrom(correct, distractors) {
  const seen = new Set([key(correct)]); const out = [correct];
  for (const d of distractors) { if (out.length >= 5) break; if (!seen.has(key(d))) { seen.add(key(d)); out.push(d); } }
  const svgs = out.map(f => fig(f, 76));
  const m = mc(svgs[0], svgs.slice(1), 5);
  return m;
}
const rnd = () => ({ s: pick(SHAPES), f: pick(FILLS), r: 0, n: R(0, 4) });

export const NVR = [
  { id: 'n-odd-one-out', title: 'Odd one out', strand: 'Similarities',
    lesson: { ideas: ['Check one feature at a time: shape, number of sides, shading, size, number of items, direction.', 'Four figures share something. One does not.', 'Ignore features that are all different — they are distractions.'], tip: 'Use the checklist "S-S-S-N-D": Shape, Shading, Size, Number, Direction.' },
    gen(level = 2) { const rule = pick(level <= 1 ? ['fill', 'shape'] : level === 2 ? ['dots', 'fill', 'shape'] : ['dots', 'sides', 'sides']); const base = rnd(); let figs = [], odd, why;
      if (rule === 'dots') { const n = R(1, 4); figs = Array.from({ length: 4 }, () => ({ s: pick(SHAPES), f: pick(FILLS), n })); odd = { s: pick(SHAPES), f: pick(FILLS), n: n === 4 ? 2 : n + 1 }; why = `Four figures have ${n} dot${n > 1 ? 's' : ''}. The odd one has ${odd.n}.`; }
      else if (rule === 'fill') { const f = pick(FILLS); figs = Array.from({ length: 4 }, () => ({ s: pick(SHAPES), f, n: R(0, 4) })); odd = { s: pick(SHAPES), f: pick(FILLS.filter(x => x !== f)), n: R(0, 4) }; why = `Four figures are ${FILLNAME[f]}. The odd one is ${FILLNAME[odd.f]}.`; }
      else if (rule === 'shape') { const s = base.s; figs = Array.from({ length: 4 }, () => ({ s, f: pick(FILLS), n: R(0, 4) })); odd = { s: pick(SHAPES.filter(x => x !== s)), f: pick(FILLS), n: R(0, 4) }; why = `Four figures are ${s}s. The odd one is a ${odd.s}.`; }
      else { const even = shuffle(['square', 'hexagon', 'diamond', 'star']); figs = even.map(s => ({ s, f: pick(FILLS), n: R(0, 3) })); odd = { s: pick(['triangle', 'pentagon']), f: pick(FILLS), n: R(0, 3) }; why = `Four shapes have an EVEN number of sides (or points). The ${odd.s} has ${SIDES[odd.s]} — an odd number.`; }
      const all = figs.concat([odd]); const keys = new Set(all.map(key)); if (keys.size < 5) return this.gen(level);
      const m = mc(fig(odd, 76), figs.map(f => fig(f, 76)), 5);
      return Q({ sub: rule, prompt: 'Which figure is the <b>odd one out</b>?', ...m, explain: ['Check one feature at a time: shape, shading, number of dots, sides.', why, 'So the odd one out is the highlighted figure.'], answerFig: odd }); } },
  { id: 'n-series', title: 'Series (what comes next)', strand: 'Progression',
    lesson: { ideas: ['Look at how each feature changes from box to box.', 'Rotations: count how many degrees the shape turns each step (45°, 90°…).', 'Counting: dots or lines may increase or decrease by a set amount.'], tip: 'Track ONE feature across all boxes, then the next feature. Never everything at once.' },
    gen(level = 2) { const s = pick(['flag', 'boot']); const dr = pick(level <= 1 ? [90, -90] : [45, 90, -45, -90]); const r0 = pick([0, 90, 180]); const dn = level <= 1 ? 0 : pick(level === 2 ? [1, 0] : [1, -1]); const n0 = dn < 0 ? 4 : R(0, 1); const fs = level >= 3 ? pick([['black', 'none'], ['stripe', 'none'], ['grey', 'black']]) : pick([['grey', 'grey'], ['black', 'black'], ['stripe', 'stripe']]);
      const mk = i => ({ s, r: r0 + dr * i, n: n0 + dn * i, f: fs[i % 2] }); const seq = [0, 1, 2, 3].map(mk); const ans = mk(4);
      const misS = { [fig({ ...ans, r: ans.r - dr }, 76)]: 'Turns the shape the wrong way', [fig({ ...ans, m: true }, 76)]: 'Chooses a mirror image instead of the next turn', [fig({ ...ans, r: ans.r + dr }, 76)]: 'Turns the shape one step too far' };
      const ch = choicesFrom(ans, [{ ...ans, r: ans.r + dr }, { ...ans, r: ans.r - dr }, { ...ans, n: Math.max(0, ans.n + 1) }, { ...ans, f: fs[(4 + 1) % 2] === ans.f ? (ans.f === 'black' ? 'none' : 'black') : fs[1] }, { ...ans, m: true }, { ...ans, r: ans.r + 180 }]);
      return Q({ prompt: `Which figure comes next in the series?${row(seq, true)}`, ...ch, mis: misS, explain: [`Rotation: the ${s} turns ${Math.abs(dr)}° ${dr > 0 ? 'clockwise' : 'anticlockwise'} each step.`, dn ? `Dots: ${dn > 0 ? 'one more' : 'one fewer'} each step, so the next has ${ans.n}.` : `Dots: the number stays at ${n0}.`, fs[0] !== fs[1] ? `Shading alternates ${FILLNAME[fs[0]]} / ${FILLNAME[fs[1]]}, so the 5th is ${FILLNAME[ans.f]}.` : `Shading stays ${FILLNAME[fs[0]]}.`], answerFig: ans }); } },
  { id: 'n-analogies', title: 'Analogies', strand: 'Progression',
    lesson: { ideas: ['Work out exactly what changes from the first figure to the second.', 'Write the change down: "rotates 90°, black becomes white, one dot added".', 'Apply exactly the same change to the third figure.'], tip: 'Say it like a sentence: "A is to B as C is to ?"' },
    gen() { const s1 = pick(['flag', 'boot']), s2 = s1 === 'flag' ? 'boot' : 'flag'; const dr = pick([90, 180, -90]); const fA = pick(FILLS), fB = pick(FILLS.filter(x => x !== fA)); const dn = pick([0, 1, 2]);
      const A = { s: s1, f: fA, r: 0, n: 1 }, B = { s: s1, f: fB, r: dr, n: 1 + dn }; const C = { s: s2, f: fA, r: 0, n: 0 }, D = { s: s2, f: fB, r: dr, n: dn };
      const ch = choicesFrom(D, [{ ...D, f: fA }, { ...D, r: -dr }, { ...D, n: dn + 1 }, { ...D, m: true }, { ...D, r: 0 }, { ...C }]);
      return Q({ prompt: `<div class="nvr-row ana"><div class="nvr-box">${fig(A)}</div><span class="nvr-arrow">→</span><div class="nvr-box">${fig(B)}</div><span class="nvr-as">as</span><div class="nvr-box">${fig(C)}</div><span class="nvr-arrow">→</span><div class="nvr-box q">?</div></div>Which figure completes the analogy?`, ...ch, explain: [`From the 1st to the 2nd figure: it rotates ${Math.abs(dr)}°${dr === 180 ? '' : (dr > 0 ? ' clockwise' : ' anticlockwise')}, shading changes from ${FILLNAME[fA]} to ${FILLNAME[fB]}${dn ? `, and ${dn} dot${dn > 1 ? 's are' : ' is'} added` : ''}.`, `Apply the same changes to the 3rd figure.`, `The answer is the ${s2} rotated ${Math.abs(dr)}°, ${FILLNAME[fB]}, with ${dn} dot${dn === 1 ? '' : 's'}.`], answerFig: D }); } },
  { id: 'n-reflection', title: 'Reflections', strand: 'Spatial',
    lesson: { ideas: ['A reflection is a mirror image: every point flips to the same distance on the other side of the mirror line.', 'Left becomes right in a vertical mirror; top becomes bottom in a horizontal mirror.', 'A rotation is NOT a reflection — watch for that trap.'], tip: 'Find one distinctive corner and track where it ends up in the mirror.' },
    gen() { const s = pick(['flag', 'boot']); const r = pick([0, 45, 90, 135]); const base = { s, f: pick(['black', 'grey', 'stripe']), r, n: 0 };
      const refl = { ...base, m: true }; const ch = choicesFrom(refl, [{ ...base }, { ...base, r: r + 180 }, { ...refl, r: r + 90 }, { ...base, r: r + 90 }, { ...refl, r: r + 180 }]);
      const misR = { [fig({ ...base }, 76)]: 'Leaves the shape unchanged', [fig({ ...base, r: r + 180 }, 76)]: 'Confuses rotation with reflection', [fig({ ...base, r: r + 90 }, 76)]: 'Confuses rotation with reflection', [fig({ ...refl, r: r + 90 }, 76)]: 'Reflects, then turns the shape as well', [fig({ ...refl, r: r + 180 }, 76)]: 'Reflects in the wrong mirror line' };
      return Q({ prompt: `Which figure shows the shape reflected in the <b>vertical</b> mirror line?<div class="nvr-row mirror"><div class="nvr-box">${fig(base)}</div><div class="mirror-line" aria-hidden="true"></div><div class="nvr-box q">?</div></div>`, ...ch, mis: misR, explain: ['In a vertical mirror, everything on the left flips to the right (and vice versa); top and bottom stay the same.', 'Track one distinctive point — the notch or tip — to the opposite side.', 'Options that are just turned (rotated) are traps: they are not mirror images.'], answerFig: refl }); } },
  { id: 'n-rotation', title: 'Rotations', strand: 'Spatial',
    lesson: { ideas: ['A rotated shape keeps the same shape and size, it just turns.', 'Common turns: 90° (quarter), 180° (half), 270° (three-quarter).', 'A mirror image cannot be made by rotating — that is how you spot traps.'], tip: 'Turn your page (or tilt your head) to check — it really works!' },
    gen() { const s = pick(['flag', 'boot']); const base = { s, f: pick(['black', 'stripe', 'grey']), r: 0, n: 0 }; const turn = pick([90, 180, 270]);
      const ans = { ...base, r: turn }; const ch = choicesFrom(ans, [{ ...base, m: true, r: turn }, { ...base, m: true }, { ...base, m: true, r: turn + 90 }, { ...base, m: true, r: turn + 180 }]);
      const misT = Object.fromEntries([{ ...base, m: true, r: turn }, { ...base, m: true }, { ...base, m: true, r: turn + 90 }, { ...base, m: true, r: turn + 180 }].map(f => [fig(f, 76), 'Chooses a mirror image instead of a rotation']));
      return Q({ prompt: `Which figure is the shape below <b>rotated</b> (not reflected)?<div class="nvr-row"><div class="nvr-box">${fig(base)}</div></div>`, ...ch, mis: misT, explain: [`Only ONE option can be made by turning the shape — the others are mirror images.`, `The answer is the shape turned ${turn}° clockwise.`, 'Check by tracking the notch: its position relative to the long edge must stay the same when you rotate.'], answerFig: ans }); } },
  { id: 'n-matrices', title: 'Matrices (grids)', strand: 'Progression',
    lesson: { ideas: ['Look along the rows AND down the columns.', 'Usually one feature changes across a row and another down a column.', 'Some grids are symmetrical — the missing box mirrors its partner.'], tip: 'Say what is the same in each row, then what is the same in each column.' },
    gen() { const [s1, s2] = shuffle(SHAPES).slice(0, 2); const [f1, f2] = shuffle(FILLS).slice(0, 2); const n = R(1, 3);
      const g = [[{ s: s1, f: f1, n }, { s: s2, f: f1, n }], [{ s: s1, f: f2, n: n + 1 }, { s: s2, f: f2, n: n + 1 }]]; const ans = g[1][1];
      const ch = choicesFrom(ans, [{ ...ans, f: f1 }, { ...ans, s: s1 }, { ...ans, n }, { ...g[0][1] }, { ...ans, f: pick(FILLS.filter(x => x !== f2 && x !== f1)) }]);
      return Q({ prompt: `Which figure completes the grid?<div class="nvr-grid"><div class="nvr-box">${fig(g[0][0])}</div><div class="nvr-box">${fig(g[0][1])}</div><div class="nvr-box">${fig(g[1][0])}</div><div class="nvr-box q">?</div></div>`, ...ch, explain: [`Across each row the shape changes from ${s1} to ${s2}.`, `Down each column the shading changes from ${FILLNAME[f1]} to ${FILLNAME[f2]} and the dots go from ${n} to ${n + 1}.`, `So the missing figure is a ${FILLNAME[f2]} ${s2} with ${n + 1} dots.`], answerFig: ans }); } },
  { id: 'n-codes', title: 'Shape codes', strand: 'Codes',
    lesson: { ideas: ['Each letter in a code stands for one feature (e.g. shape or shading).', 'Compare two figures that share a letter — what do they have in common?', 'Work out the first letter, then the second.'], tip: 'Cover one letter column with your finger and focus on the other.' },
    gen() { const shapes = shuffle(SHAPES).slice(0, 3), fills = shuffle(FILLS).slice(0, 3); const L1 = ['A', 'B', 'C'], L2 = ['X', 'Y', 'Z'];
      const known = [[0, 0], [1, 1], [2, 0], [0, 2]]; const tgt = [1, 2]; if (known.some(k => k[0] === tgt[0] && k[1] === tgt[1])) return this.gen();
      const box = ([a, b]) => `<div class="nvr-code"><div class="nvr-box">${fig({ s: shapes[a], f: fills[b] }, 70)}</div><b>${L1[a]}${L2[b]}</b></div>`;
      const ans = L1[tgt[0]] + L2[tgt[1]];
      return Q({ prompt: `Each figure has a two-letter code. What is the code for the last figure?<div class="nvr-row codes">${known.map(box).join('')}<div class="nvr-code"><div class="nvr-box">${fig({ s: shapes[tgt[0]], f: fills[tgt[1]] }, 70)}</div><b>??</b></div></div>`, pics: false, ...mc(ans, [L1[tgt[0]] + L2[(tgt[1] + 1) % 3], L1[(tgt[0] + 1) % 3] + L2[tgt[1]], L1[(tgt[0] + 2) % 3] + L2[(tgt[1] + 2) % 3], L1[tgt[0]] + L2[(tgt[1] + 2) % 3]], 5), explain: [`First letter = shape: ${shapes.map((s, i) => `${L1[i]} = ${s}`).join(', ')}.`, `Second letter = shading: ${fills.map((f, i) => `${L2[i]} = ${FILLNAME[f]}`).join(', ')}.`, `The last figure is a ${FILLNAME[fills[tgt[1]]]} ${shapes[tgt[0]]}, so its code is <b>${ans}</b>.`], target: 50 }); } }
];
export const NVR_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="nvr-stripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" class="nf-n"/><line x1="0" y1="0" x2="0" y2="8" class="nf-line"/></pattern></defs></svg>`;

// Cubes and dice, figure counting, 3D shapes and nets
import { NVR_MORE } from './nvr-more.js';
NVR.push(...NVR_MORE);
