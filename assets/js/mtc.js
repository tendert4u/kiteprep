// Year 4 Multiplication Tables Check (MTC) practice, in the same format as the real check: 3 practice questions,
// then 25 questions from the 2–12 times tables, 6 seconds each, typed on an on-screen number pad, with a short pause
// between questions and no marking until the end. Plus a trainer that drills the child's weakest facts.
import { esc } from './util.js';
import * as st from './store.js';
import { toast, go, $, $$, date, showCert } from './ui.js';

const SECS = 6, PAUSE = 3, N = 25;
export const factKey = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`;
export function mtcOf(c) { return c.mtc ||= { attempts: [], facts: {} }; }
/** Accuracy for each times table 2–12 (null when not practised). */
export function tableStats(c) {
  const F = mtcOf(c).facts; const out = {};
  for (let t = 2; t <= 12; t++) { let n = 0, k = 0, ms = 0; for (let b = 2; b <= 12; b++) { const f = F[factKey(t, b)]; if (f) { n += f.n; k += f.k; ms += f.ms; } } out[t] = n ? { acc: Math.round(k / n * 100), n, avg: Math.round(ms / n / 100) / 10 } : null; }
  return out;
}
/** 25 questions like the real check: tables 2–12, more of the harder ones (6, 7, 8, 9, 12), no repeats. */
export function checkQuestions(n = N, rnd = Math.random) {
  const weight = t => [6, 7, 8, 9, 12].includes(t) ? 3 : t === 10 || t === 2 ? 1 : 2; const pool = [];
  for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) for (let w = 0; w < weight(a) + weight(b) - 2; w++) pool.push([a, b]);
  const seen = new Set(), out = []; while (out.length < n) { const [a, b] = pool[Math.floor(rnd() * pool.length)]; const k = `${a}x${b}`; if (!seen.has(k)) { seen.add(k); out.push([a, b]); } } return out;
}
/** Trainer questions: the child's weakest and slowest facts first, mixed with a few unseen ones. */
export function trainerQuestions(c, n = 15) {
  const F = mtcOf(c).facts; const all = []; for (let a = 2; a <= 12; a++) for (let b = a; b <= 12; b++) { const f = F[factKey(a, b)]; all.push({ a, b, s: f ? (f.k / f.n) - (f.ms / f.n > 4000 ? .3 : 0) : .55 }); }
  return all.sort((x, y) => x.s - y.s + (Math.random() - .5) * .2).slice(0, n).map(x => Math.random() < .5 ? [x.a, x.b] : [x.b, x.a]);
}
function record(c, a, b, ok, ms) { const F = mtcOf(c).facts; const k = factKey(a, b); const f = F[k] ||= { n: 0, k: 0, ms: 0 }; f.n++; f.k += ok ? 1 : 0; f.ms += Math.min(ms, SECS * 1000); c.log.push({ d: Date.now(), topic: 'm-calculation', c: ok ? 1 : 0, s: Math.round(ms / 1000) }); }

/* ---------- pages ---------- */
export function kidTables(root, c, nav, mode = null) {
  if (mode === 'check' || mode === 'train') return run(root, c, nav, mode);
  const M = mtcOf(c); const T = tableStats(c); const last = M.attempts[0]; const best = M.attempts.reduce((m, a) => Math.max(m, a.score), 0);
  const cell = t => { const s = T[t]; const a = s ? s.acc : null; return `<div class="ttcell" style="--a:${a == null ? 0 : a / 100}" title="${t} times table: ${s ? `${s.acc}% correct over ${s.n} questions, ${s.avg}s average` : 'not practised yet'}"><b>×${t}</b><span>${a == null ? '—' : a + '%'}</span></div>`; };
  root.innerHTML = `${nav}<div class="page-h"><p class="eyebrow">Times tables</p><h1>✖️ Times tables check</h1><p class="muted">In June of Year 4, every child in England takes the multiplication tables check: <b>25 questions</b> from the 2 to 12 times tables, with <b>6 seconds</b> for each. Practise it here, exactly like the real thing.</p></div>
    <div class="two"><section class="card"><h3>Practice check</h3><ul class="ticks"><li>3 practice questions first</li><li>25 questions, 6 seconds each, a short pause in between</li><li>Type the answer on the number pad (or your keyboard)</li><li>Your score at the end: out of 25</li></ul>
      <div class="cta"><a class="btn primary" href="#/kid/tables/check">▶ Start the check</a><a class="btn" href="#/kid/tables/train">🎯 Train my weakest tables</a></div></section>
      <section class="card"><h3>My scores</h3>${M.attempts.length ? `<div class="stats"><div><b>${last.score}/25</b><small>Last check</small></div><div><b>${best}/25</b><small>Best</small></div><div><b>${M.attempts.length}</b><small>Checks taken</small></div></div>
        <div class="scrollx"><table class="ptable"><thead><tr><th>Date</th><th class="num">Score</th><th class="num">Average time</th></tr></thead><tbody>${M.attempts.slice(0, 8).map(a => `<tr><td>${date(a.date)}</td><td class="num"><b>${a.score}</b>/25</td><td class="num">${a.avg}s</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No checks yet. Have a go: there\'s no pass mark!</p>'}</section></div>
    <section class="card"><h3>How I'm doing on each table</h3><p class="muted sm">Darker = more of that table correct. Hover for the details.</p><div class="ttgrid">${Array.from({ length: 11 }, (_, i) => cell(i + 2)).join('')}</div></section>`;
}
function run(root, c, nav, mode) {
  const check = mode === 'check'; const fast = /[?&]fast/.test(location.hash); const pause = fast ? 300 : PAUSE * 1000;
  const practice = check ? checkQuestions(3) : []; const qs = check ? checkQuestions() : trainerQuestions(c); const all = [...practice.map(q => ({ q, p: true })), ...qs.map(q => ({ q, p: false }))];
  let i = 0, typed = '', t0 = 0, timer = null, tick = null, done = false; const res = [];
  root.innerHTML = `${nav}<section class="card mtc"><div class="mtc-top"><span data-label></span><span data-count></span><a class="link sm" href="#/kid/tables" data-quit>Stop</a></div>
    <div class="mtc-bar" aria-hidden="true"><i></i></div><div class="mtc-q" aria-live="polite"></div><div class="mtc-ans" aria-label="Your answer"></div>
    <div class="mtc-pad" role="group" aria-label="Number pad">${[7, 8, 9, 4, 5, 6, 1, 2, 3].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="del" aria-label="Delete">⌫</button><button data-k="0">0</button><button data-k="ok" class="ok" aria-label="Enter">Enter</button></div>
    <p class="mtc-fb" aria-live="polite"></p></section>`;
  const bar = $('.mtc-bar i', root), qEl = $('.mtc-q', root), ans = $('.mtc-ans', root), fb = $('.mtc-fb', root);
  const show = () => { ans.textContent = typed || ' '; };
  function ask() {
    if (i >= all.length) return finish(); const { q, p } = all[i]; typed = ''; show(); fb.textContent = '';
    $('[data-label]', root).textContent = p ? 'Practice question' : check ? 'Times tables check' : 'Trainer';
    $('[data-count]', root).textContent = p ? `${i + 1} of 3` : `${i - practice.length + 1} of ${qs.length}`;
    qEl.textContent = `${q[0]} × ${q[1]} =`; t0 = Date.now(); bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth; bar.style.transition = `width ${SECS}s linear`; bar.style.width = '0%';
    clearTimeout(timer); timer = setTimeout(() => submit(true), SECS * 1000);
  }
  function submit(timeout = false) {
    if (done || i >= all.length) return; clearTimeout(timer); const { q, p } = all[i]; const ms = Date.now() - t0; const ok = !timeout && +typed === q[0] * q[1] && typed !== '';
    if (!p) { res.push({ a: q[0], b: q[1], ok, ms, given: typed }); record(c, q[0], q[1], ok, ms); }
    qEl.textContent = ''; ans.textContent = ' '; bar.style.transition = 'none'; bar.style.width = '0%';
    if (!check || p) fb.innerHTML = ok ? '✅ Correct!' : `${timeout ? '⏰ Out of time. ' : ''}${q[0]} × ${q[1]} = <b>${q[0] * q[1]}</b>`;
    else fb.textContent = 'Get ready…';
    i++; timer = setTimeout(ask, check && !p ? pause : (ok ? Math.min(pause, 900) : Math.max(pause, 1500)));
  }
  function key(k) { if (done || !qEl.textContent) return; if (k === 'del') typed = typed.slice(0, -1); else if (k === 'ok') return submit(); else if (typed.length < 3) typed += k; show(); }
  $$('[data-k]', root).forEach(b => b.onclick = () => key(b.dataset.k));
  const onKey = e => { if (!root.isConnected) return document.removeEventListener('keydown', onKey); if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('del'); else if (e.key === 'Enter') { e.preventDefault(); key('ok'); } };
  document.addEventListener('keydown', onKey);
  $('[data-quit]', root).onclick = () => { done = true; clearTimeout(timer); clearInterval(tick); document.removeEventListener('keydown', onKey); };
  function finish() {
    done = true; clearTimeout(timer); document.removeEventListener('keydown', onKey);
    const score = res.filter(r => r.ok).length; const avg = res.length ? Math.round(res.reduce((t, r) => t + r.ms, 0) / res.length / 100) / 10 : 0;
    const slow = res.filter(r => !r.ok || r.ms > 4000); let cert = null;
    if (check) { const M = mtcOf(c); const first25 = score === 25 && !M.attempts.some(a => a.score === 25); M.attempts.unshift({ date: Date.now(), score, total: N, avg }); if (M.attempts.length > 60) M.attempts.pop();
      st.earn(c, Math.min(50, score * 2), 'Times tables check', Math.ceil(score / 5)); if (first25) cert = st.award(c, { type: 'topic', title: 'Times tables check: 25 out of 25', detail: `Every answer right, ${avg}s average per question.`, medal: 'Gold' }); }
    else st.earn(c, Math.min(20, score), 'Times tables training');
    st.persist();
    root.innerHTML = `${nav}<section class="card mtc-res"><div class="medal">${score >= (check ? 23 : 13) ? '🏆' : score >= (check ? 18 : 10) ? '🌟' : '💪'}</div><h2>${check ? `${score} out of 25` : `${score} out of ${res.length} right`}</h2>
      <p class="muted">Average ${avg} seconds per question.${check ? ' The real check has no pass mark: every point shows how fluent your tables are.' : ''}</p>
      ${slow.length ? `<h3>Practise these next</h3><p class="factchips">${slow.map(r => `<span class="${r.ok ? 'slow' : 'miss'}">${r.a} × ${r.b} = ${r.a * r.b}${r.ok ? ' (slow)' : ''}</span>`).join('')}</p>` : '<p class="good">⚡ Every answer right and quick. Amazing!</p>'}
      <div class="cta"><a class="btn primary" href="#/kid/tables/train">🎯 Train my weakest tables</a><a class="btn" href="#/kid/tables/check">Take the check again</a><a class="btn ghost" href="#/kid/tables">Back</a></div></section>`;
    if (cert) setTimeout(() => showCert(cert), 600);
  }
  ask();
}
/** Parent view: last scores and each table's accuracy. */
export function mtcParentHTML(c) {
  const M = mtcOf(c); const T = tableStats(c); if (!M.attempts.length && !Object.keys(M.facts).length) return `<section class="card"><h3>✖️ Times tables check</h3><p class="muted">${esc(c.name)} hasn't tried the times tables check yet. Year 4 children take the real one at school in June: 25 questions, 6 seconds each.</p></section>`;
  const weak = Object.entries(T).filter(([, s]) => s && s.acc < 80).map(([t]) => `×${t}`);
  return `<section class="card"><h3>✖️ Times tables check</h3><div class="stats"><div><b>${M.attempts[0] ? M.attempts[0].score + '/25' : '—'}</b><small>Last check</small></div><div><b>${M.attempts.reduce((m, a) => Math.max(m, a.score), 0)}/25</b><small>Best</small></div><div><b>${M.attempts.length}</b><small>Checks</small></div></div>
    <p>${weak.length ? `Tables to practise: <b>${weak.join(', ')}</b>.` : 'Every practised table is at 80% or more.'}</p><div class="ttgrid">${Array.from({ length: 11 }, (_, i) => { const t = i + 2, s = T[t]; return `<div class="ttcell" style="--a:${s ? s.acc / 100 : 0}" title="${t} times table: ${s ? `${s.acc}% correct, ${s.avg}s average` : 'not practised'}"><b>×${t}</b><span>${s ? s.acc + '%' : '—'}</span></div>`; }).join('')}</div></section>`;
}
void go; void toast;
