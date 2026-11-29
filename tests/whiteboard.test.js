// Whiteboard engine: document ops, undo/redo, hit-testing, validation, modes and the PDF writer.
import { createDoc, newPage, newId, History, applyOp, inverse, delOp, delPageOp, hit, pick, eraseHits, bounds, simplify, validateDoc, LIMITS } from '../assets/js/whiteboard/model.js';
import { MODES, can } from '../assets/js/whiteboard/modes.js';
import { buildPdf } from '../assets/js/whiteboard/export.js';

let n = 0, fails = 0;
const ok = (cond, msg) => { n++; if (!cond) { fails++; console.error('FAIL', msg); } };
const J = o => JSON.stringify(o);

// --- ops and undo/redo
const doc = createDoc('grid'); const h = new History(doc); const pid = doc.pages[0].id;
const stroke = { id: newId(), t: 'stroke', tool: 'pen', c: '#1B2430', w: 4, pts: [10, 10, .5, 50, 50, .6, 90, 20, .5] };
const rect = { id: newId(), t: 'rect', c: '#DC2626', w: 3, x1: 200, y1: 200, x2: 400, y2: 300 };
const text = { id: newId(), t: 'text', c: '#2563EB', s: 38, x: 500, y: 500, text: '6 × 7 = 42' };
h.apply({ op: 'add', page: pid, item: stroke }); h.apply({ op: 'add', page: pid, item: rect }); h.apply({ op: 'add', page: pid, item: text });
ok(doc.pages[0].items.length === 3, 'three items added');
const snapshot = J(doc);
h.apply(delOp(doc, pid, [stroke.id, text.id])); ok(doc.pages[0].items.length === 1 && doc.pages[0].items[0].id === rect.id, 'delete two items');
h.undo(); ok(J(doc) === snapshot, 'undo delete restores items in the same order');
h.redo(); ok(doc.pages[0].items.length === 1, 'redo delete');
h.undo();
h.apply({ op: 'move', page: pid, ids: [rect.id], dx: 10, dy: -5 }); ok(doc.pages[0].items[1].x1 === 210 && doc.pages[0].items[1].y2 === 295, 'move shape');
h.undo(); ok(doc.pages[0].items[1].x1 === 200, 'undo move');
h.apply({ op: 'set', page: pid, id: text.id, before: text, after: { ...text, text: '6 × 7 = 43' } }); ok(doc.pages[0].items[2].text.endsWith('43'), 'edit text');
h.undo(); ok(doc.pages[0].items[2].text.endsWith('42'), 'undo text edit');
h.apply({ op: 'bg', page: pid, before: 'grid', after: 'graph' }); ok(doc.pages[0].bg === 'graph', 'change background'); h.undo(); ok(doc.pages[0].bg === 'grid', 'undo background');
const p2 = newPage('lined'); h.apply({ op: 'addPage', pg: p2, at: 1 }); ok(doc.pages.length === 2 && doc.pages[1].bg === 'lined', 'add page');
h.apply({ op: 'add', page: p2.id, item: { ...stroke, id: newId() } }); h.apply(delPageOp(doc, p2.id)); ok(doc.pages.length === 1, 'delete page');
h.undo(); ok(doc.pages.length === 2 && doc.pages[1].items.length === 1, 'undo delete page restores its items');
h.undo(); h.undo(); ok(doc.pages.length === 1, 'undo add page');
ok(h.canRedo && !h.redoStack.some(e => !e.inv), 'redo stack kept'); h.apply({ op: 'add', page: pid, item: { ...rect, id: newId() } }); ok(!h.canRedo, 'new action clears redo');
// batch (PDF import adds several pages in one undo step)
const before = J(doc); const batch = { op: 'batch', ops: [newPage('plain'), newPage('plain')].map((pg, i) => ({ op: 'addPage', pg, at: 1 + i })) };
h.apply(batch); ok(doc.pages.length === 3, 'batch adds two pages'); h.undo(); ok(J(doc) === before, 'one undo removes the whole batch');
// inverse of inverse
const op = { op: 'move', page: pid, ids: [rect.id], dx: 3, dy: 4 }; ok(J(inverse(doc, inverse(doc, op))) === J(op), 'inverse is an involution for move');
// deleting the last page leaves a blank one
const d1 = createDoc(); applyOp(d1, delPageOp(d1, d1.pages[0].id)); ok(d1.pages.length === 1 && d1.pages[0].items.length === 0, 'never zero pages');

// --- hit-testing and eraser
const pg = doc.pages[0];
ok(hit(stroke, 30, 30, 4), 'stroke hit on the line'); ok(!hit(stroke, 30, 80, 4), 'stroke miss away from the line');
ok(hit(rect, 200, 250, 4), 'rect edge hit'); ok(!hit(rect, 300, 250, 4), 'rect interior is not ink');
const ell = { id: 'e1', t: 'ellipse', c: '#000000', w: 2, x1: 0, y1: 0, x2: 200, y2: 100 }; ok(hit(ell, 100, 0, 3) && !hit(ell, 100, 50, 3), 'ellipse outline only');
const tri = { id: 't1', t: 'tri', c: '#000000', w: 2, x1: 0, y1: 0, x2: 100, y2: 100 }; ok(hit(tri, 50, 100, 2) && !hit(tri, 50, 70, 2), 'triangle edges');
ok(pick(pg, 520, 510)?.id === text.id, 'pick text by its box');
const erased = eraseHits(pg, [30, 30, 204, 260], 8); ok(erased.includes(stroke.id) && erased.includes(rect.id) && !erased.includes(text.id), 'eraser path hits the stroke and rectangle only');
const bgImg = { id: 'bg1', t: 'image', bg: true, src: 'asset:abcd1234', x: 0, y: 0, w: 1600, h: 1000 }; const pgBg = { ...newPage(), items: [bgImg] };
ok(eraseHits(pgBg, [10, 10], 20).length === 0 && pick(pgBg, 10, 10) === null, 'PDF page backgrounds cannot be erased or picked');
const b = bounds(text); ok(b.w > 100 && b.h > 30, 'text bounds');
const long = []; for (let i = 0; i < 500; i++) long.push(i * .3, 0, .5); const sim = simplify(long); ok(sim.length < long.length && sim.length % 3 === 0 && sim[0] === 0, 'simplify drops close points');

// --- validation
ok(!!validateDoc(doc), 'valid document passes');
const bad = (mut, msg) => { const d = JSON.parse(J(doc)); mut(d); let threw = false; try { validateDoc(d); } catch (e) { threw = e.status === 400; } ok(threw, 'rejects ' + msg); };
bad(d => { d.pages = []; }, 'no pages');
bad(d => { d.pages[0].bg = 'tartan'; }, 'unknown background');
bad(d => { d.pages[0].items.push({ id: 'x', t: 'script', src: 'alert(1)' }); }, 'unknown item type');
bad(d => { d.pages[0].items.push({ id: 'x', t: 'image', src: 'javascript:alert(1)', x: 0, y: 0, w: 1, h: 1 }); }, 'javascript image source');
bad(d => { d.pages[0].items.push({ id: 'x', t: 'image', src: 'https://evil.example/x.png', x: 0, y: 0, w: 1, h: 1 }); }, 'remote image source');
bad(d => { d.pages[0].items.push({ id: 'x', t: 'image', src: 'data:image/svg+xml;base64,AAAA', x: 0, y: 0, w: 1, h: 1 }); }, 'SVG data image');
bad(d => { d.pages[0].items[0].c = 'red;}'; }, 'bad colour');
bad(d => { d.pages[0].items[0].pts = [1, 2]; }, 'broken stroke');
bad(d => { d.pages[0].items.push({ ...text, id: 'big', text: 'x'.repeat(LIMITS.textLength + 1) }); }, 'over-long text');
bad(d => { d.pages = Array.from({ length: LIMITS.pages + 1 }, () => newPage()); }, 'too many pages');

// --- modes
ok(can('practice', 'upload') && can('practice', 'tool:pen'), 'practice allows uploads and pens');
ok(can('ai', 'aiCheck') && !can('practice', 'aiCheck'), 'only AI mode checks working');
ok(!can('assessment', 'upload') && !can('assessment', 'aiCheck') && !can('assessment', 'hints') && !can('assessment', 'export'), 'assessment: no uploads, AI, hints or export');
ok(!can('review', 'draw', 'parent') && can('review', 'export', 'parent'), 'parents view and download only');
ok(!can('live', 'draw', 'pupil') && MODES.live.status === 'planned', 'live tutoring is planned, not enabled');

// --- PDF writer
const jpeg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 0xFF, 0xD9]);
const pdf = buildPdf([{ jpeg, w: 1600, h: 1000 }, { jpeg, w: 1600, h: 2263 }]); const txt = Buffer.from(pdf).toString('latin1');
ok(txt.startsWith('%PDF-1.4') && txt.trimEnd().endsWith('%%EOF'), 'PDF header and trailer');
ok((txt.match(/\/Type \/Page /g) || []).length === 2 && txt.includes('/Count 2'), 'two PDF pages');
ok(txt.includes('/Filter /DCTDecode'), 'JPEG embedded without re-encoding');
const sx = +txt.match(/startxref\n(\d+)/)[1]; ok(txt.slice(sx, sx + 4) === 'xref', 'startxref points at the xref table');
const offs = [...txt.matchAll(/^(\d{10}) 00000 n $/gm)].map(m => +m[1]); ok(offs.length > 0 && offs.every((o, i) => txt.slice(o).startsWith(`${i + 1} 0 obj`)), 'every xref offset points at its object');

if (fails) { console.error(`${fails} of ${n} whiteboard checks failed`); process.exit(1); }
console.log(`${n} whiteboard checks passed`);
