// The whiteboard component. mountWhiteboard(container, options) → controller.
// Independent of the rest of Studywise: it gets a board record, a storage adapter, a mode and a role.
import { History, newPage, newId, delOp, delPageOp, pick, eraseHits, simplify, bounds, BACKGROUNDS, validateDoc } from './model.js';
import { drawPage, drawItem, FONT } from './render.js';
import { pageCanvas, toBlob, download, exportPdf } from './export.js';
import { modeOf, can } from './modes.js';

const COLORS = [['#1B2430', 'Black'], ['#2563EB', 'Blue'], ['#DC2626', 'Red'], ['#16A34A', 'Green'], ['#EA580C', 'Orange'], ['#7C3AED', 'Purple']];
const SIZES = [[2.5, 'Thin', 28], [4.5, 'Medium', 38], [9, 'Thick', 56]];
const MATH_KEYS = ['+', '−', '×', '÷', '=', '≠', '<', '>', '≤', '≥', '²', '³', '√', 'π', '°', '½', '¼', '¾', '()', '□', 'x', 'y', 'n', '£', '%', '→', ':'];
const TOOLS = {
  select: ['<path d="M5 3l14 8-6 1.5L10 19z"/>', 'Select and move', 'v'], hand: ['<path d="M8 13V5.5a1.5 1.5 0 013 0V11m0-1V4.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L3.6 14a1.5 1.5 0 012.5-1.6L8 15"/>', 'Move around the page', 'h'],
  pen: ['<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>', 'Pen', 'p'], highlighter: ['<path d="M9 15l-2 5h6l-1-3"/><path d="M8 14l8-10 4 3-8 10z"/>', 'Highlighter', 'i'],
  eraser: ['<path d="M4 16l9-10 7 6-8 9H8z"/><path d="M9 21h11"/>', 'Eraser (rubs out whole lines)', 'e'], line: ['<path d="M5 19L19 5"/>', 'Straight line', 'l'],
  arrow: ['<path d="M5 19L19 5M10 5h9v9"/>', 'Arrow', 'a'], rect: ['<rect x="4" y="6" width="16" height="12" rx="1"/>', 'Rectangle', 'r'],
  ellipse: ['<ellipse cx="12" cy="12" rx="8" ry="6"/>', 'Circle or oval', 'o'], triangle: ['<path d="M12 4l9 16H3z"/>', 'Triangle', null],
  text: ['<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', 'Text and maths', 't']
};
const ico = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SHAPE_OF = { line: 'line', arrow: 'arrow', rect: 'rect', ellipse: 'ellipse', triangle: 'tri' };

export function mountWhiteboard(root, { board, storage, mode = board.mode || 'practice', role = 'pupil', onStatus, onChange, height } = {}) {
  const M = modeOf(mode); let readOnly = !!M.readOnly || !can(mode, 'draw', role);
  const doc = validateDoc(board.doc); const hist = new History(doc);
  let pageIdx = 0, tool = readOnly ? 'hand' : 'pen', color = COLORS[0][0], sizeIdx = 1, selected = null, editing = null;
  let userView = false; // becomes true once the pupil zooms or pans (then resizing keeps their view)
  let z = 1, ox = 0, oy = 0, dpr = Math.max(1, window.devicePixelRatio || 1), W = 0, H = 0, fitted = false;
  const images = new Map(), loadingImg = new Map();
  const tools = Object.keys(TOOLS).filter(t => can(mode, 'tool:' + t, role) && (!readOnly || t === 'hand'));

  root.innerHTML = `<div class="wb${readOnly ? ' wb-ro' : ''}" tabindex="-1" data-mode="${esc(mode)}"${height ? ` style="--wb-h:${height}"` : ''}>
    <div class="wb-bar" role="toolbar" aria-label="Whiteboard tools">
      <div class="wb-grp" role="group" aria-label="Tools">${tools.map(t => `<button class="wb-btn" data-tool="${t}" aria-pressed="false" title="${TOOLS[t][1]}${TOOLS[t][2] ? ` (${TOOLS[t][2].toUpperCase()})` : ''}" aria-label="${TOOLS[t][1]}">${ico(TOOLS[t][0])}</button>`).join('')}</div>
      ${readOnly ? '' : `<div class="wb-grp" role="group" aria-label="Colour">${COLORS.map(([c, n]) => `<button class="wb-col" data-color="${c}" style="--c:${c}" title="${n}" aria-label="${n}" aria-pressed="false"></button>`).join('')}</div>
      <div class="wb-grp" role="group" aria-label="Thickness">${SIZES.map(([w, n], i) => `<button class="wb-btn wb-size" data-size="${i}" title="${n}" aria-label="${n}" aria-pressed="false"><i style="--s:${w * 1.4}px"></i></button>`).join('')}</div>
      <div class="wb-grp"><button class="wb-btn" data-act="undo" title="Undo (Ctrl+Z)" aria-label="Undo">${ico('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>')}</button><button class="wb-btn" data-act="redo" title="Redo (Ctrl+Y)" aria-label="Redo">${ico('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>')}</button></div>`}
      <div class="wb-grp">${readOnly ? '' : `<select class="wb-sel" data-bg aria-label="Page background">${Object.entries(BACKGROUNDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>`}
        ${can(mode, 'upload', role) ? `<label class="wb-btn" title="Add a picture or PDF" aria-label="Add a picture or PDF">${ico('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>')}<input type="file" data-upload accept="image/png,image/jpeg,image/webp,application/pdf" hidden></label>` : ''}
        ${can(mode, 'export', role) ? `<button class="wb-btn wb-txt" data-act="png" title="Download this page as a picture">PNG</button><button class="wb-btn wb-txt" data-act="pdf" title="Download all pages as a PDF">PDF</button>` : ''}</div>
      <span class="wb-status" role="status" aria-live="polite"></span>
    </div>
    <div class="wb-stage"><canvas class="wb-canvas" aria-label="Whiteboard page. Draw with a pen, finger or mouse." role="img"></canvas>
      <div class="wb-keys" hidden role="group" aria-label="Maths symbols">${MATH_KEYS.map(k => `<button type="button" data-key="${esc(k)}">${esc(k)}</button>`).join('')}</div>
      <textarea class="wb-text" hidden aria-label="Type text or maths" spellcheck="false"></textarea>
      <div class="wb-zoom"><button class="wb-btn" data-act="zout" aria-label="Zoom out">−</button><button class="wb-btn wb-txt" data-act="fit" title="Fit page" aria-label="Fit page to screen"><span data-zoom>100%</span></button><button class="wb-btn" data-act="zin" aria-label="Zoom in">+</button></div>
      ${readOnly ? '' : '<label class="wb-finger" title="When off, fingers only move the page (handy when resting your hand on a tablet)"><input type="checkbox" data-finger checked> Draw with finger</label>'}
    </div>
    <div class="wb-pages" role="group" aria-label="Pages"></div></div>`;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const wrap = $('.wb'), stage = $('.wb-stage'), canvas = $('.wb-canvas'), ctx = canvas.getContext('2d'), ta = $('.wb-text'), keys = $('.wb-keys');
  const cache = document.createElement('canvas'); let cacheOk = false, cacheScale = 0;
  const page = () => doc.pages[Math.min(pageIdx, doc.pages.length - 1)];

  /* ---------- status + saving ---------- */
  let version = board.version || 1, dirty = false, saving = null, timer = null, destroyed = false, conflict = false;
  const status = (text, kind = '') => { const el = $('.wb-status'); el.textContent = text; el.dataset.kind = kind; onStatus && onStatus(text, kind); };
  async function thumb() { try { const cv = await pageCanvas(doc.pages[0], loadImage, 240 / doc.pages[0].w); return cv.toDataURL('image/jpeg', .7); } catch (e) { return null; } }
  async function save() {
    if (readOnly || !dirty || conflict) return; if (saving) { await saving; if (!dirty) return; }
    dirty = false; status('Saving…');
    saving = (async () => {
      try { const r = await storage.save({ id: board.id, doc, thumb: await thumb(), context: board.context, title: board.title, version }); version = r.version || version + 1; board.version = version; status(storage.kind === 'local' ? 'Saved on this device' : 'Saved', 'ok'); }
      catch (e) { if (e.status === 409) { conflict = true; status('Changed on another device: reload to see the latest', 'err'); } else { dirty = true; status(e.offline ? 'Offline: will save when you reconnect' : 'Not saved yet: retrying…', 'err'); clearTimeout(timer); timer = setTimeout(save, 10000); } }
      finally { saving = null; }
    })(); return saving;
  }
  const changed = () => { if (readOnly) return; dirty = true; status('Unsaved changes'); clearTimeout(timer); timer = setTimeout(save, 1200); onChange && onChange(doc); };
  hist.on(op => { cacheOk = false; if (pageIdx >= doc.pages.length) pageIdx = doc.pages.length - 1; if (/Page|batch/.test(op.op)) pagesUI(); syncUI(); changed(); schedule(); });
  const onHide = () => { if (document.visibilityState === 'hidden') save(); };
  document.addEventListener('visibilitychange', onHide);

  /* ---------- images ---------- */
  function loadImage(src) {
    if (images.has(src)) return Promise.resolve(images.get(src)); if (loadingImg.has(src)) return loadingImg.get(src);
    const p = new Promise((res, rej) => { const img = new Image(); img.decoding = 'async'; img.onload = () => { images.set(src, img); loadingImg.delete(src); res(img); }; img.onerror = () => { loadingImg.delete(src); rej(new Error('Image failed to load')); }; img.src = storage.assetUrl(board.id, src); });
    loadingImg.set(src, p); return p;
  }
  function ensureImages(pg) { for (const it of pg.items) if (it.t === 'image' && !images.has(it.src) && !loadingImg.has(it.src)) loadImage(it.src).then(() => { cacheOk = false; schedule(); }).catch(() => {}); }

  /* ---------- rendering ---------- */
  let raf = 0; const schedule = () => { if (!raf) raf = requestAnimationFrame(draw); };
  let live = null, faded = new Set(), dragSkip = null;
  function renderCache() {
    const pg = page(); const s = Math.min(3, Math.max(.35, z * dpr)); cacheScale = s;
    cache.width = Math.round(pg.w * s); cache.height = Math.round(pg.h * s); const c = cache.getContext('2d'); c.setTransform(s, 0, 0, s, 0, 0);
    ensureImages(pg); drawPage(c, pg, images, { faded, skip: dragSkip || (editing && !editing.isNew ? new Set([editing.item.id]) : null) }); cacheOk = true;
  }
  function draw() {
    raf = 0; if (destroyed) return; const pg = page();
    if (!cacheOk || Math.abs(cacheScale - Math.min(3, Math.max(.35, z * dpr))) > .25) renderCache();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.shadowColor = 'rgba(20,30,60,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4; ctx.fillStyle = '#fff'; ctx.fillRect(ox, oy, pg.w * z, pg.h * z); ctx.restore();
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(cache, ox, oy, pg.w * z, pg.h * z);
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * ox, dpr * oy);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, pg.w, pg.h); ctx.clip();
    if (live) drawItem(ctx, live, images);
    if (dragSkip) for (const it of pg.items) if (dragSkip.has(it.id)) { ctx.save(); ctx.translate(act.dx, act.dy); drawItem(ctx, it, images); ctx.restore(); }
    if (selected) { const it = pg.items.find(i => i.id === selected); if (it) { const b = bounds(it), d = act && act.type === 'drag' ? [act.dx, act.dy] : [0, 0]; ctx.strokeStyle = '#2E9BFF'; ctx.lineWidth = 2 / z; ctx.setLineDash([6 / z, 4 / z]); ctx.strokeRect(b.x - 6 + d[0], b.y - 6 + d[1], b.w + 12, b.h + 12); ctx.setLineDash([]); } }
    if (act && act.type === 'erase' && act.cursor) { ctx.strokeStyle = '#7A869E'; ctx.lineWidth = 1.5 / z; ctx.beginPath(); ctx.arc(act.cursor[0], act.cursor[1], ERASE_R(), 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    $('[data-zoom]').textContent = Math.round(z * 100) + '%';
  }
  function resize() {
    let r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
    // On narrow (portrait) screens don't leave a tall empty desk under a landscape page: fit the stage to the page shape.
    stage.style.maxHeight = Math.round(r.width * page().h / page().w + 90) + 'px'; r = stage.getBoundingClientRect();
    W = r.width; H = r.height; dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    if (!fitted || !userView) { fit(); fitted = true; } schedule();
  }
  function fit() { const pg = page(); z = Math.max(.1, Math.min((W - 24) / pg.w, (H - 24) / pg.h)); ox = (W - pg.w * z) / 2; oy = (H - pg.h * z) / 2; cacheOk = false; schedule(); }
  function zoomAt(f, cx = W / 2, cy = H / 2) { userView = true; const nz = Math.max(.15, Math.min(6, z * f)); ox = cx - (cx - ox) * nz / z; oy = cy - (cy - oy) * nz / z; z = nz; schedule(); }
  const ro = new ResizeObserver(resize); ro.observe(stage);

  /* ---------- input ---------- */
  const width = () => tool === 'highlighter' ? SIZES[sizeIdx][0] * 5 : SIZES[sizeIdx][0];
  const ERASE_R = () => Math.max(8, 14 / Math.sqrt(z));
  const pos = e => { const r = canvas.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top; return { sx, sy, x: (sx - ox) / z, y: (sy - oy) / z }; };
  const pointers = new Map(); let act = null, penSeen = false, fingerDraw = true, space = false;
  const fingerBox = $('[data-finger]'); if (fingerBox) fingerBox.onchange = () => { fingerDraw = fingerBox.checked; };
  canvas.addEventListener('pointerdown', e => {
    if (editing) commitText();
    const p = pos(e); p.type = e.pointerType;
    if (e.pointerType !== 'touch') pointers.clear(); // a mouse or pen is a single pointer: forget any stale ones
    pointers.set(e.pointerId, p); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ }
    if (e.pointerType === 'pen') { penSeen = true; if (fingerBox && fingerBox.checked) { fingerBox.checked = false; fingerDraw = false; } }
    const touches = [...pointers.values()].filter(q => q.type === 'touch');
    if (touches.length === 2 && pointers.size === 2) { cancelAct(); const [a, b] = [...pointers.values()]; act = { type: 'pinch', d0: Math.hypot(a.sx - b.sx, a.sy - b.sy) || 1, m0: { x: (a.sx + b.sx) / 2, y: (a.sy + b.sy) / 2 }, z0: z, ox0: ox, oy0: oy }; return; }
    if (pointers.size > 2) return;
    // Palm rejection: once a stylus has been used, fingers and palms only move the page.
    const panOnly = readOnly || tool === 'hand' || space || e.button === 1 || (e.pointerType === 'touch' && (penSeen || !fingerDraw));
    if (panOnly) { act = { type: 'pan', sx: p.sx, sy: p.sy, ox, oy }; wrap.classList.add('wb-panning'); return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const pg = page(); e.preventDefault();
    if (tool === 'pen' || tool === 'highlighter') { live = { id: newId(), t: 'stroke', tool: tool === 'pen' ? 'pen' : 'hl', c: color, w: width(), pts: [p.x, p.y, pressure(e)] }; act = { type: 'stroke', pid: e.pointerId }; }
    else if (tool === 'eraser') { act = { type: 'erase', ids: new Set(), cursor: [p.x, p.y] }; eraseAt(p); }
    else if (SHAPE_OF[tool]) { live = { id: newId(), t: SHAPE_OF[tool], c: color, w: SIZES[sizeIdx][0], x1: p.x, y1: p.y, x2: p.x, y2: p.y }; act = { type: 'shape' }; }
    else if (tool === 'text') act = { type: 'text', x: p.x, y: p.y }; // opened on pointer-up, so the text box keeps focus
    else if (tool === 'select') { const it = pick(pg, p.x, p.y, 10 / z); selected = it ? it.id : null; act = it ? { type: 'drag', sx: p.x, sy: p.y, dx: 0, dy: 0 } : null; if (it) { dragSkip = new Set([it.id]); cacheOk = false; } schedule(); }
  });
  const pressure = e => e.pointerType === 'pen' ? Math.max(.05, e.pressure || .5) : .5;
  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) { if (tool === 'eraser' && act === null && e.pointerType !== 'touch') { /* hover cursor */ } return; }
    const p = pos(e); p.type = e.pointerType; pointers.set(e.pointerId, p); if (!act) return;
    if (act.type === 'pinch') { userView = true; const [a, b] = [...pointers.values()]; const d = Math.hypot(a.sx - b.sx, a.sy - b.sy), m = { x: (a.sx + b.sx) / 2, y: (a.sy + b.sy) / 2 }; const nz = Math.max(.15, Math.min(6, act.z0 * d / act.d0)); ox = m.x - (act.m0.x - act.ox0) * nz / act.z0; oy = m.y - (act.m0.y - act.oy0) * nz / act.z0; z = nz; schedule(); return; }
    if (act.type === 'pan') { userView = true; ox = act.ox + p.sx - act.sx; oy = act.oy + p.sy - act.sy; schedule(); return; }
    if (act.type === 'stroke' && live) { const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const ev of (evs.length ? evs : [e])) { const q = pos(ev); if (live.pts.length / 3 < 6000) live.pts.push(q.x, q.y, pressure(ev)); } schedule(); return; }
    if (act.type === 'erase') { act.cursor = [p.x, p.y]; eraseAt(p); return; }
    if (act.type === 'shape' && live) { let x2 = p.x, y2 = p.y; if (e.shiftKey) { if (live.t === 'line' || live.t === 'arrow') { const a = Math.round(Math.atan2(y2 - live.y1, x2 - live.x1) / (Math.PI / 12)) * Math.PI / 12, l = Math.hypot(x2 - live.x1, y2 - live.y1); x2 = live.x1 + l * Math.cos(a); y2 = live.y1 + l * Math.sin(a); } else { const s = Math.max(Math.abs(x2 - live.x1), Math.abs(y2 - live.y1)); x2 = live.x1 + Math.sign(x2 - live.x1 || 1) * s; y2 = live.y1 + Math.sign(y2 - live.y1 || 1) * s; } } live.x2 = x2; live.y2 = y2; schedule(); return; }
    if (act.type === 'drag') { act.dx = p.x - act.sx; act.dy = p.y - act.sy; schedule(); }
  });
  function eraseAt(p) { const ids = eraseHits(page(), [p.x, p.y], ERASE_R()); let n = 0; for (const id of ids) if (!act.ids.has(id)) { act.ids.add(id); n++; } if (n) { faded = act.ids; cacheOk = false; } schedule(); }
  function finish(e) {
    pointers.delete(e.pointerId); wrap.classList.remove('wb-panning'); if (!act) return;
    const pg = page(), a = act; act = null;
    if (a.type === 'pinch') { cacheOk = false; schedule(); return; }
    if (a.type === 'stroke' && live) { const it = live; live = null; it.pts = simplify(it.pts); hist.apply({ op: 'add', page: pg.id, item: it }); }
    else if (a.type === 'erase') { faded = new Set(); cacheOk = false; const op = delOp(doc, pg.id, [...a.ids]); if (op) hist.apply(op); else schedule(); }
    else if (a.type === 'shape' && live) { const it = live; live = null; if (Math.hypot(it.x2 - it.x1, it.y2 - it.y1) > 4) hist.apply({ op: 'add', page: pg.id, item: it }); else schedule(); }
    else if (a.type === 'text') { const it = pick(pg, a.x, a.y, 6, i => i.t === 'text'); openText(it || { id: newId(), t: 'text', c: color, s: SIZES[sizeIdx][2], x: a.x, y: a.y - SIZES[sizeIdx][2] * .6, text: '' }, !it); }
    else if (a.type === 'drag') { dragSkip = null; cacheOk = false; if (Math.abs(a.dx) + Math.abs(a.dy) > .5) hist.apply({ op: 'move', page: pg.id, ids: [selected], dx: a.dx, dy: a.dy }); else schedule(); }
    else schedule();
  }
  function cancelAct() { live = null; faded = new Set(); dragSkip = null; act = null; cacheOk = false; schedule(); }
  canvas.addEventListener('pointerup', finish); canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); cancelAct(); });
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || e.metaKey) { const r = canvas.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .01), e.clientX - r.left, e.clientY - r.top); } else { userView = true; ox -= e.deltaX; oy -= e.deltaY; schedule(); } }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- text and maths ---------- */
  function openText(item, isNew) {
    if (readOnly) return; editing = { item: { ...item }, isNew }; cacheOk = false; schedule(); selected = null;
    ta.hidden = false; keys.hidden = false; ta.value = item.text; ta.style.color = item.c; placeText(); ta.focus({ preventScroll: true });
  }
  function placeText() { if (!editing) return; const it = editing.item; ta.style.left = (ox + it.x * z) + 'px'; ta.style.top = (oy + it.y * z) + 'px'; ta.style.fontSize = (it.s * z) + 'px'; ta.style.fontFamily = FONT; const lines = ta.value.split('\n'); ta.style.width = Math.max(120, (Math.max(...lines.map(l => l.length)) + 2) * it.s * z * .58) + 'px'; ta.style.height = (lines.length * it.s * z * 1.25 + 10) + 'px'; }
  ta.addEventListener('input', placeText);
  ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); commitText(); } });
  ta.addEventListener('blur', () => setTimeout(() => { if (editing && document.activeElement !== ta && !root.contains(document.activeElement)) commitText(); }, 120));
  keys.addEventListener('pointerdown', e => e.preventDefault()); // keep focus in the text box
  keys.addEventListener('click', e => { const k = e.target.closest('[data-key]'); if (!k) return; const v = k.dataset.key; const s = ta.selectionStart, en = ta.selectionEnd; ta.setRangeText(v === '()' ? '()' : v, s, en, 'end'); if (v === '()') ta.setSelectionRange(s + 1, s + 1); ta.focus(); placeText(); });
  function commitText() {
    if (!editing) return; const { item, isNew } = editing; editing = null; ta.hidden = true; keys.hidden = true; const text = ta.value.replace(/\s+$/, '').slice(0, 2000); const pg = page();
    if (isNew) { if (text) hist.apply({ op: 'add', page: pg.id, item: { ...item, text } }); }
    else if (!text) { const op = delOp(doc, pg.id, [item.id]); if (op) hist.apply(op); }
    else if (text !== item.text) { const before = pg.items.find(i => i.id === item.id); hist.apply({ op: 'set', page: pg.id, id: item.id, before: { ...before }, after: { ...before, text } }); }
    cacheOk = false; schedule();
  }

  /* ---------- toolbar ---------- */
  function syncUI() {
    $$('[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === tool)));
    $$('[data-color]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color === color)));
    $$('[data-size]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.size === sizeIdx)));
    const u = $('[data-act="undo"]'), r = $('[data-act="redo"]'); if (u) u.disabled = !hist.canUndo; if (r) r.disabled = !hist.canRedo;
    const bg = $('[data-bg]'); if (bg) bg.value = page().bg; wrap.dataset.cur = tool;
  }
  function pagesUI() {
    const el = $('.wb-pages'); const canPages = can(mode, 'pages', role) && !readOnly;
    el.innerHTML = `${doc.pages.map((p, i) => `<button class="wb-pg${i === pageIdx ? ' on' : ''}" data-page="${i}" aria-label="Page ${i + 1}${p.label ? `: ${esc(p.label)}` : ''}" aria-current="${i === pageIdx}">${i + 1}</button>`).join('')}
      ${canPages ? `<button class="wb-btn wb-txt" data-act="addpage" title="Add a new page">+ Page</button>${doc.pages.length > 1 ? '<button class="wb-btn wb-txt" data-act="delpage" title="Delete this page">Delete page</button>' : ''}` : ''}<span class="wb-pginfo">Page ${pageIdx + 1} of ${doc.pages.length}</span>`;
  }
  root.addEventListener('click', async e => {
    const t = e.target.closest('[data-tool],[data-color],[data-size],[data-act],[data-page]'); if (!t || !root.contains(t)) return;
    if (t.dataset.tool) setTool(t.dataset.tool);
    else if (t.dataset.color) { color = t.dataset.color; if (tool === 'eraser' || tool === 'select' || tool === 'hand') setTool('pen'); syncUI(); }
    else if (t.dataset.size) { sizeIdx = +t.dataset.size; syncUI(); }
    else if (t.dataset.page) goToPage(+t.dataset.page);
    else ({ undo: () => hist.undo(), redo: () => hist.redo(), zin: () => zoomAt(1.25), zout: () => zoomAt(.8), fit: () => { userView = false; fit(); }, png: exportPNG, pdf: exportPDF,
      addpage: () => { hist.apply({ op: 'addPage', pg: newPage(page().bg), at: pageIdx + 1 }); goToPage(pageIdx + 1); },
      delpage: () => { if (doc.pages.length > 1 && (!page().items.length || confirm('Delete this page and everything on it?'))) { hist.apply(delPageOp(doc, page().id)); goToPage(Math.min(pageIdx, doc.pages.length - 1)); } } })[t.dataset.act]?.();
  });
  const bgSel = $('[data-bg]'); if (bgSel) bgSel.onchange = () => hist.apply({ op: 'bg', page: page().id, before: page().bg, after: bgSel.value });
  const up = $('[data-upload]'); if (up) up.onchange = async () => { const f = up.files[0]; up.value = ''; if (!f) return; try { if (f.type === 'application/pdf') await addPdf(f); else await addImage(f); } catch (err) { status(err.message, 'err'); } };
  const key = e => {
    if (!root.isConnected || e.target.closest?.('input,textarea,select') || editing) return;
    if (!wrap.contains(document.activeElement) && document.activeElement !== document.body) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? hist.redo() : hist.undo(); return; }
    if (mod && k === 'y') { e.preventDefault(); hist.redo(); return; }
    if ((k === 'delete' || k === 'backspace') && selected && !readOnly) { const op = delOp(doc, page().id, [selected]); selected = null; if (op) hist.apply(op); e.preventDefault(); return; }
    if (k === ' ' && !space) { space = true; wrap.classList.add('wb-space'); e.preventDefault(); return; }
    if (mod || e.altKey) return; const t = Object.keys(TOOLS).find(n => TOOLS[n][2] === k); if (t && tools.includes(t)) setTool(t);
  };
  const keyUp = e => { if (e.key === ' ') { space = false; wrap.classList.remove('wb-space'); } };
  document.addEventListener('keydown', key); document.addEventListener('keyup', keyUp);
  wrap.addEventListener('pointerdown', () => { if (document.activeElement === document.body) wrap.focus({ preventScroll: true }); });

  /* ---------- uploads ---------- */
  async function shrink(file, max = 1600) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Please choose a PNG, JPEG or WebP picture, or a PDF.');
    if (file.size > 15e6) throw new Error('That picture is too big (over 15 MB).');
    const bmp = await createImageBitmap(file); const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s); const c = cv.getContext('2d');
    if (file.type !== 'image/png') { c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); } c.drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await toBlob(cv, file.type === 'image/png' && cv.width * cv.height < 1.2e6 ? 'image/png' : 'image/jpeg', .88); return { blob, w: cv.width, h: cv.height, cv };
  }
  async function addImage(file) {
    status('Adding picture…'); const { blob, w, h, cv } = await shrink(file); const src = await storage.putAsset(board.id, blob); images.set(src, cv);
    const pg = page(); const s = Math.min(1, pg.w * .7 / w, pg.h * .7 / h); const iw = w * s, ih = h * s;
    hist.apply({ op: 'add', page: pg.id, item: { id: newId(), t: 'image', src, x: (pg.w - iw) / 2, y: (pg.h - ih) / 2, w: Math.round(iw), h: Math.round(ih) } }); setTool('select');
  }
  async function addPdf(file) {
    status('Opening PDF…'); const { pdfToImages } = await import('./pdf.js');
    const out = await pdfToImages(file, { onProgress: (i, n) => status(`Reading PDF page ${i} of ${n}…`) });
    const room = Math.max(0, 40 - doc.pages.length); const pages = out.pages.slice(0, room); if (!pages.length) throw new Error('This board already has the most pages it can hold.');
    const ops = []; let at = pageIdx + 1;
    for (const [i, pgImg] of pages.entries()) {
      const src = await storage.putAsset(board.id, pgImg.blob); const h = Math.round(1600 * pgImg.h / pgImg.w);
      ops.push({ op: 'addPage', at: at++, pg: newPage('plain', { h: Math.min(h, 6000), label: `${file.name.replace(/\.pdf$/i, '').slice(0, 40)} p${i + 1}`, items: [{ id: newId(), t: 'image', bg: true, src, x: 0, y: 0, w: 1600, h: Math.min(h, 6000) }] }) });
    }
    hist.apply({ op: 'batch', ops }); goToPage(pageIdx + 1); setTool('pen');
    status(`Added ${pages.length} PDF page${pages.length > 1 ? 's' : ''}${out.truncated || pages.length < out.pages.length ? ` (first ${pages.length} of ${out.total})` : ''}. Write on them with any tool.`, 'ok');
  }

  /* ---------- controller ---------- */
  function setTool(t) { if (!tools.includes(t)) return; if (editing) commitText(); tool = t; if (t !== 'select' && selected) { selected = null; schedule(); } syncUI(); }
  function goToPage(i) { if (editing) commitText(); userView = false; resize(); pageIdx = Math.max(0, Math.min(doc.pages.length - 1, i)); selected = null; cacheOk = false; fit(); pagesUI(); syncUI(); }
  async function exportPNG() { const cv = await pageCanvas(page(), loadImage, 1.5); download(await toBlob(cv), `${(board.title || 'whiteboard').replace(/[^\w-]+/g, '-').toLowerCase()}-page-${pageIdx + 1}.png`); }
  async function exportPDF() { status('Making PDF…'); await exportPdf(doc, loadImage, `${(board.title || 'whiteboard').replace(/[^\w-]+/g, '-').toLowerCase()}.pdf`); status('PDF downloaded', 'ok'); }
  /** The current page as a JPEG (for "Check my working"). */
  async function pageImage({ maxWidth = 1280, index = pageIdx } = {}) { const pg = doc.pages[index]; const cv = await pageCanvas(pg, loadImage, Math.min(1, maxWidth / pg.w)); return toBlob(cv, 'image/jpeg', .85); }
  function destroy() { destroyed = true; save(); ro.disconnect(); document.removeEventListener('keydown', key); document.removeEventListener('keyup', keyUp); document.removeEventListener('visibilitychange', onHide); clearTimeout(timer); }
  pagesUI(); syncUI(); status(readOnly ? 'View only' : storage.kind === 'local' ? 'Saves on this device' : 'Saves automatically'); resize();
  return { getDoc: () => doc, get pageIndex() { return pageIdx; }, history: hist, setTool, goToPage, undo: () => hist.undo(), redo: () => hist.redo(), fit, zoomAt,
    addImage, addPdf, exportPNG, exportPDF, pageImage, save: async () => { if (!readOnly) { dirty = true; await save(); } }, flush: async () => { clearTimeout(timer); await save(); }, destroy,
    addPage: bg => { hist.apply({ op: 'addPage', pg: newPage(bg || page().bg), at: pageIdx + 1 }); goToPage(pageIdx + 1); },
    setBackground: bg => hist.apply({ op: 'bg', page: page().id, before: page().bg, after: bg }), isEmpty: () => doc.pages.every(p => !p.items.some(i => !i.bg)),
    get readOnly() { return readOnly; }, lock() { readOnly = true; tool = 'hand'; wrap.classList.add('wb-ro'); status('Submitted: board locked', 'ok'); } };
}
