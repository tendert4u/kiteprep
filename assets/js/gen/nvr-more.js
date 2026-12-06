// 11+ Non-Verbal Reasoning: cubes and dice, figure counting, and 3D shapes and nets. All pictures are drawn here as SVG.
import { R, pick, shuffle, mc } from '../util.js';

const Q = (o) => Object.assign({ target: 50, pics: true, sub: 'core' }, o);
const svg = (w, h, body, size = 1) => `<svg class="nvr" viewBox="0 0 ${w} ${h}" width="${Math.round(w * size)}" height="${Math.round(h * size)}" role="img" aria-label="diagram">${body}</svg>`;

/* ---------- symbols drawn on cube faces (centred on cx, cy) ---------- */
const SYM = {
  circle: (x, y) => `<circle cx="${x}" cy="${y}" r="9" class="nf-k"/>`,
  ring: (x, y) => `<circle cx="${x}" cy="${y}" r="9" class="nf-n"/>`,
  triangle: (x, y) => `<polygon points="${x},${y - 10} ${x + 10},${y + 8} ${x - 10},${y + 8}" class="nf-k"/>`,
  square: (x, y) => `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" class="nf-g"/>`,
  cross: (x, y) => `<path d="M${x - 9} ${y}H${x + 9}M${x} ${y - 9}V${y + 9}" class="nf-line"/>`,
  star: (x, y) => `<polygon points="${[...Array(10)].map((_, i) => { const r = i % 2 ? 4.5 : 11, a = (-90 + 36 * i) * Math.PI / 180; return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`; }).join(' ')}" class="nf-k"/>`,
  heart: (x, y) => `<path d="M${x} ${y + 9}C${x - 14} ${y - 1} ${x - 7} ${y - 13} ${x} ${y - 4}C${x + 7} ${y - 13} ${x + 14} ${y - 1} ${x} ${y + 9}Z" class="nf-g"/>`,
  arrow: (x, y) => `<path d="M${x - 9} ${y}H${x + 7}M${x + 1} ${y - 6}L${x + 8} ${y}L${x + 1} ${y + 6}" class="nf-line" fill="none"/>`
};
const SYM_NAMES = Object.keys(SYM);
const symbol = (name, size = 40) => svg(40, 40, `<rect x="2" y="2" width="36" height="36" rx="4" class="nf-n"/>${SYM[name](20, 20)}`, size / 40);

/* ---------- nets: cells [col, row]. Cube nets list the three pairs of opposite faces (by cell index) ---------- */
const CUBE_NETS = [
  { cells: [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], opp: [[1, 3], [2, 4], [0, 5]] },
  { cells: [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]], opp: [[1, 3], [2, 4], [0, 5]] },
  { cells: [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], opp: [[1, 3], [2, 4], [0, 5]] },
  { cells: [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]], opp: [[1, 3], [2, 4], [0, 5]] },
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]], opp: [[0, 2], [3, 5], [1, 4]] },
  { cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], opp: [[0, 3], [1, 4], [2, 5]] }
];
// Six squares that will NOT fold into a cube, and why.
const NOT_NETS = [
  { cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], why: 'it has a 2 × 2 block of squares, so two faces would land on top of each other' },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [2, 1]], why: 'five squares in a row wrap all the way round, so the fifth lands on the first' },
  { cells: [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [2, 0]], why: 'the two squares on top would both fold up into the lid' },
  { cells: [[0, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]], why: 'both flaps are on the same side, so they would both fold into the lid' },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3]], why: 'the last square folds back onto a face that is already covered' }
];
function netSVG(cells, marks = {}, unit = 30, size = 1) {
  const W = (Math.max(...cells.map(c => c[0])) + 1) * unit + 8, H = (Math.max(...cells.map(c => c[1])) + 1) * unit + 8;
  return svg(W, H, cells.map(([c, r], i) => `<rect x="${4 + c * unit}" y="${4 + r * unit}" width="${unit}" height="${unit}" class="nf-n"/>${marks[i] ? SYM[marks[i]](4 + c * unit + unit / 2, 4 + r * unit + unit / 2) : ''}`).join(''), size);
}
/* ---------- 3D-shape nets drawn as outlines ---------- */
const SHAPE_NETS = {
  'square-based pyramid': svg(130, 130, `<rect x="40" y="40" width="50" height="50" class="nf-n"/><polygon points="40,40 90,40 65,4" class="nf-n"/><polygon points="40,90 90,90 65,126" class="nf-n"/><polygon points="40,40 40,90 4,65" class="nf-n"/><polygon points="90,40 90,90 126,65" class="nf-n"/>`),
  'triangular prism': svg(170, 120, `<rect x="4" y="34" width="54" height="50" class="nf-n"/><rect x="58" y="34" width="54" height="50" class="nf-n"/><rect x="112" y="34" width="54" height="50" class="nf-n"/><polygon points="58,34 112,34 85,4" class="nf-n"/><polygon points="58,84 112,84 85,114" class="nf-n"/>`),
  'cuboid': svg(170, 120, `<rect x="4" y="34" width="30" height="50" class="nf-n"/><rect x="34" y="34" width="54" height="50" class="nf-n"/><rect x="88" y="34" width="30" height="50" class="nf-n"/><rect x="118" y="34" width="48" height="50" class="nf-n"/><rect x="34" y="4" width="54" height="30" class="nf-n"/><rect x="34" y="84" width="54" height="30" class="nf-n"/>`),
  'tetrahedron (triangle-based pyramid)': svg(130, 116, `<polygon points="65,4 126,110 4,110" class="nf-n"/><path d="M34.5 57H95.5L65 110Z" class="nf-n"/>`),
  'cylinder': svg(150, 120, `<rect x="20" y="30" width="110" height="60" class="nf-n"/><circle cx="75" cy="16" r="13" class="nf-n"/><circle cx="75" cy="104" r="13" class="nf-n"/>`)
};
const SHAPE_FACTS = { 'square-based pyramid': '1 square and 4 triangles', 'triangular prism': '2 triangles and 3 rectangles', 'cuboid': '6 rectangles', 'tetrahedron (triangle-based pyramid)': '4 triangles', 'cylinder': '2 circles and 1 rectangle' };

/* ---------- figure counting ---------- */
function fan(k) { // a triangle with k lines from the top corner to the base
  const xs = [10, ...Array.from({ length: k }, (_, i) => 10 + 140 * (i + 1) / (k + 1)), 150];
  return svg(160, 120, `<polygon points="80,8 150,112 10,112" class="nf-n"/>${xs.slice(1, -1).map(x => `<line x1="80" y1="8" x2="${x.toFixed(1)}" y2="112" class="nf-line"/>`).join('')}`);
}
function grid(n) { const u = 100 / n; return svg(108, 108, `<rect x="4" y="4" width="100" height="100" class="nf-n"/>${Array.from({ length: n - 1 }, (_, i) => `<line x1="${4 + u * (i + 1)}" y1="4" x2="${4 + u * (i + 1)}" y2="104" class="nf-line"/><line x1="4" y1="${4 + u * (i + 1)}" x2="104" y2="${4 + u * (i + 1)}" class="nf-line"/>`).join('')}`); }
function strip(n) { const u = 150 / n; return svg(158, 48, `<rect x="4" y="4" width="150" height="40" class="nf-n"/>${Array.from({ length: n - 1 }, (_, i) => `<line x1="${4 + u * (i + 1)}" y1="4" x2="${4 + u * (i + 1)}" y2="44" class="nf-line"/>`).join('')}`); }
const tri = n => n * (n + 1) / 2;

export const NVR_MORE = [
  { id: 'n-cubes', title: 'Cubes and dice', strand: 'Spatial',
    lesson: { ideas: ['A net is a cube opened out flat. When it folds up, every square becomes one face.', 'Two squares with exactly one square between them in a straight line end up OPPOSITE each other.', 'Faces that touch along an edge in the net end up NEXT to each other, so they can never be opposite.', 'On an ordinary dice, opposite faces always add up to 7: 1 and 6, 2 and 5, 3 and 4.'], tip: 'Put your finger on a square, jump one square in a straight line: that square is its opposite face.' },
    gen(level = 2) {
      if (level <= 1 || Math.random() < .35) { const top = R(1, 6); let front; do front = R(1, 6); while (front === top || front === 7 - top);
        const ask = pick(['bottom', 'back']); const ans = ask === 'bottom' ? 7 - top : 7 - front;
        return Q({ sub: 'dice', pics: false, prompt: `On an ordinary dice, the numbers on opposite faces add up to 7. A dice shows <b>${top}</b> on top and <b>${front}</b> on the front. What number is on the <b>${ask}</b>?`, ...mc(ans, shuffle([1, 2, 3, 4, 5, 6].filter(x => x !== ans)), 4),
          explain: ['Opposite faces add up to 7: 1 and 6, 2 and 5, 3 and 4.', `The ${ask} is opposite the ${ask === 'bottom' ? 'top' : 'front'} (${ask === 'bottom' ? top : front}).`, `7 − ${ask === 'bottom' ? top : front} = <b>${ans}</b>.`] }); }
      const net = pick(CUBE_NETS); const names = shuffle(SYM_NAMES).slice(0, 6); const marks = Object.fromEntries(names.map((n, i) => [i, n]));
      const [a, b] = pick(net.opp); const [from, to] = Math.random() < .5 ? [a, b] : [b, a];
      const ansSym = symbol(names[to]); const others = names.filter((_, i) => i !== to && i !== from).map(n => symbol(n));
      return Q({ sub: 'nets', prompt: `This net is folded to make a cube. Which symbol ends up <b>opposite</b> this one?<div class="nvr-row"><div class="nvr-box">${symbol(names[from], 48)}</div></div>`, visual: `<div class="nvr-row"><div class="nvr-box">${netSVG(net.cells, marks, 34, 1)}</div></div>`, ...mc(ansSym, shuffle(others), 4),
        explain: ['Faces that share an edge in the net end up next to each other, so they cannot be opposite.', `Find the ${names[from]} and jump one square in a straight line, or follow the fold round the cube.`, `The face that ends up opposite is the <b>${names[to]}</b>.`] }); } },
  { id: 'n-counting', title: 'Figure counting', strand: 'Spatial',
    lesson: { ideas: ['Count in a fixed order so you never count a shape twice or miss one.', 'Count the small shapes first, then shapes made of 2 pieces, then 3, and so on.', 'Add up each size at the end.'], tip: 'Write the count for each size as you go: “1-piece: 4, 2-piece: 3, …” then add them.' },
    gen(level = 2) { const kind = pick(level <= 1 ? ['strip', 'fan'] : level === 2 ? ['fan', 'grid', 'strip'] : ['fan', 'grid']);
      if (kind === 'fan') { const k = R(1, level >= 3 ? 4 : 3), n = k + 1, ans = tri(n);
        return Q({ sub: 'triangles', pics: false, type: 'input', answer: String(ans), prompt: `How many <b>triangles</b> of any size are in this figure?`, visual: `<div class="nvr-row"><div class="nvr-box">${fan(k)}</div></div>`,
          explain: [`The base is split into ${n} small parts, and every triangle uses the top corner.`, `Count by size: ${Array.from({ length: n }, (_, i) => `${n - i} made of ${i + 1} piece${i ? 's' : ''}`).join(', ')}.`, `${Array.from({ length: n }, (_, i) => n - i).join(' + ')} = <b>${ans}</b>.`] }); }
      if (kind === 'grid') { const n = R(2, 3), ans = n * (n + 1) * (2 * n + 1) / 6;
        return Q({ sub: 'squares', pics: false, type: 'input', answer: String(ans), prompt: `How many <b>squares</b> of any size are in this figure?`, visual: `<div class="nvr-row"><div class="nvr-box">${grid(n)}</div></div>`,
          explain: [`Count the small squares first: ${n} × ${n} = ${n * n}.`, n === 3 ? 'Then 2 × 2 squares: 4. Then the big 3 × 3 square: 1.' : 'Then the big 2 × 2 square: 1.', `${Array.from({ length: n }, (_, i) => (n - i) ** 2).join(' + ')} = <b>${ans}</b>.`] }); }
      const n = R(3, 5), ans = tri(n);
      return Q({ sub: 'rectangles', pics: false, type: 'input', answer: String(ans), prompt: `How many <b>rectangles</b> of any size are in this figure? (A square counts as a rectangle.)`, visual: `<div class="nvr-row"><div class="nvr-box">${strip(n)}</div></div>`,
        explain: [`There are ${n} small rectangles in the strip.`, `Then rectangles made of 2 pieces: ${n - 1}, of 3 pieces: ${n - 2}${n > 3 ? ', and so on' : ''}, up to the whole strip: 1.`, `${Array.from({ length: n }, (_, i) => n - i).join(' + ')} = <b>${ans}</b>.`] }); } },
  { id: 'n-nets', title: '3D shapes and nets', strand: 'Spatial',
    lesson: { ideas: ['A net is the flat shape you get when you open out a 3D shape.', 'Count the faces and look at their shapes: a pyramid has triangles meeting at a point, a prism has the same shape at both ends.', 'A cube net has 6 squares. It can never have a 2 × 2 block, or more than 4 squares in a row.'], tip: 'Imagine folding the net up one flap at a time. If two flaps would cover the same face, it is not a net.' },
    gen(level = 2) {
      if (level <= 1 || Math.random() < .45) { const name = pick(Object.keys(SHAPE_NETS));
        return Q({ sub: 'shape', pics: false, prompt: 'Which 3D shape does this net fold up to make?', visual: `<div class="nvr-row"><div class="nvr-box">${SHAPE_NETS[name]}</div></div>`, ...mc(name, shuffle(Object.keys(SHAPE_NETS).filter(x => x !== name)), 4),
          explain: ['Count the faces in the net and look at their shapes.', `This net has ${SHAPE_FACTS[name]}.`, `So it folds up to make a <b>${name}</b>.`] }); }
      const good = pick(CUBE_NETS); const bad = shuffle(NOT_NETS).slice(0, 3);
      const flip = cells => Math.random() < .5 ? cells : cells.map(([c, r]) => [Math.max(...cells.map(x => x[0])) - c, r]);
      return Q({ sub: 'cube-net', prompt: 'Which of these nets will fold up to make a <b>cube</b>?', ...mc(netSVG(flip(good.cells), {}, 20), bad.map(b => netSVG(b.cells, {}, 20)), 4),
        explain: ['A cube net has 6 squares, no 2 × 2 block and never more than 4 squares in a row.', `The others won’t fold into a cube: for example, ${bad[0].why}.`, 'The highlighted net folds up with every square covering a different face.'] }); } }
];
export const _NVR_MORE = { CUBE_NETS, NOT_NETS };
