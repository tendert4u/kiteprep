// Whiteboard document model: pure data + invertible operations. No DOM, so it runs (and is tested) in Node,
// is shared with the server for validation, and maps directly onto an op log for real-time sync later.
//
// doc   = { v: 1, pages: [page] }
// page  = { id, bg: 'plain'|'grid'|'graph'|'lined', w, h, items: [item], label? }
// item  = stroke  { id, t: 'stroke', tool: 'pen'|'hl', c, w, pts: [x, y, p, x, y, p, …] }
//       | shape   { id, t: 'line'|'arrow'|'rect'|'ellipse'|'tri', c, w, x1, y1, x2, y2 }
//       | text    { id, t: 'text', c, s, x, y, text }
//       | image   { id, t: 'image', src, x, y, w, h, bg?: true }   (bg = locked document page, e.g. from a PDF)

export const PAGE_W = 1600, PAGE_H = 1000;
export const BACKGROUNDS = { plain: 'Plain', grid: 'Squares', graph: 'Graph paper', lined: 'Lined' };
export const LIMITS = { pages: 40, itemsPerPage: 4000, pointsPerStroke: 6000, textLength: 2000, bytes: 3e6 };
const SHAPES = new Set(['line', 'arrow', 'rect', 'ellipse', 'tri']);

let counter = 0;
export const newId = (p = 'i') => `${p}${Date.now().toString(36)}${(counter++ % 1296).toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 6)}`;
export const newPage = (bg = 'grid', extra = {}) => ({ id: newId('p'), bg, w: PAGE_W, h: PAGE_H, items: [], ...extra });
export const createDoc = (bg = 'grid') => ({ v: 1, pages: [newPage(bg)] });
const clone = o => JSON.parse(JSON.stringify(o));
const pageOf = (doc, pid) => doc.pages.find(p => p.id === pid) || (() => { throw new Error('Unknown page ' + pid); })();

/** Apply one operation to the document (mutates). */
export function applyOp(doc, op) {
  switch (op.op) {
    case 'add': { const pg = pageOf(doc, op.page); const at = op.at ?? pg.items.length; pg.items.splice(at, 0, clone(op.item)); break; }
    case 'del': { const pg = pageOf(doc, op.page); const ids = new Set(op.items.map(x => x.item.id)); pg.items = pg.items.filter(it => !ids.has(it.id)); break; }
    case 'move': { const pg = pageOf(doc, op.page); const ids = new Set(op.ids); pg.items.forEach(it => { if (ids.has(it.id)) translate(it, op.dx, op.dy); }); break; }
    case 'set': { const pg = pageOf(doc, op.page); const i = pg.items.findIndex(it => it.id === op.id); if (i > -1) pg.items[i] = clone(op.after); break; }
    case 'addPage': doc.pages.splice(op.at ?? doc.pages.length, 0, clone(op.pg)); break;
    case 'delPage': doc.pages = doc.pages.filter(p => p.id !== op.pg.id); if (!doc.pages.length) doc.pages.push(newPage()); break;
    case 'bg': pageOf(doc, op.page).bg = op.after; break;
    case 'batch': op.ops.forEach(o => applyOp(doc, o)); break;
    default: throw new Error('Unknown op ' + op.op);
  }
  return doc;
}
/** The operation that undoes `op` (computed against the document *before* op is applied). */
export function inverse(doc, op) {
  switch (op.op) {
    case 'add': return { op: 'del', page: op.page, items: [{ item: op.item, at: op.at ?? pageOf(doc, op.page).items.length }] };
    case 'del': return { op: 'batch', ops: op.items.slice().sort((a, b) => a.at - b.at).map(x => ({ op: 'add', page: op.page, item: x.item, at: x.at })) };
    case 'move': return { ...op, dx: -op.dx, dy: -op.dy };
    case 'set': return { ...op, before: op.after, after: op.before };
    case 'addPage': return { op: 'delPage', pg: op.pg, at: op.at ?? doc.pages.length };
    case 'delPage': return { op: 'addPage', pg: op.pg, at: op.at };
    case 'bg': return { ...op, before: op.after, after: op.before };
    case 'batch': { const inv = []; const tmp = clone(doc); for (const o of op.ops) { inv.unshift(inverse(tmp, o)); applyOp(tmp, o); } return { op: 'batch', ops: inv }; }
  }
}
/** Build a 'del' op for item ids on a page (records positions so undo restores the stacking order). */
export function delOp(doc, pid, ids) {
  const pg = pageOf(doc, pid); const set = new Set(ids);
  const items = pg.items.map((item, at) => ({ item: clone(item), at })).filter(x => set.has(x.item.id));
  return items.length ? { op: 'del', page: pid, items } : null;
}
export const delPageOp = (doc, pid) => ({ op: 'delPage', pg: clone(pageOf(doc, pid)), at: doc.pages.findIndex(p => p.id === pid) });

/** Undo/redo history around a document. */
export class History {
  constructor(doc, { limit = 200 } = {}) { this.doc = doc; this.undoStack = []; this.redoStack = []; this.limit = limit; this.listeners = new Set(); }
  apply(op) { if (!op) return; const inv = inverse(this.doc, op); applyOp(this.doc, op); this.undoStack.push({ op, inv }); if (this.undoStack.length > this.limit) this.undoStack.shift(); this.redoStack = []; this.emit(op); }
  undo() { const e = this.undoStack.pop(); if (!e) return false; applyOp(this.doc, e.inv); this.redoStack.push(e); this.emit(e.inv); return true; }
  redo() { const e = this.redoStack.pop(); if (!e) return false; applyOp(this.doc, e.op); this.undoStack.push(e); this.emit(e.op); return true; }
  get canUndo() { return this.undoStack.length > 0; } get canRedo() { return this.redoStack.length > 0; }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(op) { this.listeners.forEach(fn => fn(op)); }
}

/* ---------- geometry ---------- */
export function translate(it, dx, dy) {
  if (it.t === 'stroke') { for (let i = 0; i < it.pts.length; i += 3) { it.pts[i] += dx; it.pts[i + 1] += dy; } }
  else if (SHAPES.has(it.t)) { it.x1 += dx; it.y1 += dy; it.x2 += dx; it.y2 += dy; }
  else { it.x += dx; it.y += dy; }
}
export function textSize(it) { const lines = String(it.text).split('\n'); return { w: Math.max(...lines.map(l => l.length), 1) * it.s * 0.56, h: lines.length * it.s * 1.25 }; }
export function bounds(it) {
  if (it.t === 'stroke') { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < it.pts.length; i += 3) { x0 = Math.min(x0, it.pts[i]); x1 = Math.max(x1, it.pts[i]); y0 = Math.min(y0, it.pts[i + 1]); y1 = Math.max(y1, it.pts[i + 1]); } const h = it.w / 2; return { x: x0 - h, y: y0 - h, w: x1 - x0 + it.w, h: y1 - y0 + it.w }; }
  if (SHAPES.has(it.t)) return { x: Math.min(it.x1, it.x2), y: Math.min(it.y1, it.y2), w: Math.abs(it.x2 - it.x1), h: Math.abs(it.y2 - it.y1) };
  if (it.t === 'text') { const s = textSize(it); return { x: it.x, y: it.y, w: s.w, h: s.h }; }
  return { x: it.x, y: it.y, w: it.w, h: it.h };
}
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
export const triPoints = it => [[(it.x1 + it.x2) / 2, Math.min(it.y1, it.y2)], [Math.max(it.x1, it.x2), Math.max(it.y1, it.y2)], [Math.min(it.x1, it.x2), Math.max(it.y1, it.y2)]];
/** Is (x, y) within r of the item's ink? */
export function hit(it, x, y, r = 6) {
  const tol = r + (it.w || 0) / 2;
  if (it.t === 'stroke') { const p = it.pts; if (p.length === 3) return Math.hypot(x - p[0], y - p[1]) <= tol; for (let i = 3; i < p.length; i += 3) if (segDist(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) <= tol) return true; return false; }
  if (it.t === 'line' || it.t === 'arrow') return segDist(x, y, it.x1, it.y1, it.x2, it.y2) <= tol;
  if (it.t === 'rect') { const b = bounds(it); const inX = x >= b.x - tol && x <= b.x + b.w + tol, inY = y >= b.y - tol && y <= b.y + b.h + tol; return inX && inY && (Math.abs(x - b.x) <= tol || Math.abs(x - b.x - b.w) <= tol || Math.abs(y - b.y) <= tol || Math.abs(y - b.y - b.h) <= tol); }
  if (it.t === 'ellipse') { const b = bounds(it), rx = b.w / 2, ry = b.h / 2; if (rx < 1 || ry < 1) return false; const d = Math.hypot((x - b.x - rx) / rx, (y - b.y - ry) / ry); return Math.abs(d - 1) * Math.min(rx, ry) <= tol; }
  if (it.t === 'tri') { const q = triPoints(it); return [0, 1, 2].some(i => segDist(x, y, ...q[i], ...q[(i + 1) % 3]) <= tol); }
  if (it.bg) return false; // locked document pages can't be erased or picked
  const b = bounds(it); return x >= b.x - r && x <= b.x + b.w + r && y >= b.y - r && y <= b.y + b.h + r;
}
/** Topmost item under the point (for select / text editing). */
export function pick(page, x, y, r = 8, filter = () => true) { for (let i = page.items.length - 1; i >= 0; i--) { const it = page.items[i]; if (!it.bg && filter(it) && (hit(it, x, y, r) || (it.t !== 'stroke' && !SHAPES.has(it.t) && inBox(bounds(it), x, y)))) return it; } return null; }
const inBox = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
/** Ids of items the eraser touches along a path of points [x, y, x, y, …]. */
export function eraseHits(page, path, r) { const out = new Set(); for (const it of page.items) { if (it.bg) continue; for (let i = 0; i < path.length; i += 2) if (hit(it, path[i], path[i + 1], r)) { out.add(it.id); break; } } return [...out]; }
/** Drop points that are too close together (keeps strokes small without changing their look). */
export function simplify(pts, min = 1.2) { if (pts.length <= 6) return pts.map(v => Math.round(v * 10) / 10); const out = [pts[0], pts[1], pts[2]]; for (let i = 3; i < pts.length - 3; i += 3) { const lx = out[out.length - 3], ly = out[out.length - 2]; if (Math.hypot(pts[i] - lx, pts[i + 1] - ly) >= min) out.push(pts[i], pts[i + 1], pts[i + 2]); } out.push(...pts.slice(-3)); return out.map((v, i) => i % 3 === 2 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10); }

/* ---------- validation (client load + server save) ---------- */
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const isColor = v => typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v);
export function validateDoc(doc) {
  const err = m => { throw Object.assign(new Error('Invalid board: ' + m), { status: 400 }); };
  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.pages)) err('no pages');
  if (doc.pages.length < 1 || doc.pages.length > LIMITS.pages) err('page count');
  for (const p of doc.pages) {
    if (typeof p.id !== 'string' || !BACKGROUNDS[p.bg] || !isNum(p.w) || !isNum(p.h) || p.w > 4000 || p.h > 6000 || !Array.isArray(p.items)) err('page');
    if (p.items.length > LIMITS.itemsPerPage) err('too many items on a page');
    for (const it of p.items) {
      if (!it || typeof it.id !== 'string') err('item id');
      if (it.t === 'stroke') { if (!['pen', 'hl'].includes(it.tool) || !isColor(it.c) || !isNum(it.w) || !Array.isArray(it.pts) || it.pts.length % 3 || it.pts.length > LIMITS.pointsPerStroke * 3 || !it.pts.every(isNum)) err('stroke'); }
      else if (SHAPES.has(it.t)) { if (!isColor(it.c) || ![it.w, it.x1, it.y1, it.x2, it.y2].every(isNum)) err('shape'); }
      else if (it.t === 'text') { if (!isColor(it.c) || !isNum(it.s) || !isNum(it.x) || !isNum(it.y) || typeof it.text !== 'string' || it.text.length > LIMITS.textLength) err('text'); }
      else if (it.t === 'image') { if (typeof it.src !== 'string' || !/^(asset:[A-Za-z0-9_-]{4,40}|data:image\/(png|jpeg|webp);base64,)/.test(it.src) || ![it.x, it.y, it.w, it.h].every(isNum)) err('image'); }
      else err('item type');
    }
  }
  return doc;
}
export const docBytes = doc => JSON.stringify(doc).length;
