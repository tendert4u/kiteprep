// The floating whiteboard: a button that stays on screen in the pupil area, opening a small whiteboard window the
// pupil can drag anywhere (and resize), so they can read a question and work it out at the same time.
// It is one "Rough work" board per child, saved like any other board (so it also appears under My whiteboard).
import * as st from './store.js';
import { toast } from './ui.js';
import { esc } from './util.js';
import { mountWhiteboard } from './whiteboard/board.js';
import { createDoc } from './whiteboard/model.js';
import { boardStorage } from './boards.js';

const POS_KEY = 'kp-fwb-pos', ID_KEY = id => `kp-fwb-board-${id}`;
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
let fab = null, win = null, wb = null, child = null;

/** Called after every route change: show the button for pupils, except on pages that already show a whiteboard. */
export function syncFloatBoard() {
  const c = st.activeChild(); const h = location.hash;
  const wanted = !!c && /^#\/(kid|lesson)\b/.test(h) && !/^#\/kid\/(boards|challenge)\b/.test(h) && st.family()?.access !== false;
  if (!wanted || (child && c && child.id !== c.id)) closeWindow(true);
  if (!wanted) { if (fab) { fab.remove(); fab = null; } return; }
  child = c;
  if (!fab) {
    fab = document.createElement('button'); fab.type = 'button'; fab.className = 'fwb-fab'; fab.setAttribute('aria-haspopup', 'dialog');
    fab.innerHTML = '<span aria-hidden="true">✏️</span><b>Whiteboard</b>'; fab.title = 'Open your whiteboard to work things out';
    fab.onclick = () => win ? closeWindow() : openWindow();
    document.body.appendChild(fab);
  }
  fab.hidden = !!win;
}

const clampPos = ({ x, y, w, h }) => {
  const W = innerWidth, H = innerHeight; w = Math.min(Math.max(w, 280), W - 8); h = Math.min(Math.max(h, 300), H - 8);
  return { w, h, x: Math.min(Math.max(x, 4), W - w - 4), y: Math.min(Math.max(y, 4), H - h - 4) };
};
function defaultPos() {
  if (innerWidth <= 640) return { x: 8, y: Math.round(innerHeight * .45), w: innerWidth - 16, h: Math.round(innerHeight * .52) };
  const w = Math.min(460, Math.round(innerWidth * .38)), h = Math.min(520, innerHeight - 140);
  return { x: innerWidth - w - 20, y: 90, w, h };
}
function place(p) { const q = clampPos(p); Object.assign(win.style, { left: q.x + 'px', top: q.y + 'px', width: q.w + 'px', height: q.h + 'px' }); return q; }
const savePos = () => { if (!win) return; const r = win.getBoundingClientRect(); ls.set(POS_KEY, JSON.stringify({ x: r.left, y: r.top, w: r.width, h: r.height })); };

/** The child's rough-work board: reuse the one on this device, or start a new one. */
async function roughBoard(c) {
  const S = boardStorage(); const id = ls.get(ID_KEY(c.id));
  if (id) { try { return await S.load(id); } catch (e) { /* deleted or another device: make a new one */ } }
  const b = await S.create({ childId: c.id, title: 'Rough work', mode: 'practice', context: { kind: 'free' }, doc: createDoc('grid') });
  ls.set(ID_KEY(c.id), b.id); return S.load(b.id);
}

async function openWindow() {
  const c = st.activeChild(); if (!c || win) return;
  win = document.createElement('section'); win.className = 'fwb'; win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', 'Whiteboard');
  win.innerHTML = `<header class="fwb-h" title="Drag to move"><span class="fwb-grip" aria-hidden="true">⠿</span><b>✏️ ${esc(c.name)}’s whiteboard</b>
      <a class="fwb-b" href="#/kid/boards" target="_blank" rel="noopener" title="All my boards (opens in a new tab, so this question stays open)" aria-label="All my boards">🗂️</a><button type="button" class="fwb-b" data-min title="Hide the whiteboard (your work is saved)" aria-label="Hide the whiteboard">—</button></header>
    <div class="fwb-body"><p class="muted center fwb-load">Opening your whiteboard…</p></div><span class="fwb-rs" aria-hidden="true" title="Drag to resize"></span>`;
  document.body.appendChild(win); if (fab) fab.hidden = true;
  let saved = null; try { saved = JSON.parse(ls.get(POS_KEY) || 'null'); } catch (e) { saved = null; }
  place(saved && innerWidth > 640 ? saved : defaultPos());
  win.querySelector('[data-min]').onclick = () => closeWindow();
  drag(win.querySelector('.fwb-h'), (dx, dy, r) => place({ x: r.left + dx, y: r.top + dy, w: r.width, h: r.height }));
  drag(win.querySelector('.fwb-rs'), (dx, dy, r) => place({ x: r.left, y: r.top, w: r.width + dx, h: r.height + dy }));
  try {
    const b = await roughBoard(c); if (!win) return;
    wb = mountWhiteboard(win.querySelector('.fwb-body'), { board: b, storage: boardStorage(), mode: 'practice', role: 'pupil' });
  } catch (e) { if (win) win.querySelector('.fwb-body').innerHTML = `<p class="bad center">The whiteboard couldn’t open: ${esc(e.message)}</p>`; }
}
function closeWindow(silent = false) {
  if (wb) { try { wb.destroy(); } catch (e) { /* already gone */ } wb = null; }
  if (win) { savePos(); win.remove(); win = null; if (!silent) toast('Whiteboard hidden. Your work is saved.'); }
  if (fab) fab.hidden = false;
}
/** Pointer dragging (mouse, finger or pen) for the title bar and the resize corner. */
function drag(handle, move) {
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('a,button')) return; e.preventDefault();
    const sx = e.clientX, sy = e.clientY, r = win.getBoundingClientRect(); handle.setPointerCapture(e.pointerId); win.classList.add('moving');
    const mv = ev => move(ev.clientX - sx, ev.clientY - sy, r);
    const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); win?.classList.remove('moving'); savePos(); };
    handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  });
}
addEventListener('resize', () => { if (win) place(win.getBoundingClientRect().toJSON ? (r => ({ x: r.left, y: r.top, w: r.width, h: r.height }))(win.getBoundingClientRect()) : defaultPos()); });
