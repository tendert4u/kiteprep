// Mock exams as test papers (Kite Club members' area). Each section is one page with every question on it, like a
// real exam paper: children work straight down, skip and come back, and can go back over any section (tabs, or
// Previous / Next section) until the time is up. There is no "Next" between questions and no marking until the end.
// One clock runs for the whole mock (the exam format's minutes added up); each section shows its suggested time.
// Spoken cues: "Ready? Start now!", "One minute left." and "Time's up! Pencils down."
// A grown-up can pause (the clock stops and the questions are hidden), resume, or end the mock early.
import { esc, strip } from './util.js';
import { TOPICS, question } from './data/syllabus.js';
import { recordAnswer, persist } from './store.js';
import { minLevel } from './learner.js';
import { ask, toast } from './ui.js';
import { NVR_DEFS } from './gen/nvr.js';
import { renderDiagram } from './diagrams.js';
import { timerCues, soundOn, setSound, canSpeak } from './cues.js';
import { isCorrect, Q_PICTURE } from './session.js';
import { saveResume, takeResume, clearResume } from './resume.js';

const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
const LETTERS = 'ABCDE';

/**
 * opts: { child, title, sections: [{ title, seconds, items: [{ topic, n, sub? }] }], onFinish(result), onExit }
 * result matches runSession's: { mode: 'mock', answers: [{ q, given, correct, secs }], total, correct, seconds, title, hints }
 */
export function runPaper(root, opts) {
  const { child } = opts;
  // A paper left part-way (window closed, reload) comes back with the same questions, answers and time left; the clock
  // stops while the window is closed, and the paper reopens paused so the child is ready before it runs again.
  const sig = `mock|${opts.title}`; const saved = opts.resume ? takeResume(child, sig) : null;
  if (saved) opts = { ...opts, sections: saved.secs.map(x => ({ ...x, items: [] })) };
  // Questions are set up front at the child's level (their year standard, or catch-up level), as in a printed paper.
  const secs = opts.sections.map(sec => {
    const qs = sec.items.flatMap(it => Array.from({ length: it.n }, () => { const L = it.level || minLevel(child, it.topic); const q = question(it.topic, L, it.sub); q.level = L; q.section = sec.title; return q; }));
    // Questions on the same reading text sit together, next to it.
    const order = []; qs.forEach(q => { const k = q.passage?.title; if (!k) order.push([q]); else { const g = order.find(x => x[0].passage?.title === k); g ? g.push(q) : order.push([q]); } });
    return { ...sec, questions: order.flat() };
  });
  if (saved) saved.secs.forEach((x, i) => { secs[i].questions = x.pids.map(pid => saved.all.find(q => q.pid === pid)); });
  const all = secs.flatMap(s => s.questions); if (!saved) all.forEach((q, i) => { q.pid = `p${i}`; });
  const given = { ...(saved?.given || {}) }, spent = { ...(saved?.spent || {}) }; // answers by question id; seconds spent on each question (while its card has focus)
  let s = -1, endAt = 0, paused = null, tick = null, cues = null, live = false, ended = false, focusQ = null, focusAt = 0;
  const started = Date.now() - (saved?.elapsed || 0) * 1000;
  const snapshot = () => { if (!opts.resume || !live || ended) return; const left = paused ?? Math.max(1, (endAt - Date.now()) / 1000);
    saveResume(child, { sig, kind: 'paper', go: opts.resume, title: opts.title, all, secs: secs.map(x => ({ title: x.title, seconds: x.seconds, pids: x.questions.map(q => q.pid) })), given, spent, s, left, elapsed: (Date.now() - started) / 1000 }); };
  const onHide = () => { credit(); snapshot(); };
  const credit = () => { if (focusQ && !paused) spent[focusQ] = (spent[focusQ] || 0) + (Date.now() - focusAt) / 1000; focusAt = Date.now(); };
  const showCue = t => { const c = root.querySelector('[data-cue]'); if (c) { c.textContent = t; c.hidden = false; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } };
  const sndBtn = () => canSpeak() ? `<button type="button" class="btn ghost" data-cuesnd aria-pressed="${soundOn()}" title="Spoken timer cues">${soundOn() ? '🔊' : '🔇'}<span class="sr">Spoken timer cues ${soundOn() ? 'on' : 'off'}</span></button>` : '';
  const wireSnd = () => { const b = root.querySelector('[data-cuesnd]'); if (b) b.onclick = () => { setSound(!soundOn()); b.setAttribute('aria-pressed', soundOn()); b.firstChild.textContent = soundOn() ? '🔊' : '🔇'; b.querySelector('.sr').textContent = `Spoken timer cues ${soundOn() ? 'on' : 'off'}`; }; };

  const total = secs.reduce((n, x) => n + x.seconds, 0);
  const mins = sec => `${Math.round(sec / 60)} minute${Math.round(sec / 60) === 1 ? '' : 's'}`;
  /* ---------- before the paper: what's in it, then the child starts the clock ---------- */
  function intro() {
    root.innerHTML = `<div class="paper"><div class="pp-intro card"><p class="eyebrow">${esc(opts.title)}</p><h1>Ready for your mock?</h1>
      <p class="lede">${all.length} questions in ${mins(total)}, in ${secs.length} section${secs.length > 1 ? 's' : ''}:</p>
      <ol class="pp-plan">${secs.map(x => `<li><b>${esc(x.title)}</b> · ${x.questions.length} questions · about ${mins(x.seconds)}</li>`).join('')}</ol>
      <p class="muted">All the questions in a section are on one page. Work straight down, skip any you’re stuck on, and go back over any section before the time runs out, just like a real exam. Have some paper ready for working out.</p>
      <div class="pp-go"><button class="btn primary big-btn" data-go>Start the mock</button>${sndBtn()}<button type="button" class="btn ghost" data-leave>Not now</button></div></div></div>`;
    root.querySelector('[data-go]').onclick = begin; root.querySelector('[data-leave]').onclick = () => { stop(); opts.onExit?.(); }; wireSnd();
    root.querySelector('[data-go]').focus();
  }
  function begin() {
    live = true; s = 0; endAt = Date.now() + total * 1000; cues = timerCues(total, showCue);
    draw(); cues.start(); clearInterval(tick); tick = setInterval(step, 250); addEventListener('pagehide', onHide); snapshot(); step();
  }
  /** Back after the window closed: the same section, answers and time left, paused until the child is ready. */
  function reopen() {
    live = true; s = Math.min(saved.s || 0, secs.length - 1); endAt = Date.now() + saved.left * 1000; cues = timerCues(total, showCue);
    draw(); clearInterval(tick); tick = setInterval(step, 250); addEventListener('pagehide', onHide); pause(true);
  }
  function goTo(i) { if (!live || paused != null || i < 0 || i >= secs.length) return; credit(); focusQ = null; s = i; draw(); snapshot(); window.scrollTo?.({ top: 0 }); }

  /* ---------- a section: every question on one page ---------- */
  function card(q, n) {
    const t = TOPICS[q.topic], num = `<span class="pp-num">${String(n).padStart(2, '0')}</span>`, g = given[q.pid] ?? '';
    const pic = q.visual ? `<div class="visual">${q.visual}</div>` : q.diagram && Q_PICTURE.has(q.diagram.type) ? `<div class="visual qdgm">${renderDiagram(q.diagram, 0)}</div>` : '';
    const short = !q.choices && !pic && strip(q.prompt).length <= 48;
    if (q.choices) return `<fieldset class="pp-q wide s-${t.subject}" data-card data-q="${q.pid}"><legend class="pp-legend">${num}<div class="pp-p prompt">${q.prompt}</div></legend>${pic}
      <div class="pp-opts${q.pics ? ' pics' : ''}">${q.choices.map((c, k) => `<label class="pp-opt"><input type="radio" name="${q.pid}" value="${k}"${g === c ? ' checked' : ''}><b>${LETTERS[k]}</b><span>${q.pics ? c : esc(c)}</span></label>`).join('')}</div></fieldset>`;
    return `<div class="pp-q${short ? '' : ' wide'} s-${t.subject}" data-card data-q="${q.pid}">${num}<div class="pp-body"><div class="pp-p prompt">${q.prompt}</div>${pic}</div>
      <label class="pp-in"><span class="sr">Answer to question ${n}</span>${q.unit === '£' ? '<span class="pp-unit">£</span>' : ''}<input data-a="${q.pid}" value="${esc(g)}" autocomplete="off" inputmode="${/^[\d./ -]+$/.test(q.answer) ? 'decimal' : 'text'}"></label></div>`;
  }
  function draw() {
    const sec = secs[s]; const first = secs.slice(0, s).reduce((t, x) => t + x.questions.length, 0);
    const done = x => x.questions.filter(q => given[q.pid]).length;
    const kind = sec.questions.every(q => q.choices) ? 'Choose the best answer for each question. You can change an answer at any time.' : sec.questions.some(q => q.choices) ? 'Type or choose each answer. Press Enter to move down, or tap any question. Skip one if you need to and come back.' : 'Type each answer. Press Enter to move down, or tap any box. Skip one if you need to and come back to it.';
    // Blocks: a reading text with its questions beside it, or a run of questions in the grid.
    const blocks = []; sec.questions.forEach((q, i) => { const k = q.passage?.title; const last = blocks[blocks.length - 1]; if (k && last?.passage?.title === k) last.qs.push([q, i]); else if (!k && last && !last.passage) last.qs.push([q, i]); else blocks.push({ passage: q.passage, qs: [[q, i]] }); });
    const html = blocks.map(b => { const cards = `<div class="pp-sheet">${b.qs.map(([q, i]) => card(q, first + i + 1)).join('')}</div>`;
      return b.passage ? `<div class="pp-read"><article class="passage pp-passage"><h3>📖 ${esc(b.passage.title)}</h3>${b.passage.text}</article>${cards}</div>` : cards; }).join('');
    const subj = TOPICS[sec.questions[0].topic].subject;
    root.innerHTML = `${NVR_DEFS}<div class="paper s-${subj}">
      <header class="pp-head"><div><p class="eyebrow">${esc(opts.title)}</p><h2>Section ${s + 1} of ${secs.length}</h2></div>
        <div class="pp-ctrl">${sndBtn()}<button type="button" class="btn ghost" data-pause>⏸ Pause</button><button type="button" class="btn ghost" data-end>End</button></div>
        <div class="pp-clock" role="timer" aria-label="Time left for the whole mock"><b data-left>${mmss(Math.max(0, (endAt - Date.now()) / 1000))}</b></div></header>
      <nav class="pp-tabs" aria-label="Sections">${secs.map((x, i) => `<button type="button" class="pp-tab${i === s ? ' on' : ''}" data-tab="${i}"${i === s ? ' aria-current="step"' : ''}><b>${i + 1}</b><span>${esc(x.title)}</span><small data-tabn="${i}">${done(x)}/${x.questions.length}</small></button>`).join('')}</nav>
      <p class="sess-cue" data-cue aria-live="assertive" hidden></p>
      <p class="eyebrow">Your turn</p><h1 class="pp-title">${esc(sec.title)}</h1><p class="pp-tip">${kind} Suggested time: about ${mins(sec.seconds)}. You can come back to this section at any time.</p>
      <div class="pp-paper" data-paper>${html}</div>
      <footer class="pp-foot"><span data-count aria-live="polite"></span>
        <div class="pp-nav">${s ? `<button type="button" class="btn ghost" data-prev>← ${esc(secs[s - 1].title)}</button>` : ''}${s < secs.length - 1 ? `<button type="button" class="btn primary" data-next>Next: ${esc(secs[s + 1].title)} →</button>` : ''}<button type="button" class="btn ${s === secs.length - 1 ? 'primary' : 'ghost'}" data-finish>Finish the mock</button></div></footer></div>`;
    const cards = [...root.querySelectorAll('[data-card]')];
    const count = () => { const k = done(sec); root.querySelector('[data-count]').textContent = `${k} of ${sec.questions.length} answered in this section`; const tn = root.querySelector(`[data-tabn="${s}"]`); if (tn) tn.textContent = `${k}/${sec.questions.length}`; };
    root.querySelectorAll('[data-a]').forEach(inp => {
      inp.oninput = () => { const v = inp.value.trim(); if (v) given[inp.dataset.a] = v; else delete given[inp.dataset.a]; count(); snapshot(); };
      inp.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const c = cards[cards.indexOf(inp.closest('[data-card]')) + 1]; c ? c.querySelector('input:checked, [data-a], input')?.focus() : (root.querySelector('[data-next]') || root.querySelector('[data-finish]')).focus(); };
    });
    root.querySelectorAll('.pp-opt input').forEach(r => r.onchange = () => { const q = all.find(x => x.pid === r.name); given[q.pid] = q.choices[+r.value]; count(); snapshot(); });
    root.querySelector('[data-paper]').addEventListener('focusin', e => { const c = e.target.closest('[data-card]'); if (c && c.dataset.q !== focusQ) { credit(); focusQ = c.dataset.q; } });
    root.querySelector('[data-finish]').onclick = finishMock; root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => goTo(+b.dataset.tab)); root.querySelector('[data-prev]')?.addEventListener('click', () => goTo(s - 1)); root.querySelector('[data-next]')?.addEventListener('click', () => goTo(s + 1)); root.querySelector('[data-pause]').onclick = pause; root.querySelector('[data-end]').onclick = end; wireSnd();
    count(); cards[0]?.querySelector('[data-a], input')?.focus();
  }
  function step() {
    const el = root.querySelector('[data-left]'); if (!el) return stop(); // the child left the page
    if (paused != null) return;
    if (++ticks % 20 === 0) snapshot();
    const left = (endAt - Date.now()) / 1000; el.textContent = mmss(Math.ceil(Math.max(0, left)));
    el.parentElement.classList.toggle('low', left <= 60); el.parentElement.classList.toggle('vlow', left <= 15);
    cues?.tick(left); if (left <= 0) { cues?.end(); timeUp(); }
  }
  let ticks = 0;
  function stop() { clearInterval(tick); removeEventListener('pagehide', onHide); }
  async function finishMock() {
    const blank = all.filter(q => !given[q.pid]).length, left = Math.ceil((endAt - Date.now()) / 1000);
    const where = secs.filter(x => x.questions.some(q => !given[q.pid])).map(x => x.title);
    if (blank && left > 5 && !(await ask(`${blank} question${blank > 1 ? 's are' : ' is'} still empty (${where.join(', ')}) and there ${left > 60 ? `are ${Math.floor(left / 60)} min ${left % 60} sec` : `are ${left} seconds`} left. You can still go back over any section.`, { title: 'Finish the mock?', ok: 'Finish and mark it', cancel: 'Keep going' }))) return;
    if (paused == null && live) close(false);
  }
  function timeUp() { close(true); }
  function close(timedOut) {
    if (!live) return; live = false; credit(); focusQ = null; stop();
    root.querySelectorAll('.paper input, .paper button').forEach(b => b.disabled = true); root.querySelector('[data-paper]')?.classList.add('closing');
    if (timedOut) toast('⏰ Time’s up! Pencils down. Let’s see how you did.');
    setTimeout(finish, timedOut ? 1400 : 300);
  }

  /* ---------- pause, resume, end ---------- */
  function pause(back = false) {
    if (!live || paused != null) return; credit(); paused = Math.max(1, (endAt - Date.now()) / 1000); if (canSpeak()) speechSynthesis.cancel(); snapshot();
    root.querySelector('[data-paper]').classList.add('paused'); root.querySelectorAll('.paper input, .paper button').forEach(b => b.disabled = true);
    const ov = document.createElement('div'); ov.className = 'pp-pause'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'pp-pause-h');
    ov.innerHTML = `<div class="card"><p class="pp-pause-i" aria-hidden="true">⏸</p><h2 id="pp-pause-h">${back === true ? 'Welcome back!' : 'Paused'}</h2><p class="muted">${back === true ? 'Your mock was saved where you left it. ' : ''}The clock has stopped with <b>${mmss(Math.ceil(paused))}</b> left for the mock. The questions are hidden until you carry on.</p>
      <div class="pp-pause-a"><button class="btn primary big-btn" data-resume>▶ Resume</button><button class="btn ghost" data-endp>End the mock</button></div></div>`;
    root.querySelector('.paper').append(ov); ov.querySelector('[data-resume]').onclick = resume; ov.querySelector('[data-endp]').onclick = end; ov.querySelector('[data-resume]').focus();
  }
  function resume() {
    if (paused == null) return; endAt = Date.now() + paused * 1000; paused = null; focusAt = Date.now();
    root.querySelector('.pp-pause')?.remove(); root.querySelector('[data-paper]').classList.remove('paused'); root.querySelectorAll('.paper input, .paper button').forEach(b => b.disabled = false);
    showCue('Off you go again!'); step();
  }
  async function end() {
    if (ended) return;
    if (!(await ask('Your answers so far will be marked. Questions you haven’t answered count as not answered, so your score will be lower than for a full mock.', { title: 'End the mock now?', ok: 'End the mock', cancel: 'Keep going' }))) return;
    credit(); stop(); finish();
  }

  /* ---------- marking: only at the end, like a real exam ---------- */
  function finish() {
    if (ended) return; ended = true; stop(); clearResume(child, sig); if (canSpeak()) speechSynthesis.cancel();
    const answers = all.map(q => { const g = given[q.pid] ?? ''; return { q, given: g, correct: !!g && isCorrect(q, g), secs: Math.max(1, Math.round(spent[q.pid] || 0)), hints: 0, conf: null }; });
    // Only questions the child actually answered teach the learner model anything; skipped ones still appear in the review.
    answers.filter(a => a.given).forEach(a => recordAnswer(child, a.q, a.correct, a.secs, { level: a.q.level, mode: 'mock', given: a.given }));
    persist();
    opts.onFinish?.({ mode: 'mock', answers, total: all.length, correct: answers.filter(a => a.correct).length, seconds: (Date.now() - started) / 1000, title: opts.title, hints: 0 });
  }

  saved ? reopen() : intro();
  return { stop };
}
