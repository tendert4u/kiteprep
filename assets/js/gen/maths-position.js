// 11+ Maths: position and direction — coordinates, translations, reflections and compass turns.
import { R, pick, shuffle, mc } from '../util.js';

const Q = (o) => Object.assign({ target: 45 }, o);
const P = (x, y) => `(${x}, ${y})`;
const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

/** A coordinate grid from -n..n (four quadrants) or 0..n (first quadrant), with labelled points. */
function gridSVG(pts, { min = 0, max = 6 } = {}) {
  const u = 22, span = max - min, W = span * u + 40, o = v => 20 + (v - min) * u, oy = v => 20 + (max - v) * u;
  let g = '';
  for (let v = min; v <= max; v++) g += `<line x1="${o(v)}" y1="${oy(min)}" x2="${o(v)}" y2="${oy(max)}" class="gl"/><line x1="${o(min)}" y1="${oy(v)}" x2="${o(max)}" y2="${oy(v)}" class="gl"/>`;
  g += `<line x1="${o(min)}" y1="${oy(0)}" x2="${o(max)}" y2="${oy(0)}" class="ax"/><line x1="${o(0)}" y1="${oy(min)}" x2="${o(0)}" y2="${oy(max)}" class="ax"/>`;
  for (let v = min; v <= max; v++) if (v) g += `<text x="${o(v)}" y="${oy(0) + 14}" text-anchor="middle">${v < 0 ? '−' + -v : v}</text><text x="${o(0) - 6}" y="${oy(v) + 4}" text-anchor="end">${v < 0 ? '−' + -v : v}</text>`;
  g += `<text x="${o(0) + (min < 0 ? 4 : -8)}" y="${oy(0) + 14}" text-anchor="${min < 0 ? 'start' : 'end'}">0</text><text x="${o(max) + 10}" y="${oy(0) + 4}">x</text><text x="${o(0) - 3}" y="${oy(max) - 8}">y</text>`;
  g += pts.map(([x, y, l]) => `<circle cx="${o(x)}" cy="${oy(y)}" r="4.5" class="pt"/><text x="${o(x) + 7}" y="${oy(y) - 7}" class="pl">${l}</text>`).join('');
  return `<svg class="coordgrid" viewBox="0 0 ${W} ${W}" width="${Math.min(W, 300)}" role="img" aria-label="coordinate grid">${g}</svg>`;
}
const four = level => level >= 3;

export const POSITION = [
  { id: 'm-position', title: 'Position & direction', strand: 'Geometry',
    lesson: { ideas: ['Coordinates are written (x, y): go ALONG the x-axis first, then UP or DOWN the y-axis.', 'A translation slides a shape: right and up add, left and down subtract.', 'Reflecting in the x-axis changes the sign of y. Reflecting in the y-axis changes the sign of x.', 'Compass points go clockwise N, NE, E, SE, S, SW, W, NW. Each step is a 45° turn; a right angle is 90°.'], tip: '“Along the corridor, then up the stairs”: x first, then y.' },
    gen(level = 2) { const sub = pick(level <= 1 ? ['read', 'translate', 'compass'] : ['read', 'translate', 'reflect', 'compass']);
      const lo = four(level) ? -5 : 0, hi = four(level) ? 5 : 6;
      if (sub === 'read') { let x, y; do { x = R(lo, hi); y = R(lo, hi); } while (x === y || !x || !y);
        return Q({ sub, prompt: 'What are the coordinates of point <b>A</b>?', visual: gridSVG([[x, y, 'A']], { min: lo, max: hi }), ...mc(P(x, y), [P(y, x), P(-x, y), P(x, -y), P(x + 1, y), P(x, y - 1)], 4),
          mis: { [P(y, x)]: 'Reads the y-coordinate first' },
          explain: [`Go along the x-axis first: A is at ${x} across.`, `Then ${y > 0 ? 'up' : 'down'} the y-axis: ${y}.`, `So A is at <b>${P(x, y)}</b>.`] }); }
      if (sub === 'translate') { const x = R(four(level) ? -3 : 1, 4), y = R(four(level) ? -3 : 1, 4); const dx = R(1, 4) * pick([1, -1]), dy = R(1, 4) * pick([1, -1]);
        const fx = x + dx, fy = y + dy; if (!four(level) && (fx < 0 || fy < 0)) return this.gen(level);
        const h = dx > 0 ? `${dx} right` : `${-dx} left`, v = dy > 0 ? `${dy} up` : `${-dy} down`;
        return Q({ sub, prompt: `Point P is at <b>${P(x, y)}</b>. It is translated <b>${h}</b> and <b>${v}</b>. What are its new coordinates?`, ...mc(P(fx, fy), [P(x - dx, y - dy), P(x + dy, y + dx), P(x - dx, y + dy), P(x + dx, y - dy), P(fx + 1, fy)], 4),
          mis: { [P(x - dx, y - dy)]: 'Moves in the opposite directions' },
          explain: [`Right adds to x, left subtracts: ${x} ${dx > 0 ? '+' : '−'} ${Math.abs(dx)} = ${fx}.`, `Up adds to y, down subtracts: ${y} ${dy > 0 ? '+' : '−'} ${Math.abs(dy)} = ${fy}.`, `New position: <b>${P(fx, fy)}</b>.`] }); }
      if (sub === 'reflect') { let x, y; do { x = R(-5, 5); y = R(-5, 5); } while (!x || !y || Math.abs(x) === Math.abs(y)); const ax = pick(['x', 'y']); const ans = ax === 'x' ? P(x, -y) : P(-x, y);
        return Q({ sub, prompt: `Point B at <b>${P(x, y)}</b> is reflected in the <b>${ax}-axis</b>. Where is its image?`, visual: gridSVG([[x, y, 'B']], { min: -5, max: 5 }), ...mc(ans, [ax === 'x' ? P(-x, y) : P(x, -y), P(-x, -y), P(y, x), P(x, y)], 4),
          mis: { [ax === 'x' ? P(-x, y) : P(x, -y)]: 'Reflects in the wrong axis' },
          explain: [`The ${ax}-axis is the mirror line. The point stays the same distance from it, on the other side.`, ax === 'x' ? `So x stays ${x} and y changes sign: ${y} → ${-y}.` : `So y stays ${y} and x changes sign: ${x} → ${-x}.`, `The image is at <b>${ans}</b>.`] }); }
      const start = R(0, 7); const steps = pick(level <= 1 ? [2, 4, 6] : [1, 2, 3, 5, 6, 7]); const cw = Math.random() < .5; const end = (start + (cw ? steps : 8 - steps)) % 8;
      const name = pick(['Ava', 'Sam', 'Noor', 'Leo', 'Priya', 'Kai']);
      return Q({ sub: 'compass', prompt: `${name} is facing <b>${DIRS[start]}</b> and turns <b>${steps * 45}° ${cw ? 'clockwise' : 'anticlockwise'}</b>. Which direction is ${name} facing now?`, ...mc(DIRS[end], [DIRS[(start + (cw ? 8 - steps : steps)) % 8], DIRS[(end + 1) % 8], DIRS[(end + 7) % 8], DIRS[(end + 4) % 8]], 4),
        mis: { [DIRS[(start + (cw ? 8 - steps : steps)) % 8]]: 'Turns the wrong way' },
        explain: [`Each compass step is 45°, so ${steps * 45}° is ${steps} step${steps > 1 ? 's' : ''}.`, `Count ${steps} ${cw ? 'clockwise (N → NE → E …)' : 'anticlockwise (N → NW → W …)'} from ${DIRS[start]}.`, `${name} ends up facing <b>${DIRS[end]}</b>.`] }); } }
];
