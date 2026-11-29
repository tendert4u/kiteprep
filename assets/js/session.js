// Question session runner: practice, homework and timed mock exams.
import { esc, strip } from './util.js';
import { TOPICS, question } from './data/syllabus.js';
import { recordAnswer, persist } from './store.js';
import { fixVideo, playVideo, confetti } from './tutor.js';
import { toast, showCert, ask } from './ui.js';
import { NVR_DEFS } from './gen/nvr.js';

const clean = s => String(s ?? '').toLowerCase().replace(/[£°%,]/g, '').replace(/\b(cm³|cm²|cm|mm|km|kg|g|ml|m|p|pence|minutes|mins|min|degrees|litres|l)\b/g, '').replace(/\s+/g, ' ').trim().replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
export function isCorrect(q, given) {
  if (q.choices) return given === q.answer;
  const g = clean(given); return [q.answer, ...(q.accept || [])].some(a => clean(a) === g);
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LETTERS = 'ABCDE';

/**
 * opts: { child, mode: 'practice'|'homework'|'mock', title, items: [{topic, n}] | sections: [{subject,title,topics,n}], limitSec, onFinish(result), onExit }
 */
export function runSession(root, opts) {
  const { child, mode } = opts; const exam = mode === 'mock';
  const plan = []; (opts.items || []).forEach(it => { for (let i = 0; i < it.n; i++) plan.push({ topic: it.topic, section: it.section }); });
  if (opts.shuffle) plan.sort(() => Math.random() - .5);
  const level = {}; const answers = []; let idx = 0, q = null, qStart = 0, sessStart = Date.now(), tick = null, locked = false, streak = 0;
  const lvl = t => level[t] ?? 2;

  function next() {
    if (idx >= plan.length) return finish();
    const p = plan[idx]; q = question(p.topic, lvl(p.topic)); q.section = p.section; locked = false; qStart = Date.now(); render();
  }
  function header() {
    const limit = opts.limitSec; const el = (Date.now() - sessStart) / 1000;
    return `<div class="sess-top"><button class="btn ghost sm" data-exit>✕ ${exam ? 'Leave exam' : 'Stop'}</button>
      <div class="st-t"><small>${esc(opts.title)}${q.section ? ' · ' + esc(q.section) : ''}</small><b>Question ${idx + 1} of ${plan.length}</b></div>
      <div class="timers">${limit ? `<span class="tbox ${limit - el < 60 ? 'hot' : ''}" data-left>⏳ ${mmss(Math.max(0, limit - el))}</span>` : ''}<span class="tbox" data-qt>⏱ 0:00</span>${!exam ? `<span class="tbox coin">🪙 ${child.coins}</span>` : ''}</div></div>
      <div class="qdots">${plan.map((_, i) => `<i class="${i < idx ? (exam ? 'done' : answers[i]?.correct ? 'ok' : 'no') : i === idx ? 'on' : ''}"></i>`).join('')}</div>`;
  }
  function render() {
    const t = TOPICS[q.topic];
    const choices = q.choices ? `<div class="choices ${q.pics ? 'pics' : ''}">${q.choices.map((c, i) => `<button class="choice" data-i="${i}"><kbd>${LETTERS[i]}</kbd><span>${q.pics ? c : esc(c)}</span></button>`).join('')}</div>`
      : `<form class="inrow" data-form><label class="sr" for="ans">Your answer</label><input id="ans" autocomplete="off" inputmode="${/^[\d./ -]+$/.test(q.answer) ? 'decimal' : 'text'}" placeholder="Type your answer${q.unit === '£' ? ' (£)' : ''}" required><button class="btn primary">Check</button></form>`;
    root.innerHTML = `${NVR_DEFS}<div class="sess s-${t.subject}">${header()}
      <div class="qwrap ${q.passage ? 'has-passage' : ''}">${q.passage ? `<article class="passage"><h3>${esc(q.passage.title)}</h3>${q.passage.text}</article>` : ''}
      <div class="qcard"><div class="q-top"><span class="lvl">${t.title}</span>${!exam ? `<span class="muted sm">Level ${lvl(q.topic)} · target ${q.target}s</span>` : ''}</div>
      <div class="prompt">${q.prompt}</div>${q.visual ? `<div class="visual">${q.visual}</div>` : ''}${choices}<div data-fb></div></div></div></div>`;
    root.querySelector('[data-exit]').onclick = async () => { if (exam && !(await ask('Your answers so far will be marked. Questions you have not reached count as wrong.', { title: 'Leave the exam?', ok: 'Finish now', cancel: 'Keep going' }))) return; exam ? finish() : (stop(), opts.onExit && opts.onExit(answers)); };
    root.querySelectorAll('.choice').forEach(b => b.onclick = () => answer(q.choices[+b.dataset.i], b));
    const f = root.querySelector('[data-form]'); if (f) { f.onsubmit = e => { e.preventDefault(); answer(f.querySelector('input').value.trim()); }; setTimeout(() => f.querySelector('input').focus(), 30); }
    startTick();
  }
  function startTick() {
    clearInterval(tick); tick = setInterval(() => {
      if (!document.body.contains(root.querySelector('[data-qt]'))) return stop();
      const qt = root.querySelector('[data-qt]'); if (qt && !locked) qt.textContent = '⏱ ' + mmss((Date.now() - qStart) / 1000);
      if (opts.limitSec) { const left = opts.limitSec - (Date.now() - sessStart) / 1000; const l = root.querySelector('[data-left]'); if (l) { l.textContent = '⏳ ' + mmss(Math.max(0, left)); l.classList.toggle('hot', left < 60); } if (left <= 0) { toast('⏰ Time is up! Let\'s see how you did.'); finish(); } }
    }, 500);
  }
  function stop() { clearInterval(tick); document.removeEventListener('keydown', keys); }
  function answer(given, btn) {
    if (locked) return; locked = true; const secs = (Date.now() - qStart) / 1000; const ok = isCorrect(q, given);
    answers[idx] = { q, given, correct: ok, secs };
    const lv = lvl(q.topic); level[q.topic] = ok ? (streak >= 1 ? Math.min(3, lv + 1) : lv) : Math.max(1, lv - 1); streak = ok ? streak + 1 : 0;
    let events = [];
    if (!exam) events = recordAnswer(child, q, ok, secs);
    if (exam) { if (btn) btn.classList.add('picked'); idx++; return setTimeout(next, 180); }
    root.querySelectorAll('.choice').forEach(b => { b.disabled = true; const c = q.choices[+b.dataset.i]; if (c === q.answer) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); else b.classList.add('dim'); });
    const inp = root.querySelector('[data-form] input'); if (inp) { inp.disabled = true; inp.classList.add(ok ? 'right' : 'wrong'); root.querySelector('[data-form] button').disabled = true; }
    const coins = events.find(e => e.coins);
    const fb = root.querySelector('[data-fb]');
    fb.innerHTML = ok ? `<div class="feedback ok"><div class="fb-h"><span class="fb-ico">✓</span><div><b>${pickPraise()}</b>${coins ? ` <span class="coinpop">+${coins.coins} 🪙${coins.speedBonus ? ' ⚡ speed bonus!' : ''}</span>` : ''}<details><summary>See the method</summary><ol class="steps">${q.explain.map(s => `<li>${s}</li>`).join('')}</ol></details></div></div><div class="cta"><button class="btn primary" data-next>${idx + 1 < plan.length ? 'Next question →' : 'See results'}</button></div></div>`
      : `<div class="feedback no"><div class="fb-h"><span class="fb-ico">!</span><div><b>Not quite — let's learn from it.</b><p>The correct answer is <b>${q.pics ? '' : esc(strip(q.answer))}</b>${q.pics ? `<span class="inline-fig">${q.answer}</span>` : ''}.</p></div></div>
        <p class="eyebrow">Written explanation</p><ol class="steps">${q.explain.map(s => `<li>${s}</li>`).join('')}</ol>
        <div class="cta"><button class="btn video" data-video>▶ Watch Pip explain it (animated)</button><button class="btn primary" data-next>${idx + 1 < plan.length ? 'Next question →' : 'See results'}</button></div></div>`;
    if (ok) confetti(fb, 18);
    events.forEach(e => { if (e.badge) toast(`${e.badge.icon} New badge: <b>${e.badge.name}</b>!`, 'gold'); if (e.topicComplete) toast(`🎯 Topic complete! +100 coins`, 'gold'); if (e.cert) setTimeout(() => showCert(e.cert), 400); });
    fb.querySelector('[data-next]').onclick = () => { idx++; next(); }; fb.querySelector('[data-next]').focus();
    const v = fb.querySelector('[data-video]'); if (v) v.onclick = () => playVideo(fixVideo(TOPICS[q.topic], q, given), { title: `Pip explains: ${TOPICS[q.topic].title}` });
    const coinEl = root.querySelector('.tbox.coin'); if (coinEl) coinEl.textContent = '🪙 ' + child.coins;
  }
  function finish() {
    stop(); const total = plan.length; const done = answers.filter(Boolean);
    if (exam) { done.forEach(a => recordAnswer(child, a.q, a.correct, a.secs)); }
    const res = { mode, answers: done, total, correct: done.filter(a => a.correct).length, seconds: (Date.now() - sessStart) / 1000, title: opts.title };
    persist(); opts.onFinish && opts.onFinish(res);
  }
  const keys = e => {
    if (!q || e.target.tagName === 'INPUT') return; const k = e.key.toUpperCase(); const i = LETTERS.indexOf(k) > -1 ? LETTERS.indexOf(k) : '12345'.indexOf(e.key);
    if (!locked && q.choices && i > -1 && i < q.choices.length) { const b = root.querySelectorAll('.choice')[i]; b && b.click(); }
    else if (locked && e.key === 'Enter') { const n = root.querySelector('[data-next]'); n && (e.preventDefault(), n.click()); }
  };
  document.addEventListener('keydown', keys);
  next();
  return { stop };
}
const PRAISE = ['Brilliant!', 'Spot on!', 'Superstar!', 'Nailed it!', 'Fantastic!', 'Great thinking!', 'You\'re on fire!', 'Correct!'];
const pickPraise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

/** Results + review screen */
export function renderResults(root, res, { child, onBack, extra = '' }) {
  const pct = res.total ? Math.round(res.correct / res.total * 100) : 0; const avg = res.answers.length ? Math.round(res.answers.reduce((a, x) => a + x.secs, 0) / res.answers.length) : 0;
  const wrong = res.answers.filter(a => !a.correct);
  root.innerHTML = `${NVR_DEFS}<div class="sess"><div class="panel results"><div class="medal">${pct >= 90 ? '🏆' : pct >= 70 ? '🌟' : '💪'}</div>
    <h2>${pct >= 90 ? 'Outstanding work!' : pct >= 70 ? 'Great effort!' : 'Good practice — keep going!'}</h2><div class="score">${res.correct}<small>/${res.total}</small></div>
    <div class="stats"><div><b>${pct}%</b><small>Accuracy</small></div><div><b>${avg}s</b><small>Avg per question</small></div><div><b>${Math.floor(res.seconds / 60)}m ${Math.round(res.seconds % 60)}s</b><small>Time taken</small></div><div><b>🪙 ${child.coins}</b><small>Your coins</small></div></div>${extra}
    <div class="cta center"><button class="btn primary" data-back>Back to my school day</button></div></div>
    ${wrong.length ? `<div class="card"><h3>Let's review ${wrong.length} question${wrong.length > 1 ? 's' : ''}</h3><p class="muted">Read the written explanation, or watch Pip's animated walkthrough for each one.</p>
      <div class="review">${wrong.map((a, i) => `<details class="rv s-${TOPICS[a.q.topic].subject}"><summary><span class="stag s-${TOPICS[a.q.topic].subject}">${TOPICS[a.q.topic].title}</span> ${esc(strip(a.q.prompt).slice(0, 90))}${strip(a.q.prompt).length > 90 ? '…' : ''}</summary>
        <div class="rv-b"><div class="prompt sm-prompt">${a.q.prompt}</div>${a.q.visual || ''}<p>Your answer: ${a.q.pics ? (a.given ? `<span class="inline-fig">${a.given}</span>` : '—') : `<s>${esc(strip(a.given || '—'))}</s>`} · Correct: ${a.q.pics ? `<span class="inline-fig">${a.q.answer}</span>` : `<b>${esc(strip(a.q.answer))}</b>`}</p>
        <ol class="steps">${a.q.explain.map(s => `<li>${s}</li>`).join('')}</ol><button class="btn video sm" data-vid="${i}">▶ Watch Pip explain</button></div></details>`).join('')}</div></div>` : ''}</div>`;
  if (pct >= 70) confetti(root.querySelector('.panel'), 70);
  root.querySelector('[data-back]').onclick = onBack;
  root.querySelectorAll('[data-vid]').forEach(b => b.onclick = () => { const a = wrong[+b.dataset.vid]; playVideo(fixVideo(TOPICS[a.q.topic], a.q, a.given), { title: `Pip explains: ${TOPICS[a.q.topic].title}` }); });
}
