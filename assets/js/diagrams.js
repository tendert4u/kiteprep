// Staged teaching diagrams (shapes, bar models, number lines, charts, balances…) drawn as SVG.
// A question carries `diagram: { type, ...params }`. Stage 0 is the question itself; stage n matches
// explain step n (1-based), so Pip's video reveals the diagram one step at a time while it talks.
// Everything uses currentColor for ink, so the same diagram works on the chalkboard and on light/dark cards.
// Pure string output: no DOM needed, so it is testable in Node.

const A = '#F5A524', B = '#14B8A6', C = '#EF5B4C', D = '#8B7CF6';
const n2 = v => Math.round(v * 10) / 10;
const fm = v => (typeof v === 'number' ? v.toLocaleString('en-GB') : String(v));

function kit(stage, anim) {
  const cls = s => anim === 'all' ? 'dnew' : anim === 'new' && s === stage ? 'dnew' : '';
  const dl = s => anim === 'all' ? ` style="animation-delay:${(s * 0.9).toFixed(1)}s"` : '';
  // g(s, inner, until): show from stage s until (not including) stage `until`
  const g = (s, inner, until = Infinity) => (stage >= s && stage < until) ? `<g data-s="${s}" class="${cls(s)}"${dl(s)}>${inner}</g>` : '';
  return { g };
}
const T = (x, y, s, o = {}) => `<text x="${n2(x)}" y="${n2(y)}" font-size="${o.size || 14}" text-anchor="${o.anchor || 'middle'}" font-weight="${o.weight || 700}" fill="${o.fill || 'currentColor'}"${o.rot ? ` transform="rotate(${o.rot} ${n2(x)} ${n2(y)})"` : ''}>${s}</text>`;
const Ln = (x1, y1, x2, y2, o = {}) => `<line class="drw" pathLength="1000" x1="${n2(x1)}" y1="${n2(y1)}" x2="${n2(x2)}" y2="${n2(y2)}" stroke="${o.stroke || 'currentColor'}" stroke-width="${o.w || 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''} stroke-linecap="round"/>`;
const Rc = (x, y, w, h, o = {}) => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(Math.max(0, w))}" height="${n2(Math.max(0, h))}" rx="${o.rx || 0}" fill="${o.fill || 'none'}" fill-opacity="${o.op ?? 1}" stroke="${o.stroke || 'currentColor'}" stroke-width="${o.w ?? 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const Pl = (pts, o = {}) => `<polygon points="${pts.map(p => p.map(n2).join(',')).join(' ')}" fill="${o.fill || 'none'}" fill-opacity="${o.op ?? 1}" stroke="${o.stroke || 'currentColor'}" stroke-width="${o.w ?? 2}" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const P = (d, o = {}) => `<path class="drw" pathLength="1000" d="${d}" fill="${o.fill || 'none'}" fill-opacity="${o.op ?? 1}" stroke="${o.stroke || 'currentColor'}" stroke-width="${o.w ?? 2}" stroke-linecap="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const Ci = (x, y, r, o = {}) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${o.fill || 'none'}" fill-opacity="${o.op ?? 1}" stroke="${o.stroke || 'currentColor'}" stroke-width="${o.w ?? 2}"/>`;
function Ar(x1, y1, x2, y2, o = {}) { // arrow with a drawn head
  const a = Math.atan2(y2 - y1, x2 - x1), h = o.head || 8, c = o.stroke || 'currentColor';
  return Ln(x1, y1, x2, y2, o) + Pl([[x2, y2], [x2 - h * Math.cos(a - .45), y2 - h * Math.sin(a - .45)], [x2 - h * Math.cos(a + .45), y2 - h * Math.sin(a + .45)]], { fill: c, stroke: c, w: 1 });
}
// curved jump arrow above (dir=-1) or below (dir=1) a line, with a label
function Jump(x1, x2, y, label, o = {}) {
  const dir = o.below ? 1 : -1, hgt = o.h || Math.min(34, Math.abs(x2 - x1) * .45 + 10), c = o.stroke || A;
  const mx = (x1 + x2) / 2, cy = y + dir * hgt * 1.3;
  const a = Math.atan2(y - cy, x2 - mx), hd = 7;
  return P(`M${n2(x1)} ${n2(y)} Q${n2(mx)} ${n2(cy)} ${n2(x2)} ${n2(y)}`, { stroke: c, w: 2.2 }) +
    Pl([[x2, y], [x2 - hd * Math.cos(a - .5), y - hd * Math.sin(a - .5)], [x2 - hd * Math.cos(a + .5), y - hd * Math.sin(a + .5)]], { fill: c, stroke: c, w: 1 }) +
    T(mx, y + dir * (hgt * .65 + (o.below ? 16 : 6)), label, { fill: c, size: o.size || 13 });
}
// angle arc at vertex v between directions to p1 and p2
function Arc(v, p1, p2, r, o = {}) {
  const u = p => { const dx = p[0] - v[0], dy = p[1] - v[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
  const a = u(p1), b = u(p2); const s = [v[0] + a[0] * r, v[1] + a[1] * r], e = [v[0] + b[0] * r, v[1] + b[1] * r];
  const sweep = a[0] * b[1] - a[1] * b[0] > 0 ? 1 : 0;
  return P(`M${n2(s[0])} ${n2(s[1])} A${r} ${r} 0 0 ${sweep} ${n2(e[0])} ${n2(e[1])}`, { stroke: o.stroke || A, w: o.w || 2.5, fill: o.fill || 'none', op: o.op });
}
const bisect = (v, p1, p2, d) => { const u = p => { const dx = p[0] - v[0], dy = p[1] - v[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; }; const a = u(p1), b = u(p2); let x = a[0] + b[0], y = a[1] + b[1]; const l = Math.hypot(x, y) || 1; return [v[0] + x / l * d, v[1] + y / l * d]; };
function Brace(x1, x2, y, label, o = {}) { // horizontal bracket with label (above by default)
  const d = o.below ? 1 : -1, c = o.stroke || 'currentColor';
  return P(`M${n2(x1)} ${n2(y)} v${d * 6} H${n2(x2)} v${-d * 6}`, { stroke: c, w: 1.8 }) + T((x1 + x2) / 2, y + d * (o.below ? 22 : 11), label, { fill: c, size: o.size || 13 });
}

/* ---------- diagram types ---------- */
const TYPES = {
  // Rectangle: area (unit grid) or perimeter (all four sides)
  rect({ l, w, unit = 'cm', ask = 'area' }, { g }) {
    const sc = Math.min(260 / l, 140 / w), rw = l * sc, rh = w * sc, x = 200 - rw / 2, y = 22 + (140 - rh) / 2;
    let s = g(0, Rc(x, y, rw, rh, { fill: A, op: .14, w: 2.5 }) + T(x + rw / 2, y + rh + 20, `${l} ${unit}`) + T(x - 10, y + rh / 2 + 5, `${w} ${unit}`, { anchor: 'end' }));
    if (ask === 'area') {
      let grid = ''; if (l * w <= 600) { for (let i = 1; i < l; i++) grid += Ln(x + i * sc, y, x + i * sc, y + rh, { w: .8, stroke: A }); for (let j = 1; j < w; j++) grid += Ln(x, y + j * sc, x + rw, y + j * sc, { w: .8, stroke: A }); }
      s += g(1, grid + T(200, 205, `${w} rows of ${l} squares`, { size: 13, fill: A }));
      s += g(2, Rc(200 - 70, y + rh / 2 - 17, 140, 30, { fill: '#000', op: .35, w: 0, rx: 8 }) + T(200, y + rh / 2 + 4, `${l} × ${w} = ${l * w} ${unit}²`, { size: 15, fill: '#FFE27A' }));
    } else {
      s += g(1, Ln(x, y, x + rw, y, { stroke: B, w: 5 }) + Ln(x + rw, y, x + rw, y + rh, { stroke: B, w: 5 }) + Ln(x, y + rh, x + rw, y + rh, { stroke: B, w: 5 }) + Ln(x, y, x, y + rh, { stroke: B, w: 5 }) + T(x + rw / 2, y - 8, `${l} ${unit}`, { fill: B }) + T(x + rw + 10, y + rh / 2 + 5, `${w} ${unit}`, { anchor: 'start', fill: B }));
      s += g(2, T(200, 205, `${l} + ${w} + ${l} + ${w} = ${2 * (l + w)} ${unit}`, { size: 15, fill: A }));
    }
    return { h: 215, s, label: `Rectangle ${l} by ${w}` };
  },
  // Triangle area as half of the surrounding rectangle
  'tri-area'({ b, h }, { g }) {
    const sc = Math.min(240 / b, 140 / h), bw = b * sc, hh = h * sc, x = 200 - bw / 2, y = 25 + (140 - hh) / 2, ax = x + bw * .35;
    let s = g(0, Pl([[x, y + hh], [x + bw, y + hh], [ax, y]], { fill: A, op: .18, w: 2.5 }) + Ln(ax, y, ax, y + hh, { dash: '5 4', stroke: B }) + Rc(ax, y + hh - 10, 10, 10, { w: 1.5, stroke: B }) + T(x + bw / 2, y + hh + 20, `base ${b} cm`) + T(ax + 8, y + hh / 2, `height ${h} cm`, { anchor: 'start', fill: B, size: 13 }));
    s += g(1, Rc(x, y, bw, hh, { dash: '6 5', w: 1.8, stroke: D }) + T(x + bw + 8, y + 12, `${b} × ${h}`, { anchor: 'start', fill: D, size: 13 }));
    s += g(2, T(200, 205, `½ × ${b} × ${h} = ${b * h / 2} cm²`, { size: 15, fill: A }));
    return { h: 215, s, label: `Triangle base ${b} height ${h}` };
  },
  cuboid({ a, b, c }, { g }) {
    const sc = Math.min(170 / (a + b * .5), 140 / (c + b * .5)), fw = a * sc, fh = c * sc, dx = b * sc * .5, dy = b * sc * .4, x = 200 - (fw + dx) / 2, y = 20 + dy;
    const front = [[x, y], [x + fw, y], [x + fw, y + fh], [x, y + fh]], top = [[x, y], [x + dx, y - dy], [x + fw + dx, y - dy], [x + fw, y]], side = [[x + fw, y], [x + fw + dx, y - dy], [x + fw + dx, y + fh - dy], [x + fw, y + fh]];
    let s = g(0, Pl(front, { fill: A, op: .15 }) + Pl(top, { fill: A, op: .28 }) + Pl(side, { fill: A, op: .08 }) + T(x + fw / 2, y + fh + 20, `${a} cm`) + T(x - 8, y + fh / 2 + 5, `${c} cm`, { anchor: 'end' }) + T(x + fw + dx / 2 + 10, y + fh - dy / 2 + 6, `${b} cm`, { anchor: 'start' }));
    s += g(1, Pl(top, { fill: B, op: .55, stroke: B }) + T(x + fw / 2 + dx / 2, y - dy / 2 + 5, `${a} × ${b} = ${a * b}`, { size: 12 }));
    let layers = ''; for (let i = 1; i < c && c <= 12; i++) layers += Ln(x, y + i * fh / c, x + fw, y + i * fh / c, { w: .9, stroke: B }) + Ln(x + fw, y + i * fh / c, x + fw + dx, y + i * fh / c - dy, { w: .9, stroke: B });
    s += g(2, layers + T(200, 210, `${a * b} per layer × ${c} layers = ${a * b * c} cm³`, { size: 14, fill: A }));
    return { h: 218, s, label: `Cuboid ${a} by ${b} by ${c}` };
  },
  // Compound L-shape: split into two rectangles A and B, pull them apart, find each area, add.
  lshape({ W, H, cw, ch }, { g, stage }) {
    const sc = Math.min(140 / W, 140 / H), x = 20, y = 22, w = W * sc, h = H * sc, aw = (W - cw) * sc, bw = cw * sc, bh = (H - ch) * sc, chs = ch * sc;
    const L = [[x, y], [x + aw, y], [x + aw, y + chs], [x + w, y + chs], [x + w, y + h], [x, y + h]];
    let s = g(0, Rc(x + aw, y, bw, chs, { dash: '4 4', w: 1.2, op: .5 }) + T(x + aw + bw / 2, y + chs / 2 + 4, 'cut', { size: 10, weight: 600 }) +
      Pl(L, { fill: 'currentColor', op: .06, w: 2.5 }) + T(x + w / 2, y + h + 18, `${W} cm`) + T(x - 6, y + h / 2 + 5, `${H}`, { anchor: 'end' }) +
      T(x + aw + bw / 2, y - 6, `${cw}`, { size: 12 }) + T(x + w + 6, y + chs / 2 + 4, `${ch}`, { anchor: 'start', size: 12 }));
    // 1: split line and colour the two parts
    s += g(1, Rc(x, y, aw, h, { fill: A, op: .35, w: 0 }) + Rc(x + aw, y + chs, bw, bh, { fill: B, op: .35, w: 0 }) + Ln(x + aw, y + chs, x + aw, y + h, { dash: '6 4', w: 2.5, stroke: C }) +
      T(x + aw / 2, y + h / 2 + 7, 'A', { size: 22, fill: A }) + T(x + aw + bw / 2, y + chs + bh / 2 + 7, 'B', { size: 20, fill: B }));
    // 2: the two pieces drawn separately, with their own side lengths
    const px = 210, gap = 22;
    s += g(2, Ar(x + w + 16, y + 10, px - 6, y + 10, { stroke: C }) +
      Rc(px, y, aw, h, { fill: A, op: .35, stroke: A, w: 2.5 }) + T(px + aw / 2, y + h / 2 + 7, 'A', { size: 22, fill: A }) + T(px + aw / 2, y + h + 18, `${W - cw}`, { fill: A, size: 13 }) + T(px - 5, y + h / 2 + 5, `${H}`, { anchor: 'end', fill: A, size: 13 }) +
      Rc(px + aw + gap, y + chs, bw, bh, { fill: B, op: .35, stroke: B, w: 2.5 }) + T(px + aw + gap + bw / 2, y + chs + bh / 2 + 7, 'B', { size: 20, fill: B }) + T(px + aw + gap + bw / 2, y + h + 18, `${cw}`, { fill: B, size: 13 }) + T(px + aw + gap + bw + 5, y + chs + bh / 2 + 5, `${H - ch}`, { anchor: 'start', fill: B, size: 13 }) +
      T(x + aw / 2, y - 6, `${W - cw}`, { fill: A, size: 12 }));
    const ry = y + h + 44;
    s += g(3, T(200, ry, `Area A = ${W - cw} × ${H} = ${(W - cw) * H} cm²`, { fill: A, size: 14 }));
    s += g(4, T(200, ry + 20, `Area B = ${cw} × ${H - ch} = ${cw * (H - ch)} cm²`, { fill: B, size: 14 }));
    s += g(5, Rc(80, ry + 29, 240, 26, { fill: '#000', op: .3, w: 0, rx: 8 }) + T(200, ry + 47, `A + B = ${(W - cw) * H} + ${cw * (H - ch)} = ${W * H - cw * ch} cm²`, { size: 15, fill: '#FFE27A' }));
    return { h: stage >= 3 ? ry + 62 : y + h + 30, s, label: `L-shape split into rectangles A and B` };
  },
  'tri-angles'({ a, b }, { g, stage }) {
    const ra = a * Math.PI / 180, rb = b * Math.PI / 180, cc = Math.PI - ra - rb; const side = Math.sin(rb) / Math.sin(cc); // law of sines, base = 1
    const p = [0, 0], q = [1, 0], r = [side * Math.cos(ra), -side * Math.sin(ra)];
    const xs = [p[0], q[0], r[0]], ys = [p[1], q[1], r[1]]; const mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys);
    const sc = Math.min(260 / (mxx - mnx), 150 / (0 - mny)); const M = v => [70 + (v[0] - mnx) * sc + (260 - (mxx - mnx) * sc) / 2, 175 + v[1] * sc];
    const P1 = M(p), P2 = M(q), P3 = M(r);
    let s = g(0, Pl([P1, P2, P3], { fill: A, op: .12, w: 2.5 }) + T(...bisect(P1, P2, P3, 34), `${a}°`, { size: 14 }) + T(...bisect(P2, P1, P3, 34), `${b}°`, { size: 14 }));
    s += g(0, T(...bisect(P3, P1, P2, 30).map((v, i) => i ? v + 5 : v), '?', { size: 16, fill: C }), 3);
    s += g(1, Arc(P1, P2, P3, 20, { stroke: A }) + Arc(P2, P1, P3, 20, { stroke: B }) + Arc(P3, P1, P2, 16, { stroke: C }) + T(200, 205, `${a}° + ${b}° + ? = 180°`, { size: 14 }));
    s += g(3, T(...bisect(P3, P1, P2, 30).map((v, i) => i ? v + 5 : v), `${180 - a - b}°`, { size: 15, fill: '#FFE27A' }));
    return { h: 215, s, label: `Triangle with angles ${a} and ${b}`, stage };
  },
  'line-angles'({ a }, { g }) {
    const O = [200, 160], r = 110, ra = a * Math.PI / 180, R = [O[0] + r * Math.cos(ra), O[1] - r * Math.sin(ra)];
    let s = g(0, Ln(40, 160, 360, 160, { w: 3 }) + Ln(O[0], O[1], R[0], R[1], { w: 3 }) + Arc(O, [360, 160], R, 32, { stroke: A }) + T(...bisect(O, [360, 160], R, 50), `${a}°`) + Arc(O, R, [40, 160], 26, { stroke: C }) + T(...bisect(O, R, [40, 160], 46), 'x', { fill: C, size: 16 }));
    s += g(1, P(`M${O[0] + 70} 160 A70 70 0 0 0 ${O[0] - 70} 160`, { stroke: B, w: 2, dash: '5 4' }) + T(200, 82, '180° on a straight line', { fill: B, size: 13 }));
    s += g(2, T(200, 195, `x = 180° − ${a}° = ${180 - a}°`, { size: 15, fill: '#FFE27A' }));
    return { h: 205, s, label: `Angles on a straight line` };
  },
  iso({ top }, { g }) {
    const t = top / 2 * Math.PI / 180; let hh = 140, hb = hh * Math.tan(t); if (hb > 150) { hb = 150; hh = hb / Math.tan(t); }
    const P1 = [200, 175 - hh], P2 = [200 - hb, 175], P3 = [200 + hb, 175], base = (180 - top) / 2;
    const tick = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); const nx = -dy / l * 6, ny = dx / l * 6; return Ln(m[0] - nx, m[1] - ny, m[0] + nx, m[1] + ny, { w: 2.5, stroke: B }); };
    let s = g(0, Pl([P1, P2, P3], { fill: A, op: .12, w: 2.5 }) + tick(P1, P2) + tick(P1, P3) + T(200, P1[1] + 34, `${top}°`, { size: 13 }));
    s += g(0, T(...bisect(P2, P1, P3, 32), '?', { fill: C }) + T(...bisect(P3, P1, P2, 32), '?', { fill: C }), 3);
    s += g(1, Arc(P2, P3, P1, 18, { stroke: B }) + Arc(P3, P1, P2, 18, { stroke: B }) + T(200, 198, 'equal sides → equal base angles', { size: 12, fill: B }));
    s += g(2, T(330, 60, `180 − ${top}`, { size: 13, anchor: 'middle' }) + T(330, 78, `= ${180 - top}°`, { size: 13 }));
    s += g(3, T(...bisect(P2, P1, P3, 32), `${base}°`, { fill: '#FFE27A', size: 13 }) + T(...bisect(P3, P1, P2, 32), `${base}°`, { fill: '#FFE27A', size: 13 }));
    return { h: 210, s, label: `Isosceles triangle` };
  },
  polygon({ n, name }, { g }) {
    const cx = 120, cy = 110, r = 85, pts = Array.from({ length: n }, (_, i) => [cx + r * Math.cos(-Math.PI / 2 + i * 2 * Math.PI / n), cy + r * Math.sin(-Math.PI / 2 + i * 2 * Math.PI / n)]);
    const total = (n - 2) * 180;
    let s = g(0, Pl(pts, { fill: A, op: .1, w: 2.5 }) + T(310, 40, `regular ${name}`, { size: 14 }) + T(310, 60, `${n} sides`, { size: 13 }));
    let tris = ''; for (let i = 1; i < n - 1; i++) tris += Pl([pts[0], pts[i], pts[i + 1]], { fill: i % 2 ? A : B, op: .3, w: 1.2 });
    s += g(1, tris + T(310, 100, `${n - 2} triangles`, { fill: A, size: 14 }) + T(310, 120, `${n - 2} × 180° = ${total}°`, { size: 14 }));
    s += g(2, Arc(pts[1], pts[0], pts[2], 20, { stroke: C, w: 3 }) + T(310, 160, `${total}° ÷ ${n}`, { size: 14 }) + T(310, 182, `= ${total / n}° each`, { size: 15, fill: '#FFE27A' }));
    return { h: 205, s, label: `Regular ${name}` };
  },
  // Fraction of an amount: bar model
  fbar({ n, d, amt }, { g }) {
    const x = 30, w = 340, y = 70, h = 44, pw = w / d, k = amt / d;
    let s = g(0, Rc(x, y, w, h, { fill: 'currentColor', op: .06, w: 2.5 }) + Brace(x, x + w, y - 6, `${amt}`));
    let parts = ''; for (let i = 1; i < d; i++) parts += Ln(x + i * pw, y, x + i * pw, y + h, { w: 2 });
    for (let i = 0; i < d; i++) parts += T(x + pw * i + pw / 2, y + h / 2 + 5, `${k}`, { size: pw < 34 ? 11 : 14 });
    s += g(1, parts + T(200, y + h + 24, `${amt} ÷ ${d} = ${k} in each part`, { size: 13, fill: B }));
    s += g(2, Rc(x, y, pw * n, h, { fill: A, op: .45, w: 0 }) + Brace(x, x + pw * n, y + h + 32, `${n}/${d} = ${n} × ${k} = ${n * k}`, { below: true, stroke: A }));
    return { h: 175, s, label: `Bar split into ${d} parts` };
  },
  // Equivalent fractions: the same shaded length, cut into fewer, bigger parts
  'fbar-eq'({ a, b, k }, { g }) {
    const x = 30, w = 340, h = 36, N = b * k, pw = w / N, bw = w / b;
    let top = Rc(x, 40, pw * a * k, h, { fill: A, op: .45, w: 0 }) + Rc(x, 40, w, h, { w: 2.5 }); for (let i = 1; i < N; i++) top += Ln(x + i * pw, 40, x + i * pw, 40 + h, { w: N > 40 ? .6 : 1 });
    let s = g(0, top + T(x - 6, 64, `${a * k}/${N}`, { anchor: 'end', size: 12 }));
    let grp = ''; for (let i = 1; i < b; i++) grp += Ln(x + i * bw, 34, x + i * bw, 82, { w: 3.5, stroke: C });
    s += g(1, grp + T(200, 100, `groups of ${k}`, { size: 13, fill: C }));
    let bot = Rc(x, 120, bw * a, h, { fill: A, op: .45, w: 0 }) + Rc(x, 120, w, h, { w: 2.5 }); for (let i = 1; i < b; i++) bot += Ln(x + i * bw, 120, x + i * bw, 120 + h);
    s += g(2, bot + T(x - 6, 144, `${a}/${b}`, { anchor: 'end', size: 13, fill: A }) + T(200, 178, 'same amount shaded', { size: 12 }));
    return { h: 188, s, label: `Equivalent fractions` };
  },
  'fbar-add'({ n1, d1, n2: m2, d2, L }, { g }) {
    const top = n1 * L / d1 + m2 * L / d2, two = top > L, W1 = two ? 135 : 270, x = 40, h = 30, pw = W1 / L;
    const bar = (y, n, d, col) => { let s = Rc(x, y, W1 * n / d, h, { fill: col, op: .45, w: 0 }) + Rc(x, y, W1, h, { w: 2.2 }); for (let i = 1; i < d; i++) s += Ln(x + i * W1 / d, y, x + i * W1 / d, y + h, { w: 1.6 }); return s; };
    const fine = y => { let s = ''; for (let i = 1; i < L; i++) s += Ln(x + i * pw, y, x + i * pw, y + h, { w: .8, dash: '3 2' }); return s; };
    let s = g(0, bar(20, n1, d1, A) + T(x - 6, 40, `${n1}/${d1}`, { anchor: 'end', size: 12 }) + bar(64, m2, d2, B) + T(x - 6, 84, `${m2}/${d2}`, { anchor: 'end', size: 12 }));
    s += g(1, fine(20) + fine(64) + T(two ? x + 2 * W1 + 22 : x + W1 + 10, 62, `cut into ${L}ths`, { anchor: 'start', size: 12, fill: C }));
    s += g(2, T(x + W1 + 10, 40, `= ${n1 * L / d1}/${L}`, { anchor: 'start', size: 13, fill: A }) + T(x + W1 + 10, 84, `= ${m2 * L / d2}/${L}`, { anchor: 'start', size: 13, fill: B }));
    const a1 = n1 * L / d1; let comb = '';
    for (let i = 0; i < top; i++) { const wi = Math.floor(i / L), j = i % L; comb += Rc(x + wi * (W1 + 12) + j * pw, 120, pw, h, { fill: i < a1 ? A : B, op: .5, w: .8 }); }
    comb += Rc(x, 120, W1, h, { w: 2.2 }); if (two) comb += Rc(x + W1 + 12, 120, W1, h, { w: 2.2 });
    s += g(3, comb + T(200, 172, `${a1} + ${m2 * L / d2} = ${top} parts of ${L}`, { size: 13 }));
    return { h: 182, s, label: `Adding fractions` };
  },
  // Percentages: 10 blocks of 10%
  'pct-bar'({ p, base, mode = 'of' }, { g }) {
    const x = 30, w = 340, y = 66, h = 40, tw = w / 10, ten = base / 10, ans = base * p / 100;
    let s = g(0, Rc(x, y, w, h, { fill: 'currentColor', op: .06, w: 2.5 }) + Brace(x, x + w, y - 6, `100% = ${mode === 'of' ? '' : '£'}${fm(base)}`));
    let tens = ''; for (let i = 1; i < 10; i++) tens += Ln(x + i * tw, y, x + i * tw, y + h, { w: 1.4 });
    for (let i = 0; i < 10; i++) tens += T(x + tw * i + tw / 2, y + h / 2 + 5, fm(n2(ten)), { size: ten >= 100 ? 10 : 12 });
    s += g(1, tens + T(x + tw / 2, y + h + 16, '10%', { size: 11, fill: B }));
    if (mode === 'of') {
      s += g(2, Rc(x, y, tw * p / 10, h, { fill: A, op: .5, w: 0 }));
      s += g(3, Brace(x, x + tw * p / 10, y + h + 40, `${p}% = ${fm(ans)}`, { below: true, stroke: A }));
    } else {
      s += g(1, Rc(x, y, tw * p / 10, h, { fill: C, op: .45, w: 0 }) + T(x + tw * p / 20, y + h + 32, `−${p}% = £${fm(ans)}`, { fill: C, size: 12 }));
      s += g(2, Rc(x + tw * p / 10, y, w - tw * p / 10, h, { fill: B, op: .35, w: 0 }) + Brace(x + tw * p / 10, x + w, y + h + 40, `sale price £${fm(base - ans)}`, { below: true, stroke: B }));
    }
    return { h: 172, s, label: `Percentage bar` };
  },
  grid100({ f, d, p }, { g }) {
    const pv = parseFloat(p), x = 30, y = 15, c = 16; let cells = '';
    for (let i = 0; i < 100; i++) { const r = Math.floor(i / 10), k = i % 10; const fill = i < Math.floor(pv) ? 1 : i < pv ? .5 : 0; if (fill) cells += Rc(x + k * c, y + r * c, c * (fill === .5 ? .5 : 1), c, { fill: A, op: .6, w: 0 }); }
    let grid = Rc(x, y, 160, 160, { w: 2.2 }); for (let i = 1; i < 10; i++) grid += Ln(x + i * c, y, x + i * c, y + 160, { w: .6 }) + Ln(x, y + i * c, x + 160, y + i * c, { w: .6 });
    let s = g(0, grid + T(290, 50, `${f}`, { size: 22 }));
    s += g(1, cells + T(290, 80, `= ${pv}/100`, { size: 15, fill: A }));
    s += g(2, T(290, 112, `= ${d}`, { size: 15, fill: B }));
    s += g(3, T(290, 146, `= ${p}`, { size: 18, fill: '#FFE27A' }));
    return { h: 185, s, label: `Hundred square` };
  },
  'ratio-bar'({ a, b, k, tot, names }, { g }) {
    const bw = Math.min(42, 260 / Math.max(a, b)), x = 80;
    const row = (y, n, col, lab) => { let s = T(x - 10, y + 21, lab, { anchor: 'end', size: 13 }); for (let i = 0; i < n; i++) s += Rc(x + i * bw, y, bw, 30, { fill: col, op: .4, stroke: col, w: 2 }); return s; };
    const val = (y, n) => { let s = ''; for (let i = 0; i < n; i++) s += T(x + i * bw + bw / 2, y + 20, `${k}`, { size: bw < 30 ? 10 : 13 }); return s; };
    let s = g(0, row(30, a, A, names[0]) + row(80, b, B, names[1]) + P(`M${x + Math.max(a, b) * bw + 14} 30 h8 V110 h-8`, { w: 1.8 }) + T(x + Math.max(a, b) * bw + 30, 75, `${tot}`, { anchor: 'start' }));
    s += g(1, T(200, 168, `${a} + ${b} = ${a + b} parts`, { size: 14 }));
    s += g(2, val(30, a) + val(80, b) + T(200, 188, `1 part = ${tot} ÷ ${a + b} = ${k}`, { size: 14, fill: B }));
    s += g(3, Brace(x, x + b * bw, 116, `${names[1]}: ${b} × ${k} = ${b * k}`, { below: true, stroke: '#FFE27A' }));
    return { h: 198, s, label: `Ratio bar model` };
  },
  unitary({ n, cost, m, unit = 'p' }, { g }) {
    const one = cost / n, bw = Math.min(38, 330 / Math.max(n, m)), x = 35;
    let top = ''; for (let i = 0; i < n; i++) top += Rc(x + i * bw, 36, bw, 30, { fill: A, op: .35, stroke: A });
    let s = g(0, top + Brace(x, x + n * bw, 30, `${n} cost ${fm(cost)}${unit}`));
    s += g(1, Rc(x, 36, bw, 30, { fill: C, op: .5, stroke: C, w: 3 }) + T(x + bw / 2, 86, `1 = ${fm(one)}${unit}`, { fill: C, size: 13, anchor: 'start' }));
    let bot = ''; for (let i = 0; i < m; i++) bot += Rc(x + i * bw, 110, bw, 30, { fill: B, op: .35, stroke: B }) + (bw > 26 ? T(x + i * bw + bw / 2, 130, fm(one), { size: 10 }) : '');
    s += g(2, bot + Brace(x, x + m * bw, 146, `${m} × ${fm(one)} = ${fm(one * m)}${unit}`, { below: true, stroke: '#FFE27A' }));
    return { h: 180, s, label: `Unitary method` };
  },
  balance({ a, b, rhs }, { g, stage }) {
    const beam = Ln(60, 92, 340, 92, { w: 4 }) + Pl([[200, 96], [184, 150], [216, 150]], { fill: 'currentColor', op: .2 }) + Ln(150, 150, 250, 150, { w: 3 });
    const pan = cx => P(`M${cx - 55} 92 l10 50 h90 l10 -50`, { w: 1.5, dash: '3 3' });
    const xs = (cx, n) => { const bw = Math.min(22, 100 / n); let s = ''; for (let i = 0; i < n; i++) s += Rc(cx - n * bw / 2 + i * bw, 112, bw - 2, 26, { fill: A, op: .5, stroke: A, w: 1.5, rx: 3 }) + (bw > 16 ? T(cx - n * bw / 2 + i * bw + bw / 2 - 1, 130, 'x', { size: 11 }) : ''); return s; };
    let s = g(0, beam + pan(110) + pan(290));
    s += g(0, xs(95, a) + Rc(140, 108, 30, 30, { fill: B, op: .5, stroke: B, rx: 3 }) + T(155, 128, `${b}`, { size: 12 }) + Rc(260, 108, 60, 30, { fill: B, op: .5, stroke: B, rx: 3 }) + T(290, 128, `${rhs}`, { size: 13 }) + T(200, 40, `${a}x + ${b} = ${rhs}`, { size: 16 }), 1);
    s += g(1, xs(110, a) + Rc(260, 108, 60, 30, { fill: B, op: .5, stroke: B, rx: 3 }) + T(290, 128, `${rhs - b}`, { size: 13 }) + T(200, 40, `take ${b} from both sides: ${a}x = ${rhs - b}`, { size: 14, fill: C }), 2);
    s += g(2, xs(110, 1) + T(290, 128, `${(rhs - b) / a}`, { size: 15 }) + Rc(265, 108, 50, 30, { fill: B, op: .5, stroke: B, rx: 3 }) + T(200, 40, `÷ ${a} both sides: x = ${(rhs - b) / a}`, { size: 15, fill: '#FFE27A' }));
    return { h: 160, s, label: `Balance scales`, stage };
  },
  // A sequence of boxes with jump arrows. ops: labels for each jump; alt: two interleaved sequences
  seq({ terms, ops, ans, alt = false, ansStage = 2, under = null, underStage = 2, qtag = '' }, { g }) {
    const n = terms.length + 1, bw = Math.min(56, 340 / n - 8), gap = (360 - n * bw) / (n - 1), x = 20, y = 70, cx = i => x + i * (bw + gap) + bw / 2;
    let boxes = ''; terms.forEach((t, i) => { boxes += Rc(cx(i) - bw / 2, y, bw, 34, { fill: 'currentColor', op: .07, rx: 6 }) + T(cx(i), y + 23, fm(t), { size: bw < 44 ? 12 : 15 }); });
    let s = g(0, boxes + Rc(cx(n - 1) - bw / 2, y, bw, 34, { fill: A, op: .25, stroke: A, rx: 6 }));
    s += g(0, T(cx(n - 1), y + 23, '?', { fill: A, size: 16 }), ansStage);
    let jumps = ''; for (let i = 0; i < n - 1 - (alt ? 1 : 0); i++) { const j = alt ? i + 2 : i + 1; if (j > n - 1) break; const below = alt && i % 2 === 1; jumps += Jump(cx(i) + (alt ? 0 : bw / 4), cx(j) - (alt ? 0 : bw / 4), below ? y + 34 : y, ops[i] ?? '', { below, stroke: below ? B : A, h: alt ? 26 : 20, size: 12 }); }
    s += g(1, jumps);
    if (qtag) s += g(0, T(cx(n - 1), y + 50, qtag, { size: 12, fill: A }));
    if (under) s += g(underStage, under.map((u, i) => T(cx(i), y + 54, u, { size: 11, fill: B })).join('') + T(cx(0) - bw / 2, y + 74, 'rule check', { size: 10, anchor: 'start', fill: B }));
    s += g(ansStage, T(cx(n - 1), y + 23, fm(ans), { fill: '#FFE27A', size: bw < 44 ? 12 : 15 }));
    return { h: 150, s, label: `Sequence` };
  },
  timeline({ h, m, eh, em }, { g }) {
    const t0 = h * 60 + m, t1 = eh * 60 + em, X = t => 30 + (t - t0) / (t1 - t0) * 340, pad = v => String(v).padStart(2, '0'), y = 110;
    let s = g(0, Ln(20, y, 380, y, { w: 2.5 }) + Ln(X(t0), y - 8, X(t0), y + 8, { w: 2.5 }) + Ln(X(t1), y - 8, X(t1), y + 8, { w: 2.5 }) + T(X(t0), y + 26, `${pad(h)}:${pad(m)}`, { size: 13 }) + T(X(t1), y + 26, `${pad(eh)}:${pad(em)}`, { size: 13 }));
    const nh = (h + 1) * 60; s += g(1, Ln(X(nh), y - 6, X(nh), y + 6) + T(X(nh), y + 26, `${pad(h + 1)}:00`, { size: 11 }) + Jump(X(t0), X(nh), y, `${60 - m} min`, { stroke: A }));
    let hours = ''; for (let k = h + 1; k < eh; k++) hours += Ln(X((k + 1) * 60), y - 6, X((k + 1) * 60), y + 6) + Jump(X(k * 60), X((k + 1) * 60), y, '60', { stroke: B, h: 16 });
    s += g(2, hours + (em ? Jump(X(eh * 60), X(t1), y, `${em}`, { stroke: D, h: 16 }) : ''));
    s += g(3, T(200, 170, `${60 - m} + ${(eh - h - 1) * 60} + ${em} = ${t1 - t0} minutes`, { size: 14, fill: '#FFE27A' }));
    return { h: 180, s, label: `Time number line` };
  },
  pv({ s: str, i }, { g }) {
    const HEAD = ['M', 'HTh', 'TTh', 'Th', 'H', 'T', 'O'], n = str.length, cw = Math.min(50, 340 / n), x = 200 - n * cw / 2, place = n - 1 - i;
    let cells = ''; for (let k = 0; k < n; k++) cells += Rc(x + k * cw, 70, cw, 44, { fill: k === i ? A : 'currentColor', op: k === i ? .3 : .05 }) + T(x + k * cw + cw / 2, 100, str[k], { size: 20 });
    let s = g(0, cells);
    let heads = ''; for (let k = 0; k < n; k++) heads += Rc(x + k * cw, 40, cw, 28, { fill: B, op: .25, stroke: B, w: 1.2 }) + T(x + k * cw + cw / 2, 59, HEAD[7 - n + k], { size: 11, fill: B });
    s += g(1, heads);
    s += g(2, Rc(x + i * cw, 40, cw, 74, { stroke: C, w: 3.5 }));
    s += g(3, T(200, 146, `${str[i]} × ${fm(10 ** place)} = ${fm(+str[i] * 10 ** place)}`, { size: 16, fill: '#FFE27A' }));
    return { h: 158, s, label: `Place value chart` };
  },
  'nl-round'({ v, lo, hi, ans, vl, lol, hil }, { g }) {
    const X = t => 40 + (t - lo) / (hi - lo) * 320, y = 100;
    let s = g(0, Ln(30, y, 370, y, { w: 2.5 }));
    s += g(1, Ln(X(lo), y - 10, X(lo), y + 10, { w: 2.5 }) + Ln(X(hi), y - 10, X(hi), y + 10, { w: 2.5 }) + T(X(lo), y - 16, lol, { size: 13 }) + T(X(hi), y - 16, hil, { size: 13 }));
    s += g(2, Ln(X((lo + hi) / 2), y - 7, X((lo + hi) / 2), y + 7, { stroke: B }) + T(X((lo + hi) / 2), y + 26, 'halfway', { size: 11, fill: B }) + Ar(X(v), y - 46, X(v), y - 6, { stroke: C }) + T(X(v), y - 52, vl, { size: 13, fill: C }));
    s += g(3, Jump(X(v), X(ans), y, `nearer ${Math.abs(ans - hi) < Math.abs(ans - lo) ? hil : lol}`, { below: true, stroke: '#FFE27A', h: 26 }));
    return { h: 170, s, label: `Rounding number line` };
  },
  column({ a, b, op }, { g }) {
    const A1 = String(a), B1 = String(b), R1 = String(op === '+' ? a + b : a - b), n = Math.max(A1.length, B1.length, R1.length), cw = 30, x = 200 + n * cw / 2, col = k => x - (k + .5) * cw;
    const row = (s, y, o = {}) => s.split('').reverse().map((d, k) => T(col(k), y, d, { size: 22, ...o })).join('');
    const H = ['O', 'T', 'H', 'Th', 'TTh', 'HTh'];
    let s = g(0, row(A1, 60) + row(B1, 95) + T(col(n - 1) - 30, 95, op, { size: 22 }) + Ln(col(n - 1) - 40, 108, x + 6, 108, { w: 2.5 }) + Ln(col(n - 1) - 40, 150, x + 6, 150, { w: 2.5 }));
    let heads = ''; for (let k = 0; k < n; k++) heads += T(col(k), 26, H[k], { size: 11, fill: B }) + (k ? Ln(x - k * cw, 34, x - k * cw, 150, { w: .8, dash: '3 3', stroke: B }) : '');
    s += g(1, heads);
    let marks = '', carry = 0;
    for (let k = 0; k < n; k++) {
      const da = +(A1[A1.length - 1 - k] || 0), db = +(B1[B1.length - 1 - k] || 0);
      if (op === '+') { const sum = da + db + carry; carry = sum >= 10 ? 1 : 0; if (carry && k + 1 < n) marks += T(col(k + 1) + 2, 145, '1', { size: 12, fill: C }); }
      else { const top = da - carry; carry = top < db ? 1 : 0; if (carry) marks += T(col(k) - 9, 42, '¹', { size: 14, fill: C }) + Ln(col(k + 1) - 8, 48, col(k + 1) + 8, 66, { stroke: C, w: 1.5 }); }
    }
    s += g(2, marks);
    s += g(3, row(R1, 138, { fill: '#FFE27A' }));
    return { h: 160, s, label: `Column method` };
  },
  'grid-mult'({ a, b }, { g }) {
    const t = Math.floor(a / 10) * 10, o = a % 10, x = 80, y = 50, tw = 150, ow = o ? 90 : 0;
    let s = g(0, T(200, 26, `${a} × ${b}`, { size: 18 }));
    s += g(1, Rc(x, y, tw, 60, { fill: A, op: .2, stroke: A }) + (o ? Rc(x + tw, y, ow, 60, { fill: B, op: .2, stroke: B }) : '') + T(x + tw / 2, y - 8, `${t}`, { fill: A }) + (o ? T(x + tw + ow / 2, y - 8, `${o}`, { fill: B }) : '') + T(x - 10, y + 36, `${b}`, { anchor: 'end' }) + T(x - 22, y + 36, '×', { anchor: 'end', size: 12 }));
    s += g(2, T(x + tw / 2, y + 36, fm(t * b), { size: 16, fill: A }) + (o ? T(x + tw + ow / 2, y + 36, fm(o * b), { size: 16, fill: B }) : ''));
    s += g(3, T(200, 150, `${fm(t * b)} + ${fm(o * b)} = ${fm(a * b)}`, { size: 16, fill: '#FFE27A' }));
    return { h: 162, s, label: `Grid method` };
  },
  share({ total, parts, each }, { g }) {
    const x = 30, w = 340, y = 60, h = 40, pw = w / parts;
    let s = g(0, Rc(x, y, w, h, { fill: 'currentColor', op: .06, w: 2.5 }) + Brace(x, x + w, y - 6, fm(total)));
    let lines = ''; for (let i = 1; i < parts; i++) lines += Ln(x + i * pw, y, x + i * pw, y + h);
    s += g(1, lines + T(200, y + h + 22, `${parts} equal groups`, { size: 13, fill: B }));
    let vals = ''; for (let i = 0; i < parts; i++) vals += T(x + i * pw + pw / 2, y + h / 2 + 5, fm(each), { size: pw < 34 ? 10 : 13 });
    s += g(2, vals);
    s += g(3, Rc(x, y, pw, h, { fill: A, op: .45, stroke: A, w: 2.5 }) + T(200, y + h + 44, `each = ${fm(each)}; check ${fm(each)} × ${parts} = ${fm(total)}`, { size: 13, fill: '#FFE27A' }));
    return { h: 160, s, label: `Sharing into equal groups` };
  },
  // Bar chart for mean / median / range
  bars({ nums, kind }, { g, stage }) {
    const n = nums.length, mx = Math.max(...nums), x = 30, cw = kind === 'median' ? 320 : 280, bw = cw / n, base = 160, sc = 120 / mx, sorted = nums.slice().sort((p, q) => p - q);
    const chart = (arr, hi = {}) => arr.map((v, i) => Rc(x + i * bw + 6, base - v * sc, bw - 12, v * sc, { fill: hi[i] || D, op: hi[i] ? .7 : .4, stroke: hi[i] || D, w: 1.5, rx: 3 }) + T(x + i * bw + bw / 2, base - v * sc - 6, v, { size: 12 })).join('');
    let s = g(0, Ln(x, base, x + cw + 4, base, { w: 2 }) + Ln(x, 30, x, base, { w: 2 }));
    if (kind === 'mean') {
      const T0 = nums.reduce((p, q) => p + q, 0), m = T0 / n;
      s += g(0, chart(nums));
      s += g(1, T(390, 40, `total ${T0}`, { size: 13, anchor: 'end', fill: A }));
      s += g(2, Ln(x, base - m * sc, x + cw + 4, base - m * sc, { stroke: '#FFE27A', w: 3, dash: '8 5' }) + T(x + cw + 8, base - m * sc + 4, `mean ${n2(m)}`, { size: 12, anchor: 'start', fill: '#FFE27A' }));
    } else if (kind === 'median') {
      s += g(0, chart(nums), 1);
      s += g(1, chart(sorted, stage >= 2 ? { [(n - 1) / 2]: '#F5A524' } : {}) + T(200, 194, 'in order, smallest → biggest', { size: 12, fill: B }));
      s += g(2, T(x + ((n - 1) / 2) * bw + bw / 2, base + 16, '▲ middle', { size: 11, fill: A }));
    } else {
      const hi = {}; hi[nums.indexOf(mx)] = A; hi[nums.indexOf(Math.min(...nums))] = B;
      s += g(0, chart(nums), 1); s += g(1, chart(nums, hi));
      const mn = Math.min(...nums), rx = x + cw + 14; s += g(2, Ln(rx, base - mx * sc, rx, base - mn * sc, { stroke: C, w: 3 }) + Ln(rx - 8, base - mx * sc, rx + 8, base - mx * sc, { stroke: C }) + Ln(rx - 8, base - mn * sc, rx + 8, base - mn * sc, { stroke: C }) + T(rx + 10, base - (mx + mn) / 2 * sc + 4, `range ${mx - mn}`, { size: 12, anchor: 'start', fill: C }));
    }
    return { h: 204, s, label: `Bar chart`, stage };
  },
  // Factor Venn diagram (HCF)
  venn({ a, b, fa, fb, H }, { g }) {
    const both = fa.filter(v => fb.includes(v)), oa = fa.filter(v => !both.includes(v)), ob = fb.filter(v => !both.includes(v));
    const pos = (i, len, cx, cy, w, k) => [cx + ((i % k) - (Math.min(k, len) - 1) / 2) * w / k, cy + Math.floor(i / k) * 17 - (Math.ceil(len / k) - 1) * 8.5];
    const place = (arr, cx, cy, w, k = 3) => arr.map((v, i) => T(...pos(i, arr.length, cx, cy, w, k), v, { size: 12, fill: v === H ? '#FFE27A' : 'currentColor' })).join('');
    let s = g(0, Ci(150, 95, 80, { fill: A, op: .12, stroke: A }) + Ci(250, 95, 80, { fill: B, op: .12, stroke: B }) + T(110, 14, `factors of ${a}`, { size: 12, fill: A }) + T(290, 14, `factors of ${b}`, { size: 12, fill: B }));
    s += g(1, place(oa, 118, 100, 84) + place(both, 200, 100, 48, 2));
    s += g(2, place(ob, 282, 100, 84));
    const hp = pos(both.indexOf(H), both.length, 200, 100, 48, 2);
    s += g(3, Ci(hp[0], hp[1] - 4, 13, { stroke: '#FFE27A', w: 2.5 }) + T(200, 192, `highest in both = ${H}`, { size: 13, fill: '#FFE27A' }));
    return { h: 200, s, label: `Venn diagram of factors` };
  },
  multiples({ a, b, L }, { g }) {
    const ra = Array.from({ length: L / a }, (_, i) => a * (i + 1)), rb = Array.from({ length: L / b }, (_, i) => b * (i + 1));
    const row = (arr, y, col) => { const w = Math.min(44, 300 / arr.length); return arr.map((v, i) => Rc(70 + i * w, y, w - 3, 26, { fill: col, op: v === L ? .6 : .2, stroke: col, w: 1.2, rx: 4 }) + T(70 + i * w + (w - 3) / 2, y + 18, v, { size: w < 30 ? 9 : 12 })).join(''); };
    let s = g(1, T(60, 48, `× ${a}`, { anchor: 'end', size: 13, fill: A }) + row(ra, 30, A));
    s += g(2, T(60, 98, `× ${b}`, { anchor: 'end', size: 13, fill: B }) + row(rb, 80, B));
    s += g(3, T(200, 140, `first in both lists: ${L}`, { size: 15, fill: '#FFE27A' }));
    s = g(0, T(200, 16, `multiples of ${a} and ${b}`, { size: 12 })) + s;
    return { h: 150, s, label: `Multiples` };
  },
  square({ n, c }, { g }) {
    const cs = Math.min(14, 120 / n); let grid = ''; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) grid += Rc(30 + j * cs, 30 + i * cs, cs - 1, cs - 1, { fill: A, op: .45, w: 0 });
    let s = g(0, T(200, 20, `${n}² + ${c}³`, { size: 16 }));
    s += g(1, grid + T(30 + n * cs / 2, 30 + n * cs + 18, `${n} × ${n} = ${n * n}`, { size: 13, fill: A }));
    const k = Math.min(18, 80 / c), x = 260, y = 60, f = c * k, d = c * k * .5;
    let cube = Pl([[x, y], [x + f, y], [x + f, y + f], [x, y + f]], { fill: B, op: .25, stroke: B }) + Pl([[x, y], [x + d, y - d * .8], [x + f + d, y - d * .8], [x + f, y]], { fill: B, op: .4, stroke: B }) + Pl([[x + f, y], [x + f + d, y - d * .8], [x + f + d, y + f - d * .8], [x + f, y + f]], { fill: B, op: .15, stroke: B });
    for (let i = 1; i < c; i++) cube += Ln(x + i * k, y, x + i * k, y + f, { w: .7, stroke: B }) + Ln(x, y + i * k, x + f, y + i * k, { w: .7, stroke: B });
    s += g(2, cube + T(x + f / 2, y + f + 20, `${c} × ${c} × ${c} = ${c ** 3}`, { size: 13, fill: B }));
    return { h: 175, s, label: `Square and cube numbers` };
  },
  // Function machine, then run it backwards with inverses
  flow({ a, b, out }, { g }) {
    const box = (x, y, t, col) => Rc(x, y, 70, 34, { fill: col, op: .3, stroke: col, rx: 8 }) + T(x + 35, y + 22, t, { size: 14 });
    const val = (x, y, t, col = 'currentColor') => T(x, y + 22, t, { size: 15, fill: col });
    let s = g(0, val(30, 30, '?', C) + Ar(48, 47, 88, 47) + box(92, 30, `× ${a}`, A) + Ar(166, 47, 206, 47) + box(210, 30, `+ ${b}`, B) + Ar(284, 47, 324, 47) + val(350, 30, `${out}`));
    s += g(1, T(200, 104, 'work backwards with the opposite operation', { size: 12, fill: C }) + val(350, 112, `${out}`) + Ar(326, 129, 286, 129, { stroke: C }) + box(212, 112, `− ${b}`, B) + Ar(208, 129, 168, 129, { stroke: C }) + box(94, 112, `÷ ${a}`, A) + Ar(90, 129, 50, 129, { stroke: C }));
    s += g(2, val(188, 140, `${out - b}`, B));
    s += g(3, val(30, 112, `${(out - b) / a}`, '#FFE27A'));
    return { h: 170, s, label: `Function machine` };
  },
  compare({ k, s: age, y, names }, { g }) {
    const bw = Math.min(50, 250 / (k + 1)), x = 70;
    let s = g(0, T(x - 8, 50, names[1], { anchor: 'end', size: 13 }) + Rc(x, 30, bw, 30, { fill: B, op: .4, stroke: B }) + T(x + bw / 2, 50, age, { size: 12 }) + T(x - 8, 110, names[0], { anchor: 'end', size: 13 }));
    let mum = ''; for (let i = 0; i < k; i++) mum += Rc(x + i * bw, 90, bw, 30, { fill: A, op: .4, stroke: A }) + T(x + i * bw + bw / 2, 110, age, { size: 12 });
    s += g(1, mum + T(x + k * bw + 10, 110, `= ${k * age}`, { anchor: 'start', size: 14, fill: A }));
    s += g(2, Rc(x + k * bw + 70, 90, 46, 30, { fill: D, op: .4, stroke: D }) + T(x + k * bw + 93, 110, `+${y}`, { size: 12 }) + T(200, 160, `${k * age} + ${y} = ${k * age + y}`, { size: 15, fill: '#FFE27A' }));
    return { h: 172, s, label: `Comparison bar model` };
  },
  groups({ kids, per, buses }, { g }) {
    const x = 20, w = 360, sc = w / (buses * per), y = 60;
    let s = g(0, Rc(x, y, kids * sc, 36, { fill: 'currentColor', op: .08, w: 2 }) + Brace(x, x + kids * sc, y - 6, `${kids} children`));
    let full = ''; for (let i = 0; i < buses - 1; i++) full += Rc(x + i * per * sc, y, per * sc, 36, { fill: B, op: .35, stroke: B, w: 1.5 });
    s += g(1, full + T(200, y + 56, `${buses - 1} full coaches of ${per}`, { size: 13, fill: B }));
    s += g(2, Rc(x + (buses - 1) * per * sc, y, per * sc, 36, { stroke: C, w: 2.5, dash: '5 3' }) + Rc(x + (buses - 1) * per * sc, y, (kids - (buses - 1) * per) * sc, 36, { fill: C, op: .45, w: 0 }) + T(200, y + 78, `${kids - (buses - 1) * per} left over still need a coach → ${buses}`, { size: 13, fill: '#FFE27A' }));
    return { h: 150, s, label: `Coaches` };
  },
  // VR letter codes: the alphabet with jump arrows
  'alpha-shift'({ w, code, k, w2, ans }, { g }) {
    const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', cw = 360 / 26, X = c => 20 + AL.indexOf(c) * cw + cw / 2, y = 78;
    let strip = ''; for (let i = 0; i < 26; i++) strip += Rc(20 + i * cw, y, cw, 22, { fill: 'currentColor', op: i % 2 ? .04 : .1, w: .5 }) + T(20 + i * cw + cw / 2, y + 16, AL[i], { size: 11 });
    let s = g(0, strip + T(200, 22, `${w} → ${code}`, { size: 16 }));
    const arcs = (word, out, below, col) => word.split('').map((c, i) => Math.abs(X(out[i]) - X(c)) > cw * 13 ? '' : Jump(X(c), X(out[i]), below ? y + 22 : y, i === 0 ? (k > 0 ? `+${k}` : `${k}`) : '', { below, stroke: col, h: 14, size: 11 })).join('');
    s += g(1, arcs(w.slice(0, 1), code.slice(0, 1), false, A));
    s += g(2, arcs(w.slice(1), code.slice(1), false, A));
    s += g(3, arcs(w2, ans, true, B) + T(200, 150, `${w2} → ${ans}`, { size: 16, fill: '#FFE27A' }));
    return { h: 160, s, label: `Alphabet code jumps` };
  }
};

/** Render a diagram. stage: which step we are on (99 = everything). anim: 'new' | 'all' | 'none'. */
export function renderDiagram(spec, stage = 99, { anim = 'none', cls = '' } = {}) {
  if (!spec || !TYPES[spec.type]) return '';
  try {
    const out = TYPES[spec.type](spec, { ...kit(stage, anim), stage });
    return `<svg class="dgm ${cls}" viewBox="0 0 400 ${Math.ceil(out.h)}" role="img" aria-label="${out.label}" xmlns="http://www.w3.org/2000/svg" font-family="inherit">${out.s}</svg>`;
  } catch (e) { return ''; }
}
export const DIAGRAM_TYPES = Object.keys(TYPES);

/* ---------- concept diagrams for the "big idea" scenes of each lesson ---------- */
export const CONCEPT = {
  'm-place-value': [{ type: 'pv', s: '45372', i: 1 }, null, { type: 'nl-round', v: 3470, lo: 3000, hi: 4000, ans: 3000, vl: '3,470', lol: '3,000', hil: '4,000' }],
  'm-calculation': [{ type: 'column', a: 3456, b: 2789, op: '+' }, { type: 'grid-mult', a: 34, b: 6 }, { type: 'share', total: 84, parts: 4, each: 21 }],
  'm-factors': [{ type: 'multiples', a: 4, b: 6, L: 12 }, null, { type: 'square', n: 4, c: 3 }],
  'm-fractions': [{ type: 'fbar-eq', a: 1, b: 2, k: 3 }, { type: 'fbar', n: 3, d: 4, amt: 20 }, { type: 'fbar-add', n1: 1, d1: 2, n2: 1, d2: 3, L: 6 }],
  'm-fdp': [{ type: 'grid100', f: '35/100', d: '0.35', p: '35%' }, { type: 'pct-bar', p: 10, base: 60 }, { type: 'pct-bar', p: 35, base: 60 }],
  'm-ratio': [{ type: 'ratio-bar', a: 2, b: 3, k: 4, tot: 20, names: ['Red', 'Blue'] }, { type: 'ratio-bar', a: 2, b: 3, k: 4, tot: 20, names: ['Red', 'Blue'] }, { type: 'unitary', n: 4, cost: 120, m: 7 }],
  'm-algebra': [null, { type: 'balance', a: 3, b: 4, rhs: 19 }, { type: 'seq', terms: [5, 8, 11, 14], ops: ['+3', '+3', '+3', '+3'], ans: 17 }],
  'm-measures': [null, { type: 'timeline', h: 9, m: 40, eh: 11, em: 15 }, null],
  'm-geometry': [{ type: 'line-angles', a: 130 }, { type: 'tri-angles', a: 60, b: 70 }, { type: 'polygon', n: 6, name: 'hexagon' }],
  'm-area': [{ type: 'rect', l: 8, w: 5, ask: 'perimeter' }, { type: 'rect', l: 8, w: 5, ask: 'area' }, { type: 'cuboid', a: 5, b: 3, c: 4 }],
  'm-statistics': [{ type: 'bars', nums: [4, 9, 6, 3, 8], kind: 'mean' }, { type: 'bars', nums: [4, 9, 6, 3, 8], kind: 'median' }, { type: 'bars', nums: [4, 9, 6, 3, 8], kind: 'range' }],
  'm-problem-solving': [null, { type: 'flow', a: 3, b: 5, out: 26 }, null],
  'v-letter-codes': [{ type: 'alpha-shift', w: 'CAT', code: 'ECV', k: 2, w2: 'DOG', ans: 'FQI' }, null, null],
  'v-number-series': [{ type: 'seq', terms: [3, 7, 11, 15, 19], ops: ['+4', '+4', '+4', '+4', '+4'], ans: 23 }, null, null]
};
/** Tip diagram for compound shapes, used in the area lesson's tip scene. */
export const TIP_DIAGRAM = { 'm-area': { type: 'lshape', W: 10, H: 8, cw: 4, ch: 3 } };
