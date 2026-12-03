// Fraction Arcade: five fraction games (build, compare, equivalent, add/subtract, number line) at three levels,
// plus a 60-second blitz. Adapted from a standalone page the owner supplied, rebuilt to fit the site: no inline
// scripts (CSP), the site's colours and buttons, keyboard access, and question making kept separate (and tested).
import { R, pick, shuffle, gcd } from './util.js';

export const TYPES = { build: '🍕 Build', compare: '⚖️ Compare', equivalent: '✨ Equivalent', addsub: '➕➖ Add & subtract', numberline: '📏 Number line' };
export const LEVELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const DENS = { easy: [2, 3, 4], medium: [3, 4, 5, 6, 8], hard: [4, 5, 6, 7, 8, 9, 10, 12] };
const POINTS = { easy: 10, medium: 15, hard: 20 };
export const BLITZ_SECONDS = 60;
// Coins (in the pupil app): more for harder levels, up to a daily limit so replaying Easy can't farm them.
export const COINS = { easy: 1, medium: 2, hard: 3 };
export const DAILY_COINS = 30;
/** Coins for one right answer. `tally` is { d: day key, n: coins given that day }; it's updated in place. */
export function award(tally, day, diff) {
  if (tally.d !== day) { tally.d = day; tally.n = 0; delete tally.told; }
  const coins = Math.max(0, Math.min(COINS[diff] || 0, DAILY_COINS - tally.n)); tally.n += coins;
  return { coins, left: DAILY_COINS - tally.n, capped: tally.n >= DAILY_COINS };
}

/* ---------- question makers (pure: no DOM) ---------- */
export function makeQuestion(type, diff) {
  if (type === 'build') { const den = pick(DENS[diff]); return { type, den, num: R(1, den), shape: Math.random() < 0.6 ? 'pie' : 'bar' }; }
  if (type === 'compare') {
    let d1 = pick(DENS[diff]), d2 = pick(DENS[diff]), n1 = R(1, d1 - 1), n2 = R(1, d2 - 1);
    if (Math.random() < 0.22) { // an equivalent pair now and then, so "=" is sometimes right
      const bd = pick([2, 3, 4]), bn = R(1, bd - 1), m = diff === 'easy' ? 2 : pick([2, 3]);
      [n1, d1, n2, d2] = Math.random() < 0.5 ? [bn, bd, bn * m, bd * m] : [bn * m, bd * m, bn, bd];
    }
    const a = n1 * d2, b = n2 * d1;
    return { type, n1, d1, n2, d2, answer: a === b ? '=' : a > b ? '>' : '<' };
  }
  if (type === 'equivalent') {
    const bases = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], ...(diff === 'easy' ? [] : [[2, 5], [3, 5], [1, 5]])];
    const [bn, bd] = pick(bases), m = pick(diff === 'easy' ? [2, 3] : [2, 3, 4]), up = Math.random() < 0.7;
    const [tn, td, an, ad] = up ? [bn, bd, bn * m, bd * m] : [bn * m, bd * m, bn, bd];
    const opts = [{ n: an, d: ad, correct: true }];
    for (let g = 0; opts.length < 4 && g < 200; g++) {
      const d = pick([2, 3, 4, 5, 6, 8, 9, 10, 12]), n = R(1, d - 1);
      if (n * td !== tn * d && !opts.some(o => o.n === n && o.d === d)) opts.push({ n, d, correct: false });
    }
    return { type, tn, td, an, ad, options: shuffle(opts) };
  }
  if (type === 'addsub') {
    let n1, d1, n2, d2, op;
    if (diff === 'easy') { // same denominators
      d1 = d2 = pick([3, 4, 5, 6, 8]); op = Math.random() < 0.55 ? '+' : '-';
      if (op === '+') { n1 = R(1, d1 - 1); n2 = R(1, d1 - n1); } else { n1 = R(2, d1); n2 = R(1, n1 - 1); }
    } else {
      if (diff === 'medium') { [d1, d2] = shuffle(pick([[2, 4], [2, 6], [3, 6], [2, 8], [4, 8], [2, 3], [3, 4], [2, 5]])); }
      else { const pool = [3, 4, 5, 6, 7, 8, 9, 10]; d1 = pick(pool); d2 = pick(pool.filter(x => x !== d1)); }
      n1 = R(1, d1 - 1); n2 = R(1, d2 - 1);
      if (n1 * d2 + n2 * d1 <= d1 * d2 && Math.random() < 0.55) op = '+';
      else {
        op = '-';
        if (n1 * d2 === n2 * d1) { n1 = d1 - 1; n2 = 1; }
        if (n1 * d2 < n2 * d1) [n1, d1, n2, d2] = [n2, d2, n1, d1];
      }
    }
    const rn = op === '+' ? n1 * d2 + n2 * d1 : n1 * d2 - n2 * d1, rd = d1 * d2, g = gcd(rn, rd);
    return { type, n1, d1, n2, d2, op, an: rn / g, ad: rd / g, common: rd / gcd(d1, d2) };
  }
  if (type === 'numberline') { const den = pick({ easy: [2, 3, 4, 5], medium: [3, 4, 5, 6, 8], hard: [3, 4, 5, 6, 7, 8, 9, 10, 12] }[diff]); return { type, den, num: R(1, den - 1) }; }
  throw new Error('Unknown fraction game: ' + type);
}

/* ---------- drawing helpers ---------- */
const frac = (n, d, size = 'lg') => `<span class="fa-frac fa-${size}" aria-label="${n} over ${d}"><span>${n}</span><span>${d}</span></span>`;
const ftxt = (n, d) => `${n}/${d}`;
const range = n => Array.from({ length: n }, (_, i) => i);

function pie(den, filled, { size = 230, onToggle } = {}) {
  const cx = 120, cy = 120, r = 104; let p = '';
  for (let i = 0; i < den; i++) {
    const a0 = i * 2 * Math.PI / den - Math.PI / 2, a1 = (i + 1) * 2 * Math.PI / den - Math.PI / 2;
    const d = den === 1 ? `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0` : `M${cx} ${cy}L${(cx + r * Math.cos(a0)).toFixed(2)} ${(cy + r * Math.sin(a0)).toFixed(2)}A${r} ${r} 0 0 1 ${(cx + r * Math.cos(a1)).toFixed(2)} ${(cy + r * Math.sin(a1)).toFixed(2)}Z`;
    p += `<path d="${d}" data-i="${i}" class="fa-slice${filled.has(i) ? ' on' : ''}"${onToggle ? ` role="button" tabindex="0" aria-pressed="${filled.has(i)}" aria-label="Part ${i + 1} of ${den}"` : ''}/>`;
  }
  const el = document.createElement('div'); el.className = 'fa-pie' + (onToggle ? ' live' : '');
  el.innerHTML = `<svg viewBox="0 0 240 240" style="width:${size}px;height:${size}px" aria-hidden="${!onToggle}">${p}</svg>`;
  if (onToggle) wireParts(el, '.fa-slice', onToggle);
  return el;
}
function strip(den, filled, { mini = false, alt = false, onToggle } = {}) {
  const el = document.createElement('div'); el.className = 'fa-bar' + (mini ? ' mini' : '') + (alt ? ' alt' : '') + (onToggle ? ' live' : '');
  el.innerHTML = range(den).map(i => `<span data-i="${i}" class="fa-seg${filled.has(i) ? ' on' : ''}"${onToggle ? ` role="button" tabindex="0" aria-pressed="${filled.has(i)}" aria-label="Part ${i + 1} of ${den}"` : ''}></span>`).join('');
  if (onToggle) wireParts(el, '.fa-seg', onToggle);
  return el;
}
function wireParts(el, sel, onToggle) {
  const hit = t => { const p = t.closest(sel); if (!p) return; const on = onToggle(+p.dataset.i); if (on === undefined) return; p.classList.toggle('on', on); p.setAttribute('aria-pressed', on); };
  el.addEventListener('click', e => hit(e.target));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(e.target); } });
}

/* ---------- little sounds (Web Audio, no files) ---------- */
let actx = null;
function tone(freqs, dur = 0.14, type = 'sine') {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx ||= new AC(); if (actx.state === 'suspended') actx.resume();
    const t0 = actx.currentTime;
    freqs.forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(), t = t0 + i * 0.075; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur); });
  } catch { /* sound is optional */ }
}
const SFX = { click: () => tone([480], 0.045, 'triangle'), right: () => tone([523.25, 659.25, 783.99], 0.16), wrong: () => tone([240, 190], 0.2, 'sawtooth'), done: () => tone([523.25, 659.25, 783.99, 1046.5], 0.25, 'triangle') };

/* ---------- confetti ---------- */
function confetti(n = 60) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'fa-confetti'; cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
  const ctx = cv.getContext('2d'), cols = ['#3B5BDB', '#1D8F52', '#FFC23D', '#E8553A', '#0E9488', '#5B55D6'];
  let ps = range(n).map(() => ({ x: cv.width / 2 + (Math.random() - .5) * 180, y: cv.height / 2 - 60, vx: (Math.random() - .5) * 14, vy: -Math.random() * 12 - 3, s: Math.random() * 7 + 4, c: pick(cols), r: Math.random() * 6, vr: (Math.random() - .5) * .25, life: 85 }));
  (function frame() {
    ctx.clearRect(0, 0, cv.width, cv.height); ps = ps.filter(p => p.life > 0);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += .35; p.r += p.vr; p.life--; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = Math.min(1, p.life / 25); ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); ctx.restore(); }
    if (ps.length) requestAnimationFrame(frame); else cv.remove();
  })();
}

/**
 * Mount the Fraction Arcade in `host`.
 * opts.best(): blitz best score · opts.setBest(n) · opts.earn(level): reward a right answer (optional)
 */
export function mountFractions(host, opts = {}) {
  const S = { mode: 'mix', diff: 'easy', score: 0, streak: 0, sound: true, answered: false, q: null, picked: new Set(),
    blitz: false, timeLeft: 0, bScore: 0, bRight: 0, bTries: 0, bStreak: 0, timer: null, auto: null };
  const best = () => +(opts.best?.() || 0);
  const pill = (k, l, on, attr) => `<button class="pill${on ? ' on' : ''}" ${attr}="${k}" aria-pressed="${on}">${l}</button>`;

  host.innerHTML = `<div class="fa">
    <div class="fa-top"><div class="fa-stats"><span class="fa-stat" title="Score">⭐ <b data-score>0</b></span><span class="fa-stat" title="Streak">🔥 <b data-streak>0</b></span><span class="fa-stat" title="Best 60-second blitz">🏆 <b data-best>${best()}</b></span></div>
      <div class="fa-acts"><button class="btn sm fa-blitzbtn" data-blitz>⏱️ 60s blitz</button><button class="btn sm ghost" data-sound aria-label="Sound on" title="Sound">🔊</button></div></div>
    <div class="fa-timer" data-timer hidden><b data-tl>60s</b><span class="fa-track"><i data-tf></i></span></div>
    <div class="fa-ctrls"><div class="vb-band" role="group" aria-label="Game">${pill('mix', '🎲 Mix', true, 'data-mode')}${Object.entries(TYPES).map(([k, l]) => pill(k, l, false, 'data-mode')).join('')}</div>
      <div class="vb-band" role="group" aria-label="Level">${Object.entries(LEVELS).map(([k, l]) => pill(k, l, k === S.diff, 'data-diff')).join('')}</div></div>
    <div class="fa-main"><div class="fa-prompt" data-prompt><span class="fa-badge" data-badge></span><div class="fa-ask" data-ask></div></div>
      <div class="fa-stage" data-stage></div><div data-hint></div><div class="fa-fb" data-fb role="status" aria-live="polite"></div><div class="fa-row" data-actions></div></div></div>`;
  const $ = s => host.querySelector(s);
  const E = { score: $('[data-score]'), streak: $('[data-streak]'), best: $('[data-best]'), blitz: $('[data-blitz]'), timer: $('[data-timer]'), tl: $('[data-tl]'), tf: $('[data-tf]'), prompt: $('[data-prompt]'), badge: $('[data-badge]'), ask: $('[data-ask]'), stage: $('[data-stage]'), hint: $('[data-hint]'), fb: $('[data-fb]'), actions: $('[data-actions]') };
  const play = k => S.sound && SFX[k]();
  const stats = () => { E.score.textContent = S.blitz ? S.bScore : S.score; E.streak.textContent = S.streak; E.best.textContent = best(); };
  const btn = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = fn; return b; };
  const hint = html => btn('💡 Hint', '', () => { E.hint.innerHTML = `<p class="fa-hint">${html}</p>`; });
  const warn = html => { E.hint.innerHTML = `<p class="fa-hint warn">${html}</p>`; };

  function next() {
    clearTimeout(S.auto); S.answered = false; S.picked = new Set();
    E.prompt.hidden = false; E.hint.innerHTML = ''; E.fb.className = 'fa-fb'; E.fb.innerHTML = ''; E.stage.innerHTML = ''; E.actions.innerHTML = '';
    const type = S.mode === 'mix' ? pick(Object.keys(TYPES)) : S.mode;
    S.q = makeQuestion(type, S.diff);
    ({ build, compare, equivalent, addsub, numberline })[type](S.q);
  }

  function build(q) {
    E.badge.textContent = '🍕 Build the fraction';
    E.ask.innerHTML = `Shade ${frac(q.num, q.den)} of the ${q.shape === 'pie' ? 'pizza' : 'bar'}`;
    const counter = document.createElement('p'); counter.className = 'muted fa-count';
    const toggle = i => { if (S.answered) return; play('click'); S.picked.has(i) ? S.picked.delete(i) : S.picked.add(i); counter.textContent = `Shaded: ${S.picked.size} of ${q.den} parts`; return S.picked.has(i); };
    E.stage.append(q.shape === 'pie' ? pie(q.den, S.picked, { onToggle: toggle }) : strip(q.den, S.picked, { onToggle: toggle }));
    if (S.diff === 'easy') { counter.textContent = `Shaded: 0 of ${q.den} parts`; E.stage.append(counter); }
    E.actions.append(hint(`The bottom number (<b>${q.den}</b>) is how many equal parts. Shade <b>${q.num}</b> of them.`), btn('Check', 'primary', () => {
      if (S.answered) return; const n = S.picked.size;
      finish(n === q.num, n === q.num ? `Brilliant! ${n} out of ${q.den} equal parts is ${ftxt(q.num, q.den)}.` : `You shaded ${ftxt(n, q.den)}, but we needed ${ftxt(q.num, q.den)}.`);
    }));
  }

  function compare(q) {
    E.badge.textContent = '⚖️ Compare fractions'; E.ask.textContent = 'Choose the right sign to compare the fractions';
    const card = (n, d) => { const c = document.createElement('div'); c.className = 'fa-card'; c.innerHTML = frac(n, d); const v = document.createElement('div'); if (S.diff === 'easy') v.append(pie(d, new Set(range(n)), { size: 105 })); c.append(v); return [c, v]; };
    const [c1, v1] = card(q.n1, q.d1), [c2, v2] = card(q.n2, q.d2);
    const ops = document.createElement('div'); ops.className = 'fa-ops';
    const names = { '<': 'is less than', '=': 'is equal to', '>': 'is greater than' };
    ['<', '=', '>'].forEach(sym => ops.append(btn(sym, 'fa-op', e => {
      if (S.answered) return; const ok = sym === q.answer;
      ops.querySelectorAll('button').forEach(b => { b.disabled = true; if (b.textContent === q.answer) b.classList.add('right'); else if (b === e.currentTarget && !ok) b.classList.add('wrong'); });
      if (S.diff !== 'easy') { v1.append(pie(q.d1, new Set(range(q.n1)), { size: 105 })); v2.append(pie(q.d2, new Set(range(q.n2)), { size: 105 })); }
      finish(ok, `${ftxt(q.n1, q.d1)} ${names[q.answer]} ${ftxt(q.n2, q.d2)}.`);
    })));
    ops.querySelectorAll('button').forEach(b => b.setAttribute('aria-label', names[b.textContent]));
    const row = document.createElement('div'); row.className = 'fa-cmp'; row.append(c1, ops, c2); E.stage.append(row);
    E.actions.append(hint(`Compare each fraction with <b>½</b>, or cross-multiply: ${q.n1}×${q.d2} and ${q.n2}×${q.d1}.`));
  }

  function equivalent(q) {
    E.badge.textContent = '✨ Equivalent fractions'; E.ask.innerHTML = `Which fraction is equal to ${frac(q.tn, q.td)}?`;
    E.stage.append(pie(q.td, new Set(range(q.tn)), { size: 175 }));
    const grid = document.createElement('div'); grid.className = 'fa-grid';
    q.options.forEach(o => { const b = btn('', 'fa-choice', () => {
      if (S.answered) return;
      grid.querySelectorAll('button').forEach((x, i) => { x.disabled = true; if (q.options[i].correct) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      finish(o.correct, o.correct ? `Spot on! ${ftxt(q.tn, q.td)} and ${ftxt(q.an, q.ad)} are equivalent.` : `Not quite: ${ftxt(q.tn, q.td)} is equivalent to ${ftxt(q.an, q.ad)}.`);
    }); b.innerHTML = frac(o.n, o.d, 'md'); grid.append(b); });
    E.stage.append(grid);
    E.actions.append(hint(`Multiply or divide the top <b>and</b> bottom of ${ftxt(q.tn, q.td)} by the same number.`));
  }

  function addsub(q) {
    E.badge.textContent = '➕➖ Add and subtract'; E.ask.textContent = 'Work out the answer';
    const term = (n, d, alt) => { const t = document.createElement('div'); t.className = 'fa-term'; t.innerHTML = frac(n, d); if (S.diff === 'easy') t.append(strip(d, new Set(range(n)), { mini: true, alt })); return t; };
    const sym = s => { const x = document.createElement('span'); x.className = 'fa-sym'; x.textContent = s === '-' ? '−' : s; return x; };
    const inp = document.createElement('div'); inp.className = 'fa-in';
    inp.innerHTML = `<input type="number" inputmode="numeric" min="0" aria-label="Top number (numerator)" data-n><i></i><input type="number" inputmode="numeric" min="1" aria-label="Bottom number (denominator)" data-d>`;
    const box = document.createElement('div'); box.className = 'fa-eq'; box.append(term(q.n1, q.d1), sym(q.op), term(q.n2, q.d2, true), sym('='), inp); E.stage.append(box);
    const [ni, di] = [inp.querySelector('[data-n]'), inp.querySelector('[data-d]')]; setTimeout(() => ni.focus({ preventScroll: true }), 40);
    const check = () => {
      if (S.answered) return; const n = parseInt(ni.value, 10), d = parseInt(di.value, 10);
      if (Number.isNaN(n) || Number.isNaN(d) || n < 0 || d <= 0) return warn('Type a whole number on the top and on the bottom (the bottom must be more than 0).');
      ni.disabled = di.disabled = true; const ok = n * q.ad === q.an * d, exact = n === q.an && d === q.ad, sum = `${ftxt(q.n1, q.d1)} ${q.op === '-' ? '−' : '+'} ${ftxt(q.n2, q.d2)} = ${ftxt(q.an, q.ad)}`;
      finish(ok, ok ? (exact ? `Exactly right! ${sum}.` : `Correct! ${ftxt(n, d)} simplifies to ${ftxt(q.an, q.ad)}.`) : `Not quite: ${sum}.`);
    };
    [ni, di].forEach(x => x.addEventListener('keydown', e => { if (e.key === 'Enter') check(); }));
    E.actions.append(hint(q.d1 === q.d2 ? `The bottom numbers match (<b>${q.d1}</b>). Keep ${q.d1} on the bottom and ${q.op === '+' ? 'add' : 'subtract'} the top numbers.` : `Find a common denominator first: <b>${q.common}</b> works for ${q.d1} and ${q.d2}.`), btn('Check', 'primary', check));
  }

  function numberline(q) {
    E.badge.textContent = '📏 Number line'; E.ask.innerHTML = `Put the marker on ${frac(q.num, q.den)}`;
    const x0 = 40, W = 440, y = 66, hard = S.diff === 'hard', ticks = hard ? 2 : q.den; let marks = '';
    for (let i = 0; i <= ticks; i++) {
      const x = x0 + i / ticks * W, end = i === 0 || i === ticks;
      marks += `<line x1="${x}" x2="${x}" y1="${y - (end ? 14 : 9)}" y2="${y + (end ? 14 : 9)}" class="${end ? 'fa-tk end' : 'fa-tk'}"/>`;
      if (end || S.diff === 'easy' || (hard && i === 1)) marks += `<text x="${x}" y="${y + 34}" class="${end ? 'fa-tl end' : 'fa-tl'}">${i === 0 ? '0' : i === ticks ? '1' : hard ? '½' : `${i}/${q.den}`}</text>`;
    }
    const tx = x0 + q.num / q.den * W;
    const card = document.createElement('div'); card.className = 'fa-nl';
    card.innerHTML = `<svg viewBox="0 0 520 120" role="slider" tabindex="0" aria-label="Number line from 0 to 1" aria-valuemin="0" aria-valuemax="1" aria-valuetext="No marker yet"><line x1="${x0}" x2="${x0 + W}" y1="${y}" y2="${y}" class="fa-axis"/>${marks}
      <g data-target hidden><circle cx="${tx}" cy="${y}" r="9" class="fa-tdot"/><text x="${tx}" y="${y - 22}" class="fa-tl tgt">${ftxt(q.num, q.den)}</text></g>
      <g data-pin hidden class="fa-pin"><line y1="${y - 20}" y2="${y}"/><circle cy="${y - 24}" r="11"/><circle cy="${y}" r="6"/></g></svg>
      <p class="muted sm">${hard ? 'Click or drag along the line to estimate. Arrow keys work too.' : 'Click or drag along the line; the marker snaps to a mark. Arrow keys work too.'}</p>`;
    E.stage.append(card);
    const svg = card.querySelector('svg'), pin = card.querySelector('[data-pin]'), tgt = card.querySelector('[data-target]');
    q.user = null;
    const place = r => {
      r = Math.max(0, Math.min(1, r)); r = hard ? Math.round(r * 100) / 100 : Math.round(r * q.den) / q.den; q.user = r;
      const x = x0 + r * W; pin.hidden = false; pin.querySelectorAll('line').forEach(l => { l.setAttribute('x1', x); l.setAttribute('x2', x); }); pin.querySelectorAll('circle').forEach(c => c.setAttribute('cx', x));
      svg.setAttribute('aria-valuenow', r); svg.setAttribute('aria-valuetext', hard ? `${Math.round(r * 100)} hundredths of the way` : `${Math.round(r * q.den)}/${q.den}`);
    };
    const fromEvent = e => { const b = svg.getBoundingClientRect(); place(((e.clientX - b.left) / b.width * 520 - x0) / W); };
    let drag = false;
    svg.addEventListener('pointerdown', e => { if (S.answered) return; drag = true; svg.setPointerCapture(e.pointerId); play('click'); fromEvent(e); });
    svg.addEventListener('pointermove', e => { if (drag && !S.answered) fromEvent(e); });
    ['pointerup', 'pointercancel'].forEach(t => svg.addEventListener(t, () => { drag = false; }));
    svg.addEventListener('keydown', e => {
      if (S.answered) return; const step = hard ? 0.01 : 1 / q.den;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); place((q.user ?? 0) + step); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); place((q.user ?? 0) - step); }
      else if (e.key === 'Enter') check();
    });
    const check = () => {
      if (S.answered) return; if (q.user === null) return warn('Put your marker on the line first.');
      const diff = Math.abs(q.user - q.num / q.den), ok = diff <= (hard ? 0.055 : 0.001), off = Math.round(diff * 100);
      pin.classList.add(ok ? 'right' : 'wrong'); if (!ok || hard) tgt.hidden = false;
      finish(ok, ok ? (hard ? `Bullseye! You were within ${off} hundredths of ${ftxt(q.num, q.den)}.` : `Right on! That mark is ${ftxt(q.num, q.den)}.`)
        : (hard ? `Close: ${off} hundredths away. The green dot shows exactly where ${ftxt(q.num, q.den)} is.` : `Not quite: count ${q.num} of the ${q.den} equal jumps from 0 (green dot).`));
    };
    E.actions.append(hint(hard ? `Is ${ftxt(q.num, q.den)} more or less than ½? It is ${q.num * 2 > q.den ? 'more than' : q.num * 2 < q.den ? 'less than' : 'exactly'} ½.` : `The line from 0 to 1 is split into <b>${q.den}</b> equal jumps. Count <b>${q.num}</b> jumps from 0.`), btn('Check', 'primary', check));
  }

  function finish(ok, msg) {
    S.answered = true; E.hint.innerHTML = ''; if (S.blitz) S.bTries++;
    if (ok) {
      play('right'); S.streak++; if (S.blitz) S.bStreak = Math.max(S.bStreak, S.streak);
      const bonus = S.streak >= 3 ? 5 : 0, pts = POINTS[S.diff] + bonus;
      if (S.blitz) { S.bScore += pts; S.bRight++; } else { S.score += pts; if (S.streak % 3 === 0) confetti(55); }
      E.fb.className = 'fa-fb show ok'; E.fb.textContent = `✅ ${msg} (+${pts} points${bonus ? ' 🔥' : ''})`;
      opts.earn?.(S.diff);
    } else { play('wrong'); S.streak = 0; E.fb.className = 'fa-fb show no'; E.fb.textContent = `❌ ${msg}`; }
    stats(); E.actions.innerHTML = '';
    const nb = btn('Next question →', 'primary', next); E.actions.append(nb); nb.focus({ preventScroll: true });
    if (S.blitz) S.auto = setTimeout(() => { if (S.blitz) next(); }, 850);
  }

  /* ---------- 60-second blitz ---------- */
  const timerUI = () => { E.tl.textContent = `${S.timeLeft}s`; E.tf.style.width = `${Math.max(0, S.timeLeft / BLITZ_SECONDS * 100)}%`; };
  function startBlitz() {
    stopTimers(); Object.assign(S, { blitz: true, timeLeft: BLITZ_SECONDS, bScore: 0, bRight: 0, bTries: 0, bStreak: 0, streak: 0 });
    E.blitz.textContent = '⏹️ Stop blitz'; E.blitz.classList.add('on'); E.timer.hidden = false; stats(); timerUI(); next();
    S.timer = setInterval(() => { S.timeLeft--; timerUI(); if (S.timeLeft <= 0) endBlitz(); }, 1000);
  }
  function stopTimers() { clearInterval(S.timer); clearTimeout(S.auto); S.timer = S.auto = null; }
  function stopBlitz() { stopTimers(); S.blitz = false; E.blitz.textContent = '⏱️ 60s blitz'; E.blitz.classList.remove('on'); E.timer.hidden = true; stats(); next(); }
  function endBlitz() {
    stopTimers(); S.blitz = false; E.blitz.textContent = '⏱️ 60s blitz'; E.blitz.classList.remove('on'); play('done');
    const record = S.bScore > best(); if (record) { opts.setBest?.(S.bScore); confetti(90); }
    const acc = S.bTries ? Math.round(S.bRight / S.bTries * 100) : 0; stats();
    E.prompt.hidden = true; E.hint.innerHTML = ''; E.fb.className = 'fa-fb'; E.actions.innerHTML = '';
    E.stage.innerHTML = `<div class="fa-sum"><div class="fa-sum-ic" aria-hidden="true">${record ? '🏆' : '⏱️'}</div><h3>${record ? 'New best score!' : "Time's up!"}</h3>
      <div class="fa-sum-g"><div><b>${S.bScore}</b><span>Score</span></div><div><b>${S.bRight}/${S.bTries}</b><span>Correct</span></div><div><b>${acc}%</b><span>Accuracy</span></div><div><b>${S.bStreak}</b><span>Best streak</span></div></div>
      <div class="fa-row"></div></div>`;
    E.stage.querySelector('.fa-row').append(btn('⏱️ Play again', 'primary', startBlitz), btn('Back to practice', '', stopBlitz));
  }

  host.querySelectorAll('[data-mode],[data-diff]').forEach(b => b.onclick = () => {
    const k = b.dataset.mode ? 'mode' : 'diff', attr = 'data-' + k;
    host.querySelectorAll(`[${attr}]`).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    S[k] = b.dataset[k]; next();
  });
  E.blitz.onclick = () => S.blitz ? stopBlitz() : startBlitz();
  $('[data-sound]').onclick = e => { S.sound = !S.sound; e.currentTarget.textContent = S.sound ? '🔊' : '🔇'; e.currentTarget.setAttribute('aria-label', S.sound ? 'Sound on' : 'Sound off'); };
  // Stop the clock when the page changes (the app swaps pages without reloading).
  const gone = new MutationObserver(() => { if (!host.isConnected) { stopTimers(); gone.disconnect(); } });
  gone.observe(document.body, { childList: true, subtree: true });
  next();
  return { stop: stopTimers };
}
