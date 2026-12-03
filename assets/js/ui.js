// Shared UI components
import { esc } from './util.js';
import { SUBJECTS } from './data/exams.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const go = h => { if (location.hash === h) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; };

export function ring(pct, { size = 64, label, cls = '' } = {}) {
  const r = 26, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct || 0));
  return `<svg class="ring ${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${label || v + '%'}"><circle cx="32" cy="32" r="${r}" class="ring-bg"/><circle cx="32" cy="32" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v / 100)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" class="ring-t">${label ?? v + '%'}</text></svg>`;
}
export const bar = (pct, cls = '') => `<span class="pbar ${cls}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></span>`;
export const subjTag = s => `<span class="stag s-${s}">${SUBJECTS[s].icon} ${SUBJECTS[s].short}</span>`;
export const tick = done => done ? '<span class="tick yes" title="Complete" aria-label="Complete">✓</span>' : '<span class="tick" aria-label="Not complete yet"></span>';
export const statusChip = st => ({ new: '<span class="chip c-new">Not started</span>', learning: '<span class="chip c-warn">Learning</span>', 'secure-ish': '<span class="chip c-prog">Nearly there</span>', complete: `<span class="chip c-good">${st.medal || ''} complete</span>` })[st.status];
export const speedChip = st => !st.speed ? '<span class="muted">—</span>' : `<span class="chip ${st.speed === 'Fast' ? 'c-good' : st.speed === 'On pace' ? 'c-prog' : 'c-warn'}">${st.speed}</span>`;
export const date = (d, o = { day: 'numeric', month: 'short' }) => new Date(d).toLocaleDateString('en-GB', o);
export const dateTime = d => new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export function rel(d) { const s = (d - Date.now()) / 1000; const a = Math.abs(s); const u = a < 3600 ? [Math.round(a / 60), 'min'] : a < 86400 ? [Math.round(a / 3600), 'hour'] : [Math.round(a / 86400), 'day']; const t = `${u[0]} ${u[1]}${u[0] === 1 ? '' : 's'}`; return s > 0 ? `in ${t}` : `${t} ago`; }

/* ---------- explanatory tooltips ----------
   Any element with data-tip="<html>" shows an explanation on hover, keyboard focus or tap.
   tip(html) returns the attributes to add (the HTML is escaped into the attribute). */
export const tip = (html, detail = null, cid = '') => ` data-tip="${esc(html)}" tabindex="0"${detail ? ` data-detail="${esc(cid + '|' + detail)}"` : ''}`;
/** Where a tooltip's "full breakdown" lives: the pupil area, or the child's report in the parent area. */
export function detailHref(v) { const [cid, d] = v.split('|'); if (location.hash.startsWith('#/kid')) return `#/kid/explain/${d}`; const m = location.hash.match(/^#\/parent\/child\/([^/?]+)/); const id = cid || (m && m[1]); return id ? `#/parent/child/${id}/explain/${d}` : null; }
let tipEl = null, tipFor = null;
function showTip(el) {
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tipbox'; tipEl.setAttribute('role', 'tooltip'); tipEl.id = 'sw-tip'; document.body.appendChild(tipEl); }
  tipFor = el; tipEl.innerHTML = el.dataset.tip + (el.dataset.detail ? `<span class="tf more">${matchMedia('(hover: hover)').matches ? 'Click' : 'Tap again'} for the full breakdown →</span>` : ''); tipEl.hidden = false; el.setAttribute('aria-describedby', 'sw-tip');
  const r = el.getBoundingClientRect(); const w = Math.min(340, window.innerWidth - 24); tipEl.style.maxWidth = w + 'px';
  const tw = tipEl.offsetWidth, th = tipEl.offsetHeight; let x = r.left + r.width / 2 - tw / 2; x = Math.max(12, Math.min(window.innerWidth - tw - 12, x));
  let y = r.bottom + 8; if (y + th > window.innerHeight - 8) y = Math.max(8, r.top - th - 8);
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
}
function hideTip() { if (tipEl) tipEl.hidden = true; if (tipFor) tipFor.removeAttribute('aria-describedby'); tipFor = null; }
export function initTips() {
  if (window.__swTips) return; window.__swTips = true;
  const hoverable = matchMedia('(hover: hover)').matches;
  document.addEventListener('mouseover', e => { if (!hoverable) return; const el = e.target.closest('[data-tip]'); if (el && el !== tipFor) showTip(el); else if (!el && tipFor) hideTip(); });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) showTip(el); });
  document.addEventListener('focusout', e => { if (e.target.closest('[data-tip]')) hideTip(); });
  // Click (or second tap on touch screens) opens the full breakdown page; captured so it wins over row links.
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tip]');
    if (el && el.dataset.detail && (hoverable || tipFor === el)) { const href = detailHref(el.dataset.detail); if (href) { e.preventDefault(); e.stopPropagation(); hideTip(); go(href); return; } }
    if (el && !e.target.closest('a,button:not([data-tip]),input,select')) { tipFor === el ? hideTip() : showTip(el); } else if (!e.target.closest('.tipbox')) hideTip();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); const el = e.target.closest && e.target.closest('[data-detail]'); if (el && (e.key === 'Enter' || e.key === ' ')) { const href = detailHref(el.dataset.detail); if (href) { e.preventDefault(); hideTip(); go(href); } } });
  window.addEventListener('scroll', hideTip, { passive: true }); window.addEventListener('hashchange', hideTip);
}

export function toast(msg, kind = '') {
  let host = $('.toasts'); if (!host) { host = document.createElement('div'); host.className = 'toasts'; host.setAttribute('aria-live', 'polite'); document.body.appendChild(host); }
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = msg; host.appendChild(t); setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3700);
}
export function modal(html, { wide = false, onClose } = {}) {
  const el = document.createElement('div'); el.className = 'modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="modal-card ${wide ? 'wide' : ''}"><button class="modal-x" aria-label="Close">✕</button>${html}</div>`;
  document.body.appendChild(el); document.body.classList.add('noscroll');
  const close = () => { el.remove(); if (!$('.modal') && !$('.vmodal')) document.body.classList.remove('noscroll'); document.removeEventListener('keydown', k); onClose && onClose(); };
  const k = e => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', k);
  el.querySelector('.modal-x').onclick = close; el.addEventListener('click', e => { if (e.target === el) close(); });
  const f = el.querySelector('input,button:not(.modal-x),select'); f && f.focus();
  return { el, close };
}
/** In-page confirmation (native confirm() is blocked in some embedded viewers). Resolves true/false. */
export function ask(message, { ok = 'Yes', cancel = 'Cancel', danger = false, title = '' } = {}) {
  return new Promise(res => { let done = false;
    const m = modal(`${title ? `<h2>${esc(title)}</h2>` : ''}<p class="ask-msg">${esc(message)}</p><div class="cta"><button class="btn ${danger ? 'danger' : 'primary'}" data-ok>${esc(ok)}</button><button class="btn" data-no>${esc(cancel)}</button></div>`, { onClose: () => { if (!done) res(false); } });
    m.el.querySelector('[data-ok]').onclick = () => { done = true; m.close(); res(true); };
    m.el.querySelector('[data-no]').onclick = () => { done = true; m.close(); res(false); };
    m.el.querySelector('[data-ok]').focus(); });
}
export function certificateHTML(cert, extra = {}) {
  const medal = { Gold: '🥇', Silver: '🥈', Bronze: '🥉' }[cert.medal] || '🏅';
  const kind = { topic: 'Topic Mastery', subject: 'Subject Completion', mock: 'Mock Examination', homework: 'Homework Excellence' }[cert.type] || 'Achievement';
  return `<div class="cert" data-medal="${esc(cert.medal || '')}">
    <div class="cert-in"><div class="cert-logo">${LOGO}<span>KitePrep</span><small class="slogan">11+ ready. SATs ready. Secondary school ready.</small></div><p class="cert-kind">Certificate of ${kind}</p><p class="cert-pre">This is to certify that</p>
    <h2 class="cert-name">${esc(cert.name)}</h2><p class="cert-pre">has achieved</p><h3 class="cert-title">${esc(cert.title)}</h3><p class="cert-detail">${esc(cert.detail)}</p>
    <div class="cert-foot"><div><b>${date(cert.date, { day: 'numeric', month: 'long', year: 'numeric' })}</b><small>Date awarded</small></div><div class="cert-medal">${medal}<small>${esc(cert.medal || '')}</small></div><div><b class="sig">Pip &amp; the KitePrep team</b><small>Head of Learning</small></div></div>
    ${extra.id ? `<p class="cert-id">Certificate ID ${esc(cert.id)}</p>` : ''}</div></div>`;
}
export function showCert(cert) {
  const m = modal(`<div class="cert-wrap">${certificateHTML(cert, { id: true })}</div>${window.self === window.top ? '<div class="cta center"><button class="btn primary" data-print>🖨 Print or save as PDF</button></div>' : ''}`, { wide: true });
  const pb = m.el.querySelector('[data-print]'); if (pb) pb.onclick = () => { document.body.classList.add('printing-cert'); m.el.classList.add('print-me'); window.print(); setTimeout(() => { document.body.classList.remove('printing-cert'); m.el.classList.remove('print-me'); }, 500); };
}
export const LOGO = `<svg viewBox="0 0 40 40" class="logo" aria-hidden="true"><g transform="rotate(12 21 15)"><path d="M8.84 11Q8.94 10.37 9.6 9.8Q19.7 1.2 21 1.2V11Z" class="k1"/><path d="M21 1.2Q22.3 1.2 32.4 9.8Q33.06 10.37 33.16 11L21 11Z" class="k2"/><path d="M21 29.3Q20.3 29.3 19.6 28.3L9.3 12.5Q8.72 11.71 8.84 11H21Z" class="k3"/><path d="M33.16 11Q33.28 11.71 32.7 12.5L22.4 28.3Q21.7 29.3 21 29.3V11Z" class="k4"/><path d="M21 2V28.6M9 11H33" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M15.6 7.6h3.4M17.3 5.9v3.4" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.1"/><path d="M25.3 5.4l2 3.4h-4z" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1"/><path d="M13.4 20.6l2.4-6.4 2.4 6.4M14.3 18.4h3" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.2"/><path d="M23.6 15.4a1.9 1.9 0 1 1 2.6 1.8c-.7.3-.9.7-.9 1.4" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.2"/><circle cx="25.3" cy="20.4" r=".75" fill="#fff"/><path d="M21 30C20 33 17 33.2 16.4 35.8S13.6 38.8 11.8 39.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" class="kt"/><path d="M19.1 32.9l-1.9-1.4v2.6zM19.1 32.9l1.6 1.6.7-2.5z" class="k1"/><path d="M15.4 37.3l-1.9-1.4v2.6zM15.4 37.3l1.6 1.6.7-2.5z" class="k3"/></g></svg>`;

/** Accessible bar chart of daily activity (correct vs. incorrect). */
export function activityChart(days) {
  const W = 560, H = 170, pad = 28, bw = (W - pad * 2) / days.length; const max = Math.max(10, ...days.map(d => d.n));
  const y = v => H - 24 - v / max * (H - 44);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Questions answered per day over the last ${days.length} days">`;
  [0, .5, 1].forEach(f => { const v = Math.round(max * f); s += `<line x1="${pad}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${pad - 6}" y="${y(v) + 4}" text-anchor="end" class="axis">${v}</text>`; });
  days.forEach((d, i) => { const x = pad + i * bw + 3, w = bw - 6; const ok = d.ok, no = d.n - d.ok;
    if (d.n) { s += `<rect x="${x}" y="${y(ok)}" width="${w}" height="${y(0) - y(ok)}" rx="3" class="bar-ok"><title>${date(d.day)}: ${ok} correct</title></rect>`; if (no) s += `<rect x="${x}" y="${y(d.n)}" width="${w}" height="${y(ok) - y(d.n) - 2}" rx="3" class="bar-no"><title>${date(d.day)}: ${no} to review</title></rect>`; }
    if (i % 2 === days.length % 2 || days.length < 10) s += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle" class="axis">${new Date(d.day).toLocaleDateString('en-GB', { weekday: 'narrow' })}${new Date(d.day).getDate()}</text>`; });
  return `<div class="legend"><span><i class="bar-ok"></i>Correct</span><span><i class="bar-no"></i>To review</span></div><div class="scrollx">${s}</svg></div>`;
}
