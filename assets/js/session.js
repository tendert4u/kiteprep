// Question session runner for every learning mode.
//   diagnostic – check-up: no marking shown, adaptive second question per topic, confidence rating
//   guided     – easier questions, hints open, worked method shown after every answer (learning a new/gap topic)
//   practice   – adaptive difficulty, hints on request (auto-offered when a question looks hard)
//   fix        – guided practice aimed at one subtopic / misconception
//   check      – mastery check: 5 questions, no hints, no marking until the end
//   review     – spaced review of a mastered topic
//   homework   – practice with a deadline and time limit · mock – timed exam, marked at the end
import { esc, strip, shuffle } from './util.js';
import { TOPICS, question } from './data/syllabus.js';
import { recordAnswer, persist, aiHint, serverMode, serverInfo } from './store.js';
import { stage, expectedLevel, minLevel, LEVELS } from './learner.js';
import { fixVideo, playVideo, confetti, tutorName } from './tutor.js';
import { toast, showCert, ask, tip } from './ui.js';
import { sessionStat } from './explain.js';
import { NVR_DEFS } from './gen/nvr.js';
import { renderDiagram } from './diagrams.js';
import { timerCues, soundOn, setSound, canSpeak } from './cues.js';
import { saveResume, takeResume, clearResume } from './resume.js';

// Shape questions get their picture up front (stage 0 shows only what the question gives you).
export const Q_PICTURE = new Set(['rect', 'tri-area', 'cuboid', 'lshape', 'line-angles', 'iso', 'polygon']);
/** Written method: the full diagram beside the numbered steps. */
export const methodHTML = q => `<div class="method${q.diagram ? ' has-dgm' : ''}">${q.diagram ? `<div class="m-dgm">${renderDiagram(q.diagram, 99)}</div>` : ''}<ol class="steps">${q.explain.map(s => `<li>${s}</li>`).join('')}</ol></div>`;

const clean = s => String(s ?? '').toLowerCase().replace(/[£°%,]/g, '').replace(/\b(cm³|cm²|cm|mm|km|kg|g|ml|m|p|pence|minutes|mins|min|degrees|litres|l)\b/g, '').replace(/\s+/g, ' ').trim().replace(/^0+(?=\d)/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
export function isCorrect(q, given) {
  if (q.choices) return given === q.answer;
  const g = clean(given); return [q.answer, ...(q.accept || [])].some(a => clean(a) === g);
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const LETTERS = 'ABCDE';
const MODES = {
  diagnostic: { marking: false, hints: false, conf: true, adapt: 'diag', coins: false },
  guided: { marking: true, hints: 'open', conf: false, adapt: 'gentle', startLevel: 1 },
  fix: { marking: true, hints: 'open', conf: false, adapt: 'gentle', startLevel: 1 },
  practice: { marking: true, hints: 'offer', conf: false, adapt: 'full' },
  homework: { marking: true, hints: 'offer', conf: false, adapt: 'full' },
  review: { marking: true, hints: 'offer', conf: false, adapt: 'full' },
  check: { marking: false, hints: false, conf: true, adapt: 'none', startLevel: 2 },
  mock: { marking: false, hints: false, conf: false, adapt: 'none', exam: true },
  trialtest: { marking: false, hints: false, conf: true, adapt: 'none', exam: true, recordAs: 'trialtest' },
  weeklytest: { marking: false, hints: false, conf: true, adapt: 'none', exam: true, recordAs: 'weeklytest' }
};

/** Progressive hints that never give the answer away. */
function revealsAnswer(text, q) {
  if (q.pics) return false; const t = strip(text).toLowerCase(); const a = strip(q.answer).toLowerCase().trim(); if (!a) return false;
  if (/^[\d.,/£% -]+$/.test(a)) { const core = a.replace(/[£%\s]/g, ''); return new RegExp(`(^|[^\\d.])${core.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}([^\\d]|$)`).test(t.replace(/,/g, '')); }
  return t.includes(a);
}
export function hintsFor(q) {
  const t = TOPICS[q.topic]; const out = []; const safe = h => h && !revealsAnswer(h, q) && !out.includes(h);
  const steps = q.explain.slice(0, -1);
  if (safe(steps[0])) out.push(steps[0]); else out.push(t.lesson.tip);
  if (safe(steps[1])) out.push(steps[1]); else { const idea = t.lesson.ideas.find(i => safe(i)); if (idea) out.push(idea); }
  if (q.choices && q.choices.length > 3) out.push('__eliminate__');
  else if (safe(steps[2])) out.push(steps[2]);
  return out.slice(0, 3);
}

/**
 * opts: { child, mode, title, items: [{topic, n, level?, sub?, section?}], limitSec, shuffle, onFinish(result), onExit }
 */
export function runSession(root, opts) {
  const { child, mode } = opts; const M = MODES[mode] || MODES.practice; const exam = !!M.exam;
  const plan = []; (opts.items || []).forEach(it => { for (let i = 0; i < it.n; i++) plan.push({ topic: it.topic, section: it.section, level: it.level, sub: it.sub }); });
  if (opts.shuffle) plan.sort(() => Math.random() - .5);
  const level = {}; const answers = []; let idx = 0, q = null, qStart = 0, sessStart = Date.now(), tick = null, locked = false, streak = 0, hintsShown = 0, hintList = [], conf = null, aiUsed = false, offered = false;
  // Keep the pupil's place (opts.resume says how to reopen this work): a closed window or reload comes back to the same question.
  const sig = `${mode}|${opts.title}`; const saved = opts.resume ? takeResume(child, sig) : null; let restoreQ = null;
  if (saved && saved.plan?.length) {
    plan.splice(0, plan.length, ...saved.plan); (saved.answers || []).forEach((a, i) => { if (a) answers[i] = a; }); Object.assign(level, saved.level || {});
    streak = saved.streak || 0; sessStart = Date.now() - (saved.elapsed || 0) * 1000;
    if (answers[saved.idx]) idx = saved.idx + 1; else { idx = saved.idx; restoreQ = saved.q; }
    setTimeout(() => toast(`👋 Welcome back! Carrying on from question ${Math.min(idx + 1, plan.length)} of ${plan.length}.`), 300);
  }
  const snapshot = () => { if (opts.resume && q && idx < plan.length) saveResume(child, { sig, kind: 'session', go: opts.resume, title: opts.title, plan, answers, idx, q, level, streak, elapsed: (Date.now() - sessStart) / 1000 }); };
  const onHide = () => snapshot();
  const E = expectedLevel(child); const floor = t => minLevel(child, t);
  // Timed work (mocks, timed homework): the clock says when to start, when one minute is left and when time is up.
  let cueText = '', cueAt = 0;
  const showCue = t => { cueText = t; cueAt = Date.now(); const c = root.querySelector('[data-cue]'); if (c) { c.textContent = t; c.hidden = false; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } };
  const cues = opts.limitSec ? timerCues(opts.limitSec, showCue) : null;
  // Start at the child's year standard (or their catch-up level); guided learning starts there too, with hints open.
  const lvl = t => level[t] ?? floor(t);

  function next() {
    if (idx >= plan.length) return finish();
    const p = plan[idx]; let L = p.level === 'adapt' ? (answers[idx - 1]?.q.topic === p.topic ? (answers[idx - 1].correct ? Math.min(3, E + 1) : Math.max(1, E - 1)) : E) : (p.level || lvl(p.topic));
    if (mode === 'check') L = idx % 2 ? Math.min(3, E + 1) : E; // mastery is checked at the year standard and above
    if (restoreQ) { q = restoreQ; restoreQ = null; L = q.level; } else { q = question(p.topic, L, p.sub); q.section = p.section; q.level = L; } locked = false; qStart = Date.now(); hintsShown = 0; hintList = M.hints ? hintsFor(q) : []; conf = null; aiUsed = false; offered = false;
    snapshot(); render(); if (M.hints === 'open') showHint();
  }
  function header() {
    const limit = opts.limitSec; const el = (Date.now() - sessStart) / 1000;
    return `<div class="sess-top"><button class="btn ghost sm" data-exit>✕ ${exam ? 'Leave exam' : 'Stop'}</button>
      <div class="st-t"><small>${esc(opts.title)}${q.section ? ' · ' + esc(q.section) : ''}</small><b>Question ${idx + 1} of ${plan.length}</b></div>
      <div class="timers">${limit ? `<span class="tbox ${limit - el < 60 ? 'hot' : ''}" data-left>⏳ ${mmss(Math.max(0, limit - el))}</span>${canSpeak() ? `<button class="tbox cue-snd" data-cuesnd aria-pressed="${soundOn()}" title="Spoken timer cues">${soundOn() ? '🔊' : '🔇'}<span class="sr">Spoken timer cues ${soundOn() ? 'on' : 'off'}</span></button>` : ''}` : ''}<span class="tbox" data-qt>⏱ 0:00</span>${M.coins !== false && !exam ? `<span class="tbox coin">🪙 ${child.coins}</span>` : ''}</div></div>
      ${limit ? `<p class="sess-cue" data-cue aria-live="assertive"${cueText && Date.now() - cueAt < 5000 ? '' : ' hidden'}>${esc(cueText)}</p>` : ''}
      <div class="qdots">${plan.map((_, i) => `<i class="${i < idx ? (M.marking ? (answers[i]?.correct ? 'ok' : 'no') : 'done') : i === idx ? 'on' : ''}"></i>`).join('')}</div>`;
  }
  function render() {
    const t = TOPICS[q.topic];
    const choices = q.choices ? `<div class="choices ${q.pics ? 'pics' : ''}">${q.choices.map((c, i) => `<button class="choice" data-i="${i}"><kbd>${LETTERS[i]}</kbd><span>${q.pics ? c : esc(c)}</span></button>`).join('')}</div>`
      : `<form class="inrow" data-form><label class="sr" for="ans">Your answer</label><input id="ans" autocomplete="off" inputmode="${/^[\d./ -]+$/.test(q.answer) ? 'decimal' : 'text'}" placeholder="Type your answer${q.unit === '£' ? ' (£)' : ''}" required><button class="btn primary">${M.marking ? 'Check' : 'Next'}</button></form>`;
    const modeTag = { guided: '🧭 Guided practice', fix: '🔧 Fixing a mix-up', check: '🏅 Mastery check: no hints', diagnostic: '🧭 Check-up', review: '🔁 Review' }[mode];
    root.innerHTML = `${NVR_DEFS}<div class="sess s-${t.subject}">${header()}
      <div class="qwrap ${q.passage ? 'has-passage' : ''}">${q.passage ? `<article class="passage"><h3>${esc(q.passage.title)}</h3>${q.passage.text}</article>` : ''}
      <div class="qcard"><div class="q-top"><span class="lvl">${t.title}</span>${modeTag ? `<span class="chip c-prog">${modeTag}</span>` : ''}${!exam && mode !== 'diagnostic' ? `<span class="muted sm" data-tip="${esc(`<b>${LEVELS[q.level].name}</b><br>Questions start at your year's standard (${LEVELS[E].short}) and get harder when you answer well. Target time: ${q.target} seconds, about the pace needed in the exam.`)}" tabindex="0">${LEVELS[q.level].short} level · target ${q.target}s</span>` : ''}</div>
      <div class="prompt">${q.prompt}</div>${q.visual ? `<div class="visual">${q.visual}</div>` : q.diagram && Q_PICTURE.has(q.diagram.type) ? `<div class="visual qdgm">${renderDiagram(q.diagram, 0)}</div>` : ''}
      ${M.conf ? `<div class="confrow" role="group" aria-label="How sure are you?"><span>How sure are you?</span>${[['unsure', '😟', 'Not sure'], ['ok', '🙂', 'Fairly sure'], ['sure', '😎', 'Very sure']].map(([k, e, l]) => `<button class="confb" data-conf="${k}" aria-pressed="false" title="${l}">${e}<small>${l}</small></button>`).join('')}</div>` : ''}
      ${choices}
      ${M.hints ? `<div class="hintbar"><button class="btn sm hintbtn" data-hint>💡 Hint <span data-hc>(${hintList.length} available)</span></button>${serverMode() && serverInfo()?.ai ? '<button class="btn sm ghost" data-ai hidden>🤖 Ask Pip a question</button>' : ''}<div class="hints" data-hints aria-live="polite"></div></div>` : ''}
      <div data-fb></div></div></div></div>`;
    root.querySelector('[data-exit]').onclick = async () => { if ((exam || mode === 'check' || mode === 'diagnostic') && !(await ask(exam ? 'Your answers so far will be marked. Questions you have not reached count as wrong.' : 'Your answers so far are saved. You can start again later.', { title: exam ? 'Leave the exam?' : 'Stop now?', ok: exam ? 'Finish now' : 'Stop', cancel: 'Keep going' }))) return; exam ? finish() : (stop(), clearResume(child, sig), opts.onExit && opts.onExit(answers)); };
    root.querySelectorAll('.choice').forEach(b => b.onclick = () => answer(q.choices[+b.dataset.i], b));
    root.querySelectorAll('[data-conf]').forEach(b => b.onclick = () => { conf = b.dataset.conf; root.querySelectorAll('[data-conf]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    const hb = root.querySelector('[data-hint]'); if (hb) hb.onclick = showHint;
    const cs = root.querySelector('[data-cuesnd]'); if (cs) cs.onclick = () => { setSound(!soundOn()); cs.setAttribute('aria-pressed', soundOn()); cs.firstChild.textContent = soundOn() ? '🔊' : '🔇'; cs.querySelector('.sr').textContent = `Spoken timer cues ${soundOn() ? 'on' : 'off'}`; };
    const ai = root.querySelector('[data-ai]'); if (ai) ai.onclick = askAi;
    const f = root.querySelector('[data-form]'); if (f) { f.onsubmit = e => { e.preventDefault(); answer(f.querySelector('input').value.trim()); }; setTimeout(() => f.querySelector('input').focus(), 30); }
    startTick();
  }
  function showHint() {
    if (locked || hintsShown >= hintList.length) return; const h = hintList[hintsShown++]; const box = root.querySelector('[data-hints]');
    if (h === '__eliminate__') { const wrong = shuffle(q.choices.filter(c => c !== q.answer)).slice(0, 2); root.querySelectorAll('.choice').forEach(b => { if (wrong.includes(q.choices[+b.dataset.i])) { b.disabled = true; b.classList.add('struck'); } }); box.insertAdjacentHTML('beforeend', `<div class="hint"><b>Hint ${hintsShown}</b> Two answers are definitely wrong, so they've been crossed out.</div>`); }
    else box.insertAdjacentHTML('beforeend', `<div class="hint"><b>Hint ${hintsShown}</b> ${h}</div>`);
    const hb = root.querySelector('[data-hint]'); hb.classList.remove('pulse'); if (hintsShown >= hintList.length) hb.disabled = true; root.querySelector('[data-hc]').textContent = hintsShown >= hintList.length ? '(all shown)' : `(${hintList.length - hintsShown} more)`;
    const ai = root.querySelector('[data-ai]'); if (ai) ai.hidden = false;
  }
  async function askAi() {
    if (aiUsed || locked) return; aiUsed = true; const b = root.querySelector('[data-ai]'); b.disabled = true; b.textContent = '🤖 Pip is thinking…';
    try { const h = await aiHint(q); if (!locked) root.querySelector('[data-hints]').insertAdjacentHTML('beforeend', `<div class="hint ai"><b>Pip says</b> ${esc(h)}</div>`); hintsShown++; b.textContent = '🤖 Asked'; }
    catch (e) { b.textContent = '🤖 Pip is busy, try a hint instead'; }
  }
  function startTick() {
    clearInterval(tick); tick = setInterval(() => {
      if (!document.body.contains(root.querySelector('[data-qt]'))) return stop();
      const el = (Date.now() - qStart) / 1000; const qt = root.querySelector('[data-qt]'); if (qt && !locked) qt.textContent = '⏱ ' + mmss(el);
      // Offer a hint when a question seems to be hard for this child.
      if (M.hints === 'offer' && !offered && !locked && hintsShown === 0 && (el > q.target * 1.3 || (el > 12 && ['gap', 'new'].includes(stage(child, q.topic).key)))) { offered = true; const hb = root.querySelector('[data-hint]'); if (hb) { hb.classList.add('pulse'); hb.firstChild.textContent = '💡 Stuck? Try a hint '; } }
      if (++saveTicks % 10 === 0) snapshot(); // keeps the clock's time left up to date
      if (opts.limitSec) { const left = opts.limitSec - (Date.now() - sessStart) / 1000; const l = root.querySelector('[data-left]'); if (l) { l.textContent = '⏳ ' + mmss(Math.max(0, left)); l.classList.toggle('hot', left < 60); } cues?.tick(left); if (left <= 0) { cues?.end(); toast('⏰ Time is up! Let\'s see how you did.'); finish(); } }
      const cueEl = root.querySelector('[data-cue]'); if (cueEl && !cueEl.hidden && Date.now() - cueAt > 5000) cueEl.hidden = true;
    }, 500);
  }
  let saveTicks = 0;
  function stop() { clearInterval(tick); document.removeEventListener('keydown', keys); removeEventListener('pagehide', onHide); }
  function answer(given, btn) {
    if (locked) return; locked = true; const secs = (Date.now() - qStart) / 1000; const ok = isCorrect(q, given);
    answers[idx] = { q, given, correct: ok, secs, hints: hintsShown, conf };
    // Never drop below the child's floor (their year standard, or catch-up level); climb when answers are secure.
    if (M.adapt === 'full') { const lv = q.level; level[q.topic] = ok ? (streak >= 1 && !hintsShown ? Math.min(3, lv + 1) : lv) : Math.max(floor(q.topic), lv - 1); }
    if (M.adapt === 'gentle') { level[q.topic] = Math.max(floor(q.topic), ok && !hintsShown && streak >= 1 ? Math.min(3, q.level + 1) : q.level); }
    streak = ok ? streak + 1 : 0;
    let events = [];
    if (!exam) events = recordAnswer(child, q, ok, secs, { level: q.level, hints: hintsShown, given, conf, mode });
    if (idx + 1 < plan.length) snapshot(); else clearResume(child, sig);
    if (!M.marking) { if (btn) btn.classList.add('picked'); idx++; return setTimeout(next, 200); }
    root.querySelectorAll('.choice').forEach(b => { b.disabled = true; const c = q.choices[+b.dataset.i]; if (c === q.answer) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); else b.classList.add('dim'); });
    const inp = root.querySelector('[data-form] input'); if (inp) { inp.disabled = true; inp.classList.add(ok ? 'right' : 'wrong'); root.querySelector('[data-form] button').disabled = true; }
    const hb = root.querySelector('[data-hint]'); if (hb) hb.disabled = true;
    const coins = events.find(e => e.coins); const mis = events.find(e => e.misconception); const up = events.find(e => e.stageUp);
    const fb = root.querySelector('[data-fb]'); const showMethod = mode === 'guided' || mode === 'fix';
    fb.innerHTML = ok ? `<div class="feedback ok"><div class="fb-h"><span class="fb-ico">✓</span><div><b>${pickPraise()}</b>${coins ? ` <span class="coinpop">+${coins.coins} 🪙${coins.speedBonus ? ' ⚡ speed bonus!' : ''}</span>` : ''}${hintsShown ? ` <span class="muted sm">(with ${hintsShown} hint${hintsShown > 1 ? 's' : ''}: next time try it on your own!)</span>` : ''}
        ${showMethod ? `${methodHTML(q)}` : `<details><summary>See the method</summary>${methodHTML(q)}</details>`}</div></div><div class="cta"><button class="btn primary" data-next>${idx + 1 < plan.length ? 'Next question →' : 'See results'}</button></div></div>`
      : `<div class="feedback no"><div class="fb-h"><span class="fb-ico">!</span><div><b>Not quite. Let's learn from it.</b><p>The correct answer is <b>${q.pics ? '' : esc(strip(q.answer))}</b>${q.pics ? `<span class="inline-fig">${q.answer}</span>` : ''}.</p>${mis ? `<p class="misbox">💡 <b>Common mix-up:</b> ${esc(mis.misconception)}</p>` : ''}</div></div>
        <p class="eyebrow">Written explanation</p>${methodHTML(q)}
        <div class="cta"><button class="btn video" data-video>▶ Watch ${tutorName(TOPICS[q.topic])} explain it (animated)</button><button class="btn primary" data-next>${idx + 1 < plan.length ? 'Next question →' : 'See results'}</button></div></div>`;
    if (ok) confetti(fb, 18);
    const lu = events.find(e => e.levelUp); if (lu) toast(`🎒 ${TOPICS[q.topic].title}: now working at <b>${LEVELS[lu.levelUp].name}</b>!`, 'gold');
    if (up) toast(`📈 ${TOPICS[q.topic].title}: you're now <b>${up.stageUp.kid}</b>!`, 'gold');
    events.forEach(e => { if (e.badge) toast(`${e.badge.icon} New badge: <b>${e.badge.name}</b>!`, 'gold'); if (e.cert) setTimeout(() => showCert(e.cert), 400); });
    fb.querySelector('[data-next]').onclick = () => { idx++; next(); }; fb.querySelector('[data-next]').focus();
    const v = fb.querySelector('[data-video]'); if (v) v.onclick = () => playVideo(fixVideo(TOPICS[q.topic], q, given), { title: `${tutorName(TOPICS[q.topic])} explains: ${TOPICS[q.topic].title}` });
    const coinEl = root.querySelector('.tbox.coin'); if (coinEl) coinEl.textContent = '🪙 ' + child.coins;
  }
  function finish() {
    stop(); clearResume(child, sig); const total = plan.length; const done = answers.filter(Boolean);
    if (exam) done.forEach(a => recordAnswer(child, a.q, a.correct, a.secs, { level: a.q.level, mode: M.recordAs || 'mock', given: a.given, conf: a.conf }));
    const res = { mode, answers: done, total, correct: done.filter(a => a.correct).length, seconds: (Date.now() - sessStart) / 1000, title: opts.title, hints: done.reduce((t, a) => t + (a.hints || 0), 0) };
    persist(); opts.onFinish && opts.onFinish(res);
  }
  const keys = e => {
    if (!q || e.target.tagName === 'INPUT') return; const k = e.key.toUpperCase(); const i = LETTERS.indexOf(k) > -1 ? LETTERS.indexOf(k) : '12345'.indexOf(e.key);
    if (!locked && q.choices && i > -1 && i < q.choices.length) { const b = root.querySelectorAll('.choice')[i]; b && !b.disabled && b.click(); }
    else if (locked && e.key === 'Enter') { const n = root.querySelector('[data-next]'); n && (e.preventDefault(), n.click()); }
  };
  document.addEventListener('keydown', keys); addEventListener('pagehide', onHide);
  next(); if (!saved) cues?.start();
  return { stop };
}
const PRAISE = ['Brilliant!', 'Spot on!', 'Superstar!', 'Nailed it!', 'Fantastic!', 'Great thinking!', 'You\'re on fire!', 'Correct!'];
const pickPraise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

/** Results + review screen */
export function renderResults(root, res, { child, onBack, extra = '', title = null, backLabel = 'Back to my school day', next = null }) {
  const pct = res.total ? Math.round(res.correct / res.total * 100) : 0; const avg = res.answers.length ? Math.round(res.answers.reduce((a, x) => a + x.secs, 0) / res.answers.length) : 0;
  const wrong = res.answers.filter(a => !a.correct);
  root.innerHTML = `${NVR_DEFS}<div class="sess"><div class="panel results"><div class="medal">${pct >= 90 ? '🏆' : pct >= 70 ? '🌟' : '💪'}</div>
    <h2>${title || (pct >= 90 ? 'Outstanding work!' : pct >= 70 ? 'Great effort!' : 'Good practice. Keep going!')}</h2><div class="score">${res.correct}<small>/${res.total}</small></div>
    <div class="stats"><div${tip(sessionStat('acc', res))}><b>${pct}%</b><small>Accuracy</small></div><div${tip(sessionStat('avg', res))}><b>${avg}s</b><small>Avg per question</small></div><div${tip(sessionStat('time', res))}><b>${Math.floor(res.seconds / 60)}m ${Math.round(res.seconds % 60)}s</b><small>Time taken</small></div><div${tip(sessionStat('hints', res))}><b>${res.hints || 0}</b><small>Hints used</small></div></div>${extra}
    <div class="cta center">${next ? `<button class="btn primary" data-nextstep>${esc(next.label)}</button>` : ''}<button class="btn ${next ? '' : 'primary'}" data-back>${esc(backLabel)}</button></div></div>
    ${wrong.length && res.mode !== 'diagnostic' ? `<div class="card"><h3>Let's review ${wrong.length} question${wrong.length > 1 ? 's' : ''}</h3><p class="muted">Read the written explanation, or watch Pip's animated walkthrough for each one.</p>
      <div class="review">${wrong.map((a, i) => `<details class="rv s-${TOPICS[a.q.topic].subject}"><summary><span class="stag s-${TOPICS[a.q.topic].subject}">${TOPICS[a.q.topic].title}</span> ${esc(strip(a.q.prompt).slice(0, 90))}${strip(a.q.prompt).length > 90 ? '…' : ''}</summary>
        <div class="rv-b"><div class="prompt sm-prompt">${a.q.prompt}</div>${a.q.visual || ''}<p>Your answer: ${a.q.pics ? (a.given ? `<span class="inline-fig">${a.given}</span>` : '—') : `<s>${esc(strip(a.given || '—'))}</s>`} · Correct: ${a.q.pics ? `<span class="inline-fig">${a.q.answer}</span>` : `<b>${esc(strip(a.q.answer))}</b>`}</p>
        ${a.q.mis && a.q.mis[a.given] ? `<p class="misbox">💡 <b>Common mix-up:</b> ${esc(a.q.mis[a.given])}</p>` : ''}${methodHTML(a.q)}<button class="btn video sm" data-vid="${i}">▶ Watch ${tutorName(TOPICS[a.q.topic])} explain</button></div></details>`).join('')}</div></div>` : ''}</div>`;
  if (pct >= 70) confetti(root.querySelector('.panel'), 70);
  root.querySelector('[data-back]').onclick = onBack;
  const nx = root.querySelector('[data-nextstep]'); if (nx) nx.onclick = next.go;
  root.querySelectorAll('[data-vid]').forEach(b => b.onclick = () => { const a = wrong[+b.dataset.vid]; playVideo(fixVideo(TOPICS[a.q.topic], a.q, a.given), { title: `${tutorName(TOPICS[a.q.topic])} explains: ${TOPICS[a.q.topic].title}` }); });
}
