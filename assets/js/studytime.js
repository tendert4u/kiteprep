// Counts minutes of learning in the pupil's area (only while the page is open, visible and being used), and shows a
// rest reminder once a day when the total passes 2 hours 30 minutes. The minutes are kept on the child (c.studyLog),
// so parents see them too. Nothing here stops a child working; it is advice.
import * as st from './store.js';
import { modal } from './ui.js';
import { addStudy, fmtMins, REST_MESSAGE, STUDY_LIMIT_MINS, ymd } from './schedule.js';

const IDLE_MS = 2 * 60e3; // no taps, clicks or keys for 2 minutes: not counted
let last = Date.now(), started = false;
export function startStudyClock() {
  if (started || typeof window === 'undefined') return; started = true;
  for (const ev of ['pointerdown', 'keydown', 'input', 'scroll']) window.addEventListener(ev, () => { last = Date.now(); }, { passive: true, capture: true });
  setInterval(tick, 60e3);
}
function tick() {
  if (document.visibilityState !== 'visible' || !location.hash.startsWith('#/kid') || Date.now() - last > IDLE_MS) return;
  const c = st.activeChild(); if (!c) return;
  const r = addStudy(c, 1); st.persist();
  if (r.total >= STUDY_LIMIT_MINS && c.restNoted !== ymd(Date.now())) { c.restNoted = ymd(Date.now()); st.persist(); restReminder(c, r.total); }
}
export function restReminder(c, total) {
  const m = modal(`<div class="restmodal"><p class="rest-ic" aria-hidden="true">⏸️</p><h2>Time for a proper rest, ${c.name}</h2>
    <p>You’ve been learning for <b>${fmtMins(total)}</b> today. Brilliant effort!</p><p>${REST_MESSAGE}</p>
    <p class="muted sm">Grown-ups: this is a reminder, not a lock. Extra learning is still possible if you decide it’s right today.</p>
    <div class="cta"><button class="btn primary" data-ok>OK, I’ll take a break</button></div></div>`);
  m.el.querySelector('[data-ok]').onclick = m.close;
}
