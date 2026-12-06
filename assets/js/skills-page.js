// Kite Club · 11+ Skills Studio (skills.html). A free, timed foundation check in maths or English for children starting
// Year 3, 4 or 5. The chosen tutor reads out when to start, when one minute is left and when time is up, then moves on
// to the next section by itself. Each section is one page with all its questions, like a test paper. Parents get a report with gaps, strengths, an age-adjusted score and a two-week plan.
// Anyone can take a check. Reports are saved to the parent's KitePrep account (api/skills/reports): until the parent
// logs in, a finished report is kept in this browser only, then moved into the account when they log in.
// A separate KS2 SATs standard check (sats-check.js) gives an estimated scaled-score range, clearly labelled as a snapshot.
// Only the seed, answers, timings and the parent's notes are stored; the report is rebuilt from them here.
// Without a KitePrep server (the static preview) reports fall back to this browser, and the page says so.
import { buildAssessment, analyse, overview, SUBJECTS, MONTHS, BANDS, SKILLS, SATS_YEARS } from './skills.js';
import { forSpeech } from './pronounce.js';
import { voiceFor, pitchFor, voiceRate, speakText, speechMs, sayAs, stopOwnVoice } from './voices.js';
import { SATS_OUTCOMES, scaledLabel } from './sats-check.js';
import { tutorSVG, CREW, CREW_ORDER } from './crew.js';
import { esc } from './util.js';
import { call, probe } from './api.js';

const app = document.querySelector('#studio');
const view = app.querySelector('[data-view]'), heading = app.querySelector('[data-title]'), soundBtn = app.querySelector('[data-sound]');
const KEY = 'kp-studio-reports', PREFS = 'kp-studio-prefs';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: still works, just not saved */ } };
const prefs = Object.assign({ year: 4, satsYear: 6, sound: true, tutor: 'kai' }, load(PREFS, {}));
if (!SATS_YEARS.includes(prefs.satsYear)) prefs.satsYear = 6;
const keep = () => save(PREFS, prefs);

/* ---------- where reports live ---------- */
// mode: 'account' (signed in: reports in the parent's account), 'signedout' (server, not logged in),
// 'preview' (no KitePrep server, e.g. the static preview: reports kept on this device and labelled as such), 'error'.
const acct = { mode: 'loading', children: [], reports: [], parent: '', error: '' };
const sortReports = () => acct.reports.sort((a, b) => b.at - a.at);
async function loadAccount() {
  if (!(await probe())) { acct.mode = 'preview'; acct.reports = load(KEY, []); return; }
  try { const m = await call('GET', 'api/me'); acct.parent = m.user?.name || ''; acct.children = (m.children || []).map(c => ({ id: c.id, name: c.name, year: c.year })); }
  catch (e) { acct.mode = e.status === 401 ? 'signedout' : 'error'; acct.error = e.message; acct.reports = load(KEY, []); return; }
  acct.mode = 'account';
  // Reports made on this device before saving moved to accounts (or saved while offline): move them into the account.
  const local = load(KEY, []); const left = [];
  for (const r of local) { try { await call('POST', 'api/skills/reports', r); } catch (e) { if (r.at > Date.now() - 30 * 864e5) left.push(r); } } // a rejected report is retried for 30 days (e.g. during an update)
  if (local.length) save(KEY, left);
  try { acct.reports = (await call('GET', 'api/skills/reports')).reports; } catch (e) { acct.mode = 'error'; acct.error = e.message; }
}
const loginHref = (back, signup) => { try { sessionStorage.setItem('kp-after-login', back); } catch { /* fine */ } return `app.html#/${signup ? 'signup' : 'login'}`; };
const where = () => acct.mode === 'account' ? 'in your account' : acct.mode === 'preview' ? 'on this device (preview)' : 'on this device, not saved yet';
const unsaved = rec => acct.mode !== 'account' && acct.mode !== 'preview' && !String(rec.id).startsWith('sr_');
const saveCard = (title, text) => `<section class="card sk-panel sk-gate sk-save no-print"><div><h2>${title}</h2><p>${text}</p><div class="sk-gate-a"><a class="btn primary" href="${loginHref('skills.html#reports')}">Log in to save</a><a class="btn ghost" href="${loginHref('skills.html#reports', true)}">Join the Kite Club free</a></div></div></section>`;
const mins = s => { const m = Math.floor(s / 60), r = Math.round(s % 60); return r ? `${m} min ${r} sec` : `${m} min`; };
const clock = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
const sayTime = s => { const m = Math.floor(s / 60), r = s % 60; return [m ? `${m} minute${m > 1 ? 's' : ''}` : '', r ? `${r} seconds` : ''].filter(Boolean).join(' and '); };
const ICON = { report: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 17v-3M12 17v-5M15 17v-2"/></svg>', kite: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 10l8 8 8-8z"/><path d="M12 2v16M4 10h16M12 18c-1 2-3 3-5 3"/></svg>', clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>', layers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/></svg>' };

/* ---------- voice: every cue is also shown on screen, so the check still works with the sound off ---------- */
const speech = typeof speechSynthesis !== 'undefined';
// The chosen tutor speaks with their own voice: the same matching voice they have in the lessons (voices.js).
if (speech) speechSynthesis.getVoices(); // starts loading the device's voices
function say(text, { cue = true } = {}) {
  if (cue) { const c = view.querySelector('[data-cue]'); if (c) { c.textContent = text; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
  const av = view.querySelectorAll('.sk-av .pip');
  if (!prefs.sound || !speech) return Promise.resolve();
  return new Promise(done => {
    speechSynthesis.cancel(); const v = voiceFor(prefs.tutor), spoken = forSpeech(text), rate = .95 * voiceRate();
    let fin = false; const end = () => { if (fin) return; fin = true; av.forEach(a => a.classList.remove('talking')); done(); };
    // A safety timer in case the browser never reports the end: long enough for the whole text, so nothing is cut short.
    setTimeout(end, speechMs(spoken, rate) + 6000);
    const onstart = () => av.forEach(a => a.classList.add('talking'));
    sayAs(prefs.tutor, spoken, { rate, onstart, onend: end, device: () => speakText(spoken, { voice: v, pitch: pitchFor(prefs.tutor, v), rate, onstart, onend: end }) });
  });
}
function setSound(on) { prefs.sound = on; keep(); soundBtn.setAttribute('aria-pressed', on); soundBtn.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'; if (!on) { stopOwnVoice(); if (speech) speechSynthesis.cancel(); } }
soundBtn.onclick = () => setSound(!prefs.sound); setSound(prefs.sound);
if (!speech) soundBtn.title = 'This browser cannot speak, so the cues are shown on screen instead.';

/* ---------- navigation ---------- */
let run = null; // the check in progress
function go(hash) { if (location.hash !== hash) location.hash = hash; else route(); }
function setNav(k) { app.querySelectorAll('[data-nav]').forEach(a => a.toggleAttribute('aria-current', a.dataset.nav === k)); }
function route() {
  if (run && !run.done) { if (!confirm('Leave the check? The answers so far will not be saved.')) { history.replaceState(null, '', '#check'); return; } stopRun(); }
  const [v, id, who] = location.hash.slice(1).split('/');
  if (v === 'reports') return reportsView(); if (v === 'guide') return guideView(); if (v === 'report' && id) return reportView(id);
  if (v === 'start' && SUBJECTS[id]) return setupView(id);
  if (v === 'start' && id?.startsWith('sats-') && SUBJECTS[id.slice(5)]) return setupView(id.slice(5), 'sats', who ? decodeURIComponent(who) : null);
  return studioView();
}
window.addEventListener('hashchange', route);
const frame = (title, html, nav) => { heading.textContent = title; setNav(nav); view.innerHTML = html; view.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); };

/* ---------- learning studio ---------- */
const CARD = {
  maths: { blurb: 'Times tables and the four operations.', tiles: ['+', '×', '÷'], cta: 'Explore maths' },
  english: { blurb: 'Reading, spelling and sentence skills.', tiles: ['A', 'b', 'c'], cta: 'Explore English' },
};
const SATS_CARD = {
  maths: { blurb: 'Arithmetic and reasoning.', tiles: ['½', '%', '×'], cta: 'Start SATs maths' },
  english: { blurb: 'Reading, grammar, punctuation and spelling.', tiles: ['¶', '“', 'a'], cta: 'Start SATs English' },
};
const isSats = x => (x?.standard || x?.A?.standard) === 'sats';
const ks2Label = year => `KS2 SATs standard · Year ${year}`;
const checkName = (subject, standard, year) => standard === 'sats' ? `${ks2Label(year)}: ${SUBJECTS[subject].name}` : `${SUBJECTS[subject].name} check`;
function studioView() {
  const card = s => { const o = overview(s, prefs.year), c = CARD[s];
    return `<article class="sk-card sk-${s}"><div class="sk-tiles" aria-hidden="true">${c.tiles.map((t, i) => `<span style="--r:${[-8, 4, 10][i]}deg">${t}</span>`).join('')}</div>
      <div class="sk-card-b"><h3>${SUBJECTS[s].name}</h3><p>${c.blurb}</p><p class="sk-meta"><span>${ICON.clock}${mins(o.seconds)}</span><span>${ICON.layers}${o.parts} sections</span></p>
      <a class="btn sk-go" href="#start/${s}">${c.cta}</a></div></article>`; };
  const satsCard = s => { const o = overview(s, prefs.satsYear, 'sats'), c = SATS_CARD[s];
    return `<article class="sk-card sk-${s} sk-satscard"><div class="sk-tiles" aria-hidden="true">${c.tiles.map((t, i) => `<span style="--r:${[-8, 4, 10][i]}deg">${t}</span>`).join('')}</div>
      <div class="sk-card-b"><h3>SATs ${SUBJECTS[s].name.toLowerCase() === 'maths' ? 'maths' : 'English'}</h3><p>${c.blurb} At the end-of-Year-${prefs.satsYear} standard.</p><p class="sk-meta"><span>${ICON.clock}${mins(o.seconds)}</span><span>${ICON.layers}${o.parts} sections</span></p>
      <a class="btn sk-go" href="#start/sats-${s}">${c.cta}</a></div></article>`; };
  const n = acct.reports.length;
  frame('Learning studio', `
    <section class="sk-hero"><div><p class="sk-eyebrow">11+ Foundation Assessment Check</p><h1>Find your starting point.</h1><p>Explore your maths and English skills.</p></div>
      <div class="sk-hero-av" aria-hidden="true"><span class="sk-spark">✦</span>${tutorSVG('kai')}${tutorSVG('amara')}</div></section>
    <div class="sk-row"><h2>Your assessments</h2><div class="sk-seg" role="radiogroup" aria-label="Year group">${[3, 4, 5].map(y => `<button role="radio" aria-checked="${prefs.year === y}" data-year="${y}">Year ${y}</button>`).join('')}</div></div>
    <div class="sk-cards">${card('maths')}${card('english')}</div>
    <div class="sk-row sk-satsrow"><div><p class="sk-eyebrow">Years 3 to 6 · separate from the 11+ check</p><h2>KS2 SATs standard check</h2><p class="muted">A short check at the standard expected by the end of your child’s school year. The report shows where it sits on the 80 to 120 SATs scale, where 100 meets the expected standard. It is a snapshot, not a SATs result.</p></div>
      <div class="sk-seg" role="radiogroup" aria-label="School year for the KS2 check">${SATS_YEARS.map(y => `<button role="radio" aria-checked="${prefs.satsYear === y}" data-satsyear="${y}">Year ${y}</button>`).join('')}</div></div>
    <div class="sk-cards">${satsCard('maths')}${satsCard('english')}</div>
    <section class="sk-strip"><span class="sk-strip-i" aria-hidden="true">${ICON.report}</span><div><h3>Parent reports</h3><p>${n ? `${n} saved ${where()}. See` : 'See'} what clicked, what needs practice and what to try next.</p></div><a class="btn ghost" href="#reports">View reports</a></section>
    ${acct.mode === 'account' ? `<section class="sk-strip sk-club"><span class="sk-strip-i" aria-hidden="true">${ICON.kite}</span><div><h3>Welcome back to the Kite Club</h3><p>Your members’ area has daily lessons, homework, and timed tests with the same spoken start, one-minute and finish cues.</p></div><a class="btn primary" href="app.html">Go to the members’ area</a></section>`
    : `<section class="sk-strip sk-club"><span class="sk-strip-i" aria-hidden="true">${ICON.kite}</span><div><h3>Join the Kite Club</h3><p>Kite Club members get short daily lessons, homework, mock tests with spoken timings, and every report saved in one place. Try it free for 3 days.</p></div><a class="btn primary" href="${loginHref('skills.html', true)}">Join the Kite Club</a></section>`}`, 'studio');
  view.querySelectorAll('[data-year]').forEach(b => b.onclick = () => { prefs.year = +b.dataset.year; keep(); studioView(); });
  view.querySelectorAll('[data-satsyear]').forEach(b => b.onclick = () => { prefs.satsYear = +b.dataset.satsyear; keep(); studioView(); view.querySelector(`[data-satsyear="${prefs.satsYear}"]`)?.focus({ preventScroll: true }); view.querySelector('.sk-satsrow')?.scrollIntoView({ block: 'start' }); });
}

/* ---------- set up: who, tutor, cue test ---------- */
function setupView(subject, standard, childId) {
  // From the members' area (app.html): the child is chosen and the KS2 year follows their school year.
  const kid = childId ? acct.children.find(c => c.id === childId) : null;
  if (kid && standard === 'sats' && SATS_YEARS.includes(+kid.year)) { prefs.satsYear = +kid.year; keep(); }
  const sats = standard === 'sats', year = sats ? prefs.satsYear : prefs.year;
  const o = overview(subject, year, standard);
  frame(sats ? `${ks2Label(year)} · ${SUBJECTS[subject].name}` : `${SUBJECTS[subject].name} · Starting Year ${prefs.year}`, `
    ${childId ? `<a class="sk-back" href="app.html">← Back to the members’ area</a>` : '<a class="sk-back" href="#">← Back to the studio</a>'}
    <div class="sk-setup">
      <section class="card sk-panel"><h2>Before you start</h2>
        <form data-form class="form">
          ${acct.children.length ? `<label>Which child? <select name="child"><option value="">Someone else</option>${acct.children.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>` : ''}
          <label>Child’s first name <span class="muted">(optional, shown on the report)</span><input name="name" maxlength="30" autocomplete="off"></label>
          ${sats ? '' : `<label>Birth month <span class="muted">(optional, for the age adjustment)</span><select name="month"><option value="">Prefer not to say</option>${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></label>`}
          <fieldset class="sk-tutors"><legend>Choose a tutor</legend>${CREW_ORDER.map(id => `<label><input type="radio" name="tutor" value="${id}"${prefs.tutor === id ? ' checked' : ''}><span>${tutorSVG(id, 'mini')}<b>${CREW[id].name}</b></span></label>`).join('')}</fieldset>
          <div class="sk-cuetest"><button type="button" class="btn ghost" data-test>🔊 Test the spoken cues</button><span class="muted small">${speech ? 'Turn the volume up. Every cue is also shown on screen.' : 'This browser can’t speak, so cues will be shown on screen.'}</span></div>
          <p class="sk-cue" data-cue aria-live="polite"></p>
          <div class="sk-ready"><h3>⏱️ Get everything ready first</h3><p>Once a section starts, <b>its timer can’t be paused</b>, just like in a real test. Before you press Start, make sure your child has:</p>
            <ul>${subject === 'maths' ? '<li>a pencil and scrap paper for working out</li>' : '<li>headphones or the volume up, for the spelling words</li>'}<li>been to the toilet and has a drink of water nearby</li><li>a quiet place with no interruptions for about ${Math.ceil(o.seconds / 60)} minutes</li></ul>
            <label class="chk"><input type="checkbox" name="ready" required> Everything is ready, and we understand the timer can’t be paused once a section starts.</label></div>
          <button class="btn primary big-btn">Start the ${sats ? 'SATs ' : ''}${SUBJECTS[subject].name === 'English' ? 'English' : SUBJECTS[subject].name.toLowerCase()} check</button>
        </form></section>
      <section class="card sk-panel"><h3>What’s in it</h3><ol class="sk-parts">${o.sections.map(s => `<li><b>${esc(s.title)}</b><span>${s.count} question${s.count > 1 ? 's' : ''} · ${mins(s.seconds)}</span></li>`).join('')}</ol>
        <p class="muted small">${o.questions} questions, about ${Math.ceil(o.seconds / 60)} minutes. Every check has new questions, so it can be taken again to see progress.</p>
        ${sats ? `<p class="sk-satsnote"><b>About this check:</b> the questions are written by KitePrep at the standard expected by the end of Year ${year}${year === 6 ? ' (the end of KS2)' : ''}, and set out like the KS2 tests${subject === 'maths' ? ' (an arithmetic paper and reasoning papers)' : ' (a reading paper, and grammar, punctuation and spelling papers)'}, but much shorter. The result is ${year === 6 ? 'an estimated range on the SATs scale' : 'shown on the same 80 to 120 scale as a guide to whether your child is on track'}, and is only a snapshot. It works best in the second half of the school year; earlier on, it shows what is still to come.</p>` : ''}
        <h3>Tips for grown-ups</h3><ul class="sk-tips"><li>A quiet place and no help with answers: it’s a snapshot, not a test to pass.</li>${sats ? (subject === 'maths' ? '<li>Scrap paper and a pencil. No calculator: the real KS2 maths tests don’t allow one.</li><li>Fractions can be typed like 3/4 and mixed numbers like 1 3/4.</li>' : '<li>Headphones help with the spelling section.</li><li>Writing is assessed by teachers in Year 6, not in a test, so it isn’t part of this score. You can add a writing sample afterwards.</li>') : subject === 'maths' ? '<li>Scrap paper and a pencil for working out. No calculator.</li><li>For the times tables, notice whether answers come instantly or are counted on fingers.</li>' : '<li>Headphones help with the spelling part.</li><li>Afterwards, you can add notes on reading aloud and a short writing sample.</li>'}<li>Each section has its own timer. When time is up, the check moves on by itself.</li></ul></section>
    </div>`, 'studio');
  const f = view.querySelector('[data-form]');
  f.tutor.forEach?.(r => r.onchange = () => { prefs.tutor = r.value; keep(); say(`Hi, I’m ${CREW[r.value].name}!`); });
  view.querySelector('[data-test]').onclick = async () => { for (const t of ['Ready? Start now!', 'One minute left.', 'Time’s up! Let’s move on to the next section.']) { await say(t); await wait(450); } };
  if (f.child) f.child.onchange = () => { const c = acct.children.find(x => x.id === f.child.value); if (c) f.name.value = c.name; };
  if (kid && f.child) { f.child.value = kid.id; f.name.value = kid.name; }
  f.onsubmit = e => { e.preventDefault(); const d = new FormData(f); prefs.tutor = d.get('tutor') || prefs.tutor; keep(); startRun({ subject, year, standard, childId: String(d.get('child') || ''), name: String(d.get('name') || '').trim().slice(0, 30), month: +d.get('month') || null }); };
}
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- running the check ---------- */
function startRun(cfg) {
  const A = buildAssessment({ subject: cfg.subject, year: cfg.year, standard: cfg.standard });
  run = { ...cfg, A, responses: {}, timing: {}, s: 0, q: 0, endAt: 0, timer: null, warned: false, done: false, started: Date.now() };
  history.replaceState(null, '', '#check'); intro(0);
}
function stopRun() { if (run) clearInterval(run.timer); if (speech) speechSynthesis.cancel(); run = null; }
function runFrame(html) { heading.textContent = checkName(run.subject, run.A.standard, run.A.year); setNav('studio'); view.innerHTML = html; }
async function intro(i) {
  const s = run.A.sections[i]; run.s = i; run.q = 0; run.warned = false; run.live = false; let left = i === 0 ? 20 : 12;
  const hello = i === 0 ? `Hello${run.name ? ` ${run.name}` : ''}! ` : '', nch = s.questions.filter(q => q.challenge).length;
  const chNote = nch ? ` The last ${nch === 1 ? 'question is a challenge question' : `${nch} questions are challenge questions`}. They are meant to be harder, so just do your best.` : '';
  runFrame(`<section class="sk-intro"><div class="sk-av big">${tutorSVG(prefs.tutor)}</div>
    <div>${hello ? `<p class="sk-hello">👋 ${esc(hello.trim())}</p>` : ''}<p class="sk-eyebrow">Section ${i + 1} of ${run.A.sections.length}</p><h1>${esc(s.kid)}</h1><p class="lede">${esc(s.title)}: ${s.questions.length} question${s.questions.length > 1 ? 's' : ''} in ${sayTime(s.seconds)}.</p><p>${esc(s.note)}${esc(chNote)}</p>
    <p class="sk-nopause">⏱️ Once you press “I’m ready”, the timer starts and can’t be paused.</p>
    <p class="sk-cue" data-cue aria-live="assertive"></p><div class="sk-intro-go"><button class="btn primary big-btn" data-go>I’m ready</button><button type="button" class="btn ghost" data-hold>Wait, I’m not ready yet</button><button type="button" class="btn ghost" data-end>End the check</button><span class="muted" data-auto></span></div></div></section>`);
  const btn = view.querySelector('[data-go]'), auto = view.querySelector('[data-auto]'); let started = false;
  const begin = () => { if (started || !run) return; started = true; clearInterval(t); beginSection(); };
  btn.onclick = begin; view.querySelector('[data-end]').onclick = endCheck;
  const hold = view.querySelector('[data-hold]'); hold.onclick = () => { clearInterval(t); if (speech) speechSynthesis.cancel(); hold.hidden = true; auto.textContent = 'OK. The clock hasn’t started yet. Press “I’m ready” when everything is set: once it starts, it can’t be paused.'; };
  const t = setInterval(() => { if (!run || hold.hidden) return clearInterval(t); if (run.talking) return; left--; auto.textContent = left > 0 ? `Starting by itself in ${left}…` : ''; if (left <= 0) begin(); }, 1000);
  run.timer = t; btn.focus(); run.talking = true;
  await say(`${hello}Section ${i + 1}. ${s.kid}. ${s.questions.length} questions. You have ${sayTime(s.seconds)}. ${s.note}${chNote}${i === 0 ? ' Remember, once the timer starts, it can’t be paused.' : ''}`);
  if (run) run.talking = false;
}
function beginSection() {
  const s = run.A.sections[run.s]; run.endAt = Date.now() + s.seconds * 1000; run.live = true; drawSection();
  say('Ready? Start now!').then(() => { if (run?.endAt > Date.now()) view.querySelector('[data-spell]:focus')?.dispatchEvent(new Event('focus')); });
  clearInterval(run.timer); run.timer = setInterval(tick, 250); tick();
}
function tick() {
  if (!run) return; const s = run.A.sections[run.s], rem = (run.endAt - Date.now()) / 1000;
  const el = view.querySelector('[data-clock]'); if (el) { el.textContent = clock(Math.ceil(rem)); el.parentElement.style.setProperty('--p', Math.max(0, rem / s.seconds)); el.parentElement.classList.toggle('low', rem <= 60); el.parentElement.classList.toggle('vlow', rem <= 15); }
  if (!run.warned && rem <= 60 && s.seconds > 60) { run.warned = true; say('One minute left.'); }
  if (rem <= 0) endSection(true);
}
async function endSection(timedOut) {
  clearInterval(run.timer); const s = run.A.sections[run.s];
  run.timing[s.key] = { used: timedOut ? s.seconds : Math.round(s.seconds - (run.endAt - Date.now()) / 1000), timedOut };
  const last = run.s === run.A.sections.length - 1;
  view.querySelector('.sk-paper')?.classList.add('closing'); view.querySelectorAll('.sk-sheetrun input, .sk-sheetrun button').forEach(b => b.disabled = true);
  const msg = timedOut ? (last ? 'Time’s up! That’s the end of the check. Well done.' : 'Time’s up! Let’s move on to the next section.') : (last ? 'All finished. Well done!' : 'Great work! Let’s move on to the next section.');
  const ov = document.createElement('div'); ov.className = 'sk-over'; ov.innerHTML = `<div><div class="sk-av">${tutorSVG(prefs.tutor)}</div><p>${timedOut ? '⏰ Time’s up!' : '⭐ Section finished!'}</p></div>`; view.append(ov);
  await say(msg, { cue: false }); await wait(900); if (!run) return;
  if (last) finished(); else intro(run.s + 1);
}
// Every question in a section is on one page, like a test paper: children work straight down, skip and come back,
// with no "Next" button between questions. Answers are kept as they are typed or chosen.
const TIP = {
  number: 'Type each answer. Press Enter to move down, or tap any box. Skip one if you need to and come back to it.',
  choice: 'Tap the best answer for each question. You can change an answer at any time.',
  spell: 'Tap 🔊 to hear each word in a sentence, then type it. Play a word as often as you like.',
};
const shown = p => esc(p.replace(/\s*=\s*\?$/, ' =')).replace(/\n/g, '<br>');
const isShort = q => q.kind === 'number' && q.prompt.length <= 32 && !q.prompt.includes('\n');
function qCard(q, i) {
  const given = run.responses[q.id] ?? '', num = `<span class="sk-num">${String(i + 1).padStart(2, '0')}</span>${q.challenge ? '<span class="sk-chal">⭐ Challenge</span>' : ''}`;
  if (q.kind === 'choice') return `<fieldset class="sk-qc wide" data-card><legend>${num}<span class="sk-p">${shown(q.prompt)}</span></legend>
    <div class="sk-opts">${q.choices.map((c, k) => `<label class="sk-opt"><input type="radio" name="${q.id}" value="${k}" data-c="${q.id}"${given === c ? ' checked' : ''}><b>${'ABCD'[k]}</b><span>${esc(c)}</span></label>`).join('')}</div></fieldset>`;
  if (q.kind === 'spell') return `<div class="sk-qc wide sk-spellc" data-card>${num}<button type="button" class="sk-hear" data-hear="${i}" aria-label="Hear word ${i + 1}">🔊</button>
    <div class="sk-p"><p class="sk-sent">${esc(q.sentence)}</p>${!speech || !prefs.sound ? `<details class="sk-adult"><summary>Sound is off: grown-up, tap to see the word to read aloud</summary><p><b>${esc(q.answer)}</b>: ${esc(q.sentence.replace('______', q.answer))}</p></details>` : ''}</div>
    <input class="sk-box wide-box" data-a="${q.id}" data-spell="${i}" value="${esc(given)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Word ${i + 1}"></div>`;
  return `<label class="sk-qc${isShort(q) ? '' : ' wide'}" data-card>${num}<span class="sk-p">${shown(q.prompt)}</span>
    <input class="sk-box" data-a="${q.id}" value="${esc(given)}" inputmode="${/remainder|\br\b/.test(q.prompt) || (q.num && /\/|°C/.test(q.prompt)) ? 'text' : q.num ? 'decimal' : 'numeric'}" autocomplete="off"></label>`;
}
function drawSection() {
  const s = run.A.sections[run.s], n = run.A.sections.length, last = run.s === n - 1, kind = s.questions[0].kind;
  const passage = s.passage ? `<aside class="sk-passage"><h2>📖 ${esc(s.passage.title)} <span class="muted small">(${esc(s.passage.kind)})</span></h2>${s.passage.text.map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}</aside>` : '';
  runFrame(`<div class="sk-sheetrun${s.passage ? ' with-text' : ''}">
    <header class="sk-shead"><div class="sk-av sk-ava">${tutorSVG(prefs.tutor, 'mini')}</div><div><p class="sk-eyebrow">${isSats(run) ? `KS2 standard · Year ${run.A.year}` : `Year ${run.A.year}`} / ${esc(SUBJECTS[run.subject].name)}</p><h2>Section ${run.s + 1} of ${n}</h2></div>
      <div class="sk-ctrl"><button type="button" class="btn ghost" data-end>End</button></div><div class="sk-clock" role="timer" aria-label="Time left"><b data-clock>--:--</b></div></header>
    <div class="sk-prog" aria-hidden="true"><i style="width:${((run.s + 1) / n) * 100}%"></i></div>
    <p class="sk-cue" data-cue aria-live="assertive"></p>
    <p class="sk-eyebrow">Your turn</p><h1 class="sk-stitle">${esc(s.title)}</h1><p class="sk-tip">${TIP[kind] || TIP.number}</p>
    <div class="sk-paper">${passage}<div class="sk-sheet${passage ? '' : ' two'}">${s.questions.map(qCard).join('')}</div></div>
    <footer class="sk-sfoot"><span data-count aria-live="polite"></span><button class="btn primary big-btn" data-finish>${last ? 'Finish the check' : 'Finish this section'}</button></footer></div>`);
  tick();
  const count = () => { const k = s.questions.filter(q => run.responses[q.id]).length; view.querySelector('[data-count]').textContent = `${k} of ${s.questions.length} answered`; };
  const byId = Object.fromEntries(s.questions.map(q => [q.id, q]));
  const cards = [...view.querySelectorAll('[data-card]')];
  const focusCard = c => c?.querySelector('input:checked, .sk-box, input')?.focus();
  view.querySelectorAll('[data-a]').forEach(inp => {
    inp.oninput = () => { const v = inp.value.trim(); if (v) run.responses[inp.dataset.a] = v; else delete run.responses[inp.dataset.a]; count(); };
    inp.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const c = cards[cards.indexOf(inp.closest('[data-card]')) + 1]; c ? focusCard(c) : view.querySelector('[data-finish]').focus(); };
  });
  view.querySelectorAll('[data-c]').forEach(r => r.onchange = () => { run.responses[r.dataset.c] = byId[r.dataset.c].choices[+r.value]; count(); });
  const hear = i => say(s.questions[i].say, { cue: false });
  view.querySelectorAll('[data-hear]').forEach(b => b.onclick = () => { (run.heard ||= {})[s.questions[+b.dataset.hear].id] = 1; hear(+b.dataset.hear); });
  view.querySelectorAll('[data-spell]').forEach(inp => inp.addEventListener('focus', () => { const q = s.questions[+inp.dataset.spell]; if (!run.quiet && !(run.heard ||= {})[q.id]) { run.heard[q.id] = 1; hear(+inp.dataset.spell); } }));
  view.querySelector('[data-finish]').onclick = finishPart; view.querySelector('[data-end]').onclick = endCheck;
  count(); run.quiet = true; focusCard(cards[0]); run.quiet = false;
}
/* End stops the whole check now. Answers so far are marked; anything not reached is shown as not reached, not as wrong for speed. */
function endCheck() {
  if (!run || run.done) return;
  if (!confirm('End the check now? The answers given so far will be marked, and any questions not reached will show as “not reached” in the report.')) return;
  clearInterval(run.timer); if (speech) speechSynthesis.cancel();
  const left = !run.live ? run.A.sections[run.s].seconds : Math.max(0, (run.endAt - Date.now()) / 1000);
  run.A.sections.forEach((s, i) => { if (i === run.s) run.timing[s.key] = { used: Math.round(s.seconds - left), timedOut: false, ended: true }; else if (i > run.s) run.timing[s.key] = { used: 0, timedOut: false, ended: true }; });
  finished();
}
function finishPart() {
  const s = run.A.sections[run.s]; const blank = s.questions.filter(q => !run.responses[q.id]).length; const rem = Math.ceil((run.endAt - Date.now()) / 1000);
  if (blank && rem > 5 && !confirm(`${blank} question${blank > 1 ? 's are' : ' is'} still empty and there ${rem > 60 ? `are ${Math.floor(rem / 60)} min ${rem % 60} sec` : `are ${rem} seconds`} left. Finish this section anyway?`)) return;
  endSection(false);
}

/* ---------- all done: optional notes from the grown-up ---------- */
function finished() {
  run.done = true; const eng = run.A.subject === 'english';
  runFrame(`<section class="sk-done"><div class="sk-confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 6) * .15}s;--c:${['#FFC23D', '#3B5BDB', '#E8553A', '#0E9488', '#8E88FF'][i % 5]}"></i>`).join('')}</div>
    <div class="sk-av big">${tutorSVG(prefs.tutor)}</div><h1>All done${run.name ? `, ${esc(run.name)}` : ''}!</h1><p class="lede">Brilliant effort. Please hand over to your grown-up for the results.</p></section>
    <section class="card sk-panel sk-adultform"><h2>For the grown-up <span class="muted small">(optional)</span></h2>
    <form data-adult class="form">${eng ? `
      <fieldset><legend>Reading aloud: ask your child to read the first paragraph of “${esc(run.A.sections[0].passage.title)}” aloud. Tick anything you noticed.</legend>
        ${[['skipped', 'Skipped or changed some words'], ['paused', 'Paused often or sounded out many words'], ['corrected', 'Noticed and corrected their own mistakes'], ['expression', 'Read smoothly, with expression']].map(([k, t]) => `<label class="chk"><input type="checkbox" name="read" value="${k}"> ${t}</label>`).join('')}</fieldset>
      <label>Writing sample: ask your child to write a short paragraph (5 to 8 sentences) about <b>${run.A.year === 4 ? 'the best day out they have ever had' : 'a place they would love to explore, and why'}</b>, untimed. Type or paste it here, or skip.<textarea name="writing" rows="5" maxlength="3000"></textarea></label>
      <fieldset><legend>In the writing, did your child…</legend>${[['capitals', 'use capital letters and full stops correctly'], ['order', 'put ideas in a sensible order'], ['spelling', 'spell most common words correctly'], ['joining', 'join ideas with words like because, when or although'], ...(run.A.year >= 5 ? [['speech', 'punctuate any speech correctly']] : [])].map(([k, t]) => `<label class="chk"><input type="checkbox" name="wr" value="${k}"> ${t}</label>`).join('')}</fieldset>`
    : `<fieldset><legend>During the times tables, did you notice your child…</legend>${[['fingers', 'counting on fingers or writing working for simple facts'], ['rushed', 'rushing and making quick slips'], ['worried', 'seeming worried by the timer']].map(([k, t]) => `<label class="chk"><input type="checkbox" name="obs" value="${k}"> ${t}</label>`).join('')}</fieldset>`}
      <button class="btn primary big-btn">See the report</button></form></section>`);
  say(`All done${run.name ? `, ${run.name}` : ''}! Brilliant effort. Please hand over to your grown-up for the results.`);
  const f = view.querySelector('[data-adult]');
  f.onsubmit = e => { e.preventDefault(); const d = new FormData(f);
    const adult = eng ? { read: d.getAll('read'), writing: String(d.get('writing') || '').slice(0, 3000), wr: d.getAll('wr') } : { obs: d.getAll('obs') };
    const rec = { id: Date.now().toString(36), at: Date.now(), childId: run.childId || undefined, name: run.name, tutor: prefs.tutor, subject: run.A.subject, year: run.A.year, seed: run.A.seed, ...(isSats(run) ? { standard: 'sats' } : run.A.v ? { v: run.A.v } : {}), birthMonth: run.month, responses: run.responses, timing: run.timing, adult };
    const btn = f.querySelector('button.big-btn'); btn.disabled = true; btn.textContent = 'Saving the report…';
    saveReport(rec).then(saved => { run = null; go(`#report/${saved.id}`); }); }
}
/** Save to the account; if that fails, keep it on this device and move it to the account next time. */
async function saveReport(rec) {
  if (acct.mode === 'account') {
    try { const { report } = await call('POST', 'api/skills/reports', rec); acct.reports.unshift(report); return report; }
    catch (e) { alert(`We couldn’t save this report to your account (${e.message}). It is kept on this device and will be moved to your account next time you open the studio.`); }
  }
  const all = load(KEY, []); all.unshift(rec); save(KEY, all.slice(0, 20)); acct.reports.unshift(rec); sortReports(); return rec;;
}

/* ---------- reports ---------- */
const assessmentOf = rec => buildAssessment({ subject: rec.subject, year: rec.year, seed: rec.seed, standard: rec.standard, v: rec.v || 1 });
const rebuild = rec => analyse({ assessment: assessmentOf(rec), responses: rec.responses, timing: rec.timing, birthMonth: rec.birthMonth, adult: rec.adult });
function reportsView() {
  const all = sortReports();
  frame('Parent reports', `<p class="sk-eyebrow">Family workspace</p><h1 class="sk-h1">Parent reports</h1><p class="muted">${acct.mode === 'preview' ? '<b>Preview:</b> there is no KitePrep server here, so completed checks are kept in this browser only. On the live site they are saved to the parent’s account.' : acct.mode === 'account' ? 'Completed checks are saved to your KitePrep account, so you can open them on any device.' : 'Finished checks are kept in this browser until you log in. Log in to save them to your account.'}</p>
    ${acct.mode === 'signedout' || acct.mode === 'error' ? saveCard(all.length ? 'Save these reports to your account' : 'Log in to see your saved reports', all.length ? 'The reports below are only in this browser for now. Log in, or join the Kite Club for free, and they’ll be saved to your account so you can open them on any device.' : 'Reports are saved to your parent account. Log in to see them.') : ''}
    ${all.length ? `<div class="sk-list">${all.map(r => { let a; try { a = rebuild(r); } catch { return ''; } return `<article class="card sk-item"><div><h3>${esc(r.name || 'Your child')} · ${a.sats ? `KS2 SATs standard check, Year ${r.year}: ${SUBJECTS[r.subject].name}` : `${SUBJECTS[r.subject].name}, starting Year ${r.year}`}</h3><p class="muted">${new Date(r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · ${a.correct} of ${a.total} correct${a.sats ? ` · estimated ${a.sats.map(x => `${x.key === 'gps' ? 'GPS' : x.name} ${rangeText(x)}`).join(', ')}` : ''}</p></div>${a.sats ? '<span class="sk-band b-good">Snapshot</span>' : `<span class="sk-band b-${a.band.key}">${a.band.name}</span>`}${unsaved(r) ? '<span class="sk-unsaved">Not saved yet</span>' : ''}<div class="sk-item-a"><a class="btn primary sm" href="#report/${r.id}">Open</a><button class="btn ghost sm" data-del="${r.id}">Delete</button></div></article>`; }).join('')}</div>`
    : `<section class="card sk-panel"><h2>Your first report</h2><p>Complete a maths or English check to see the skill breakdown, answers and a two-week plan here.</p><a class="btn primary" href="#">Choose an assessment</a></section>`}`, 'reports');
  view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    const rid = b.dataset.del, remote = acct.mode === 'account' && rid.startsWith('sr_');
    if (!confirm(remote ? 'Delete this report from your account? This can’t be undone.' : 'Delete this report from this device?')) return;
    if (remote) { try { await call('DELETE', `api/skills/reports/${encodeURIComponent(rid)}`); } catch (e) { return alert(e.message); } }
    else save(KEY, load(KEY, []).filter(r => r.id !== rid));
    acct.reports = acct.reports.filter(r => r.id !== rid); reportsView(); });
}
const TYPE = { unreached: ['Not reached', 'These questions weren’t reached (time ran out, or the check was ended early), so this check can’t tell whether the skill is secure. Try this section again.'], speed: ['Needs more speed', 'Some questions were not reached in time. Practise for fluency.'], accuracy: ['Careless slips', 'The method is there, but small slips cost marks. Practise checking.'], understanding: ['Needs teaching or revisiting', 'Errors suggest the method or idea is not secure yet. Go back to the basics of this skill.'] };
const ADULT = { fingers: 'Counted on fingers or wrote working for simple facts: recall is not yet automatic, even where answers were right.', rushed: 'Rushed and made quick slips: practise slowing down to check.', worried: 'Seemed worried by the timer: keep practice short and relaxed, and celebrate personal bests.',
  skipped: 'Skipped or changed words when reading aloud: practise reading aloud daily, following with a finger if it helps.', paused: 'Paused often or sounded out many words: reading fluency needs building, which also speeds up comprehension.', corrected: 'Self-corrected when reading aloud: a good sign of reading for meaning.', expression: 'Read smoothly and with expression: a real strength.' };
function reportView(id) {
  const rec = acct.reports.find(r => r.id === id); if (!rec) return go('#reports');
  const a = rebuild(rec), who = esc(rec.name || 'Your child'), subj = SUBJECTS[a.subject].name;
  const pos = Math.max(1, Math.min(99, a.adjusted));
  const skillRow = k => `<li><span>${esc(k.name)}${k.chTotal ? ` <small class="muted">⭐ ${k.chCorrect}/${k.chTotal} challenge</small>` : ''}</span><span class="sk-mini"><i style="width:${k.pct}%"></i></span><b>${k.correct}/${k.total}</b></li>`;
  frame('Parent report', `
    <div class="sk-rep">
    <div class="sk-rep-h"><div class="sk-av">${tutorSVG(rec.tutor || 'pip', 'mini')}</div><div><p class="sk-eyebrow">${a.sats ? 'KS2 SATs standard check' : 'Foundation skills report'}</p><h1 class="sk-h1">${who}: ${subj}, ${a.sats ? `KS2 standard, Year ${a.year}` : `starting Year ${a.year}`}</h1><p class="muted">${new Date(rec.at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <div class="sk-rep-a no-print"><button class="btn primary" data-print>Print / save as PDF</button><a class="btn ghost" href="#start/${a.sats ? 'sats-' : ''}${a.subject}">New ${a.sats ? 'SATs ' : ''}${subj === 'English' ? subj : subj.toLowerCase()} check</a></div></div>

    ${Object.values(rec.timing || {}).some(x => x?.ended) ? '<section class="card sk-panel sk-ended"><h2>⏹ This check was ended early</h2><p>Only the questions reached before it was stopped show what your child can do. Questions that weren’t reached are marked “not reached”, so the overall score will be lower than for a full check. For a fair picture, take a new check when there’s time to finish it.</p></section>' : ''}
    ${unsaved(rec) ? saveCard('Save this report', 'This report is only in this browser at the moment. Log in, or join the Kite Club for free, to save it to your account so you can open it on any device and compare it with later checks.') : ''}
    ${a.sats ? satsBlock(rec, a, who) : `<section class="card sk-score"><div class="sk-big"><span>Adjusted score</span><b>${a.adjusted}%</b><span class="sk-band b-${a.band.key}">${a.band.name}</span><span class="muted small">Likely range ${a.range[0]}–${a.range[1]}%</span></div>
      <div class="sk-score-t"><p><b>${a.correct} of ${a.total}</b> correct (raw score ${a.raw}%). ${a.birthMonth ? `Born in ${MONTHS[a.birthMonth - 1]}: ${a.adjustment > 0 ? `+${a.adjustment}` : a.adjustment} points for age, so the adjusted score is ${a.adjusted}%.` : 'No birth month given, so no age adjustment was made.'}</p>
        <div class="sk-scale" aria-hidden="true">${[...BANDS].reverse().map((b, i, arr) => `<span class="b-${b.key}" style="flex:${(arr[i + 1]?.min ?? 100) - b.min}"><em>${b.name}</em><small>${b.min}${arr[i + 1] ? `–${arr[i + 1].min - 1}` : '+'}%</small></span>`).join('')}<i style="left:${pos}%"></i></div>
        <p>${a.band.text}</p></div></section>`}

    <section class="card sk-panel"><h2>Section by section</h2><div class="scrollx"><table class="ptable sk-sec"><thead><tr><th>Section</th><th>Score</th><th>Accuracy when answered</th><th>Time</th></tr></thead><tbody>${a.sections.map(s => `<tr><td>${esc(s.title)}</td><td><span class="sk-mini"><i style="width:${s.pct}%"></i></span> ${s.correct}/${s.total}</td><td>${s.attempted ? `${s.accuracy}% of ${s.attempted}` : 'none answered'}</td><td>${s.timedOut ? `Ran out of time${s.blank ? ` (${s.blank} not reached)` : ''}` : `Finished in ${clock(s.used)} of ${clock(s.seconds)}`}</td></tr>`).join('')}</tbody></table></div></section>

    <div class="sk-two">
      <section class="card sk-panel"><h2>💪 Strengths already in place</h2>${a.challenge ? '<p class="muted small">A skill counts as a strength only when its ⭐ challenge questions were right too, not just the easier ones.</p>' : ''}${a.strengths.length ? `<ul class="sk-skills">${a.strengths.map(skillRow).join('')}</ul>` : `<p class="muted">${a.challenge ? 'No skill reached 80% with the challenge questions right as well yet.' : 'No skill reached 80% yet.'} That’s fine at this stage: the plan below builds on what is there.</p>`}
        ${a.depth?.length ? `<h3>Basics secure, ready to go deeper</h3><p class="muted small">The everyday questions were right, but the challenge questions weren’t yet. The plan includes work on these.</p><ul class="sk-skills">${a.depth.map(skillRow).join('')}</ul>` : ''}
        ${a.nearly.length ? `<h3>Nearly there</h3><ul class="sk-skills">${a.nearly.map(skillRow).join('')}</ul>` : ''}</section>
      <section class="card sk-panel"><h2>🎯 Knowledge gaps</h2>${a.gaps.length ? a.gaps.slice(0, 4).map(g => `<div class="sk-gap"><div class="sk-gap-h"><h3>${esc(g.name)}</h3><b>${g.correct}/${g.total}</b><span class="sk-type t-${g.type}">${TYPE[g.type][0]}</span></div><p>${TYPE[g.type][1]} ${esc(g.why)}</p>${g.detail ? `<p class="muted small">${esc(g.detail)}</p>` : ''}<p class="small"><b>Try:</b> ${esc(g.practice[0])}</p></div>`).join('') + (a.gaps.length > 4 ? `<h3>Also worth practising</h3><p class="muted small">Start with the four above. These come next.</p><ul class="sk-skills">${a.gaps.slice(4).map(g => `<li><span>${esc(g.name)} <small class="sk-type t-${g.type}">${TYPE[g.type][0]}</small></span><span class="sk-mini"><i style="width:${g.pct}%"></i></span><b>${g.correct}/${g.total}</b></li>`).join('')}</ul>` : '') : '<p>No clear gaps in this check. Keep skills sharp and move on to more challenging practice.</p>'}</section>
    </div>

    ${a.insights.length || rec.adult ? `<section class="card sk-panel"><h2>What we noticed</h2><ul class="sk-notes">${a.insights.map(t => `<li>${t}</li>`).join('')}${[...(rec.adult?.obs || []), ...(rec.adult?.read || [])].map(k => `<li>${esc(ADULT[k] || '')}</li>`).join('')}</ul>
      ${rec.adult?.writing ? `<h3>Writing sample</h3><blockquote class="sk-writing">${esc(rec.adult.writing).replace(/\n/g, '<br>')}</blockquote><p class="small">${rec.adult.wr?.length ? `Ticked: ${rec.adult.wr.map(k => ({ capitals: 'capital letters and full stops', order: 'ideas in order', spelling: 'common words spelled correctly', joining: 'ideas joined with conjunctions', speech: 'speech punctuated' }[k])).join(', ')}.` : 'Nothing ticked yet: read it together and look for capital letters, full stops and the order of ideas.'} ${(rec.adult.wr?.length || 0) < (a.year >= 5 ? 3 : 2) ? 'Writing is worth regular short practice: one good paragraph a week, checked together.' : 'A good foundation for longer writing.'}</p>` : ''}</section>` : ''}

    ${coverageBlock(a)}
    <section class="card sk-panel"><h2>Next steps: a two-week plan</h2><p>About ${Math.min(...a.plan.days.map(d => d.minutes))} to ${Math.max(...a.plan.days.map(d => d.minutes))} minutes a day, five days a week. The main focus is <b>${a.plan.focus.map(k => esc(SKILLS[k].name)).join(', ')}</b>${a.plan.keep?.length ? `, and every other skill tested has short “keep it strong” activities too, so strong areas stay strong and keep growing` : ''}.</p>
      <div class="sk-plan">${[1, 2].map(w => `<div><h3>Week ${w}</h3><ol>${a.plan.days.filter(d => d.week === w).map(d => `<li><b>Day ${d.day}: ${esc(d.title)}</b><ul>${d.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul></li>`).join('')}</ol></div>`).join('')}</div>
      <p class="muted small">${esc(a.plan.recheck)} Children who want more can use KitePrep’s <a href="try.html">free practice</a> and <a href="try.html#papers">practice papers</a>.</p></section>

    <section class="card sk-panel"><h2>Every answer</h2>${run_answers(a, rec)}</section>
    <p class="muted small sk-fine">${a.sats ? `This KS2 SATs standard check was written by KitePrep. It is not an official test and is not linked to the Standards and Testing Agency. The scaled-score range is an estimate from a short check, using published conversion tables from past years; it is not a SATs result and does not predict one. Writing is assessed by teachers and is not included. Mark scheme: blank answers count as not correct; spellings must be exact; fractions are accepted in any equivalent form.` : `This check is a guide to strengths and gaps at the start of Year ${a.year}, written by KitePrep. It is not a standardised test and does not predict an 11+ result: children who strengthen their core skills can improve a great deal. The score bands are KitePrep’s own guide, and the age adjustment is a simple allowance for birth month. Mark scheme: blank answers count as not correct; spellings must be exact.`}</p>
    </div>`, 'reports');
  view.querySelector('[data-print]').onclick = () => { view.querySelectorAll('details').forEach(d => d.open = true); window.print(); };
}
/* Every skill the check tested, where it stands, and where it is in the plan: nothing is left out because it went well. */
const STAND = { gap: ['Needs work', 'first'], depth: ['Basics secure, go deeper', 'building'], nearly: ['Nearly there', 'good'], strong: ['Strong', 'secure'], ok: ['Looks good (few questions)', 'secure'] };
const ROLE = { focus: 'Main focus', practise: 'Practise', keep: 'Keep it strong', deeper: 'Go deeper' };
function coverageBlock(a) {
  const cov = a.plan.coverage; if (!cov) return '';
  const order = { gap: 0, depth: 1, nearly: 2, ok: 3, strong: 4 };
  const rows = [...a.skills].sort((x, y) => order[x.status] - order[y.status] || x.pct - y.pct);
  return `<section class="card sk-panel"><h2>Every skill tested</h2><p class="muted small">All of these are in the two-week plan: gaps get the most time, and strong skills get short “keep it strong” activities that go a step deeper, so they aren’t forgotten.</p>
    <div class="scrollx"><table class="ptable sk-cov"><thead><tr><th>Skill</th><th>Score</th><th>Where it stands</th><th>In the plan</th></tr></thead><tbody>${rows.map(k => { const c = cov[k.key], st = STAND[k.status] || STAND.ok;
      return `<tr><td>${esc(k.name)}</td><td>${k.correct}/${k.total}${k.chTotal ? ` <small class="muted">(⭐ ${k.chCorrect}/${k.chTotal})</small>` : ''}</td><td><span class="sk-band b-${st[1]}">${st[0]}</span></td><td>${c ? `${ROLE[c.role === 'focus' ? 'focus' : k.status === 'depth' ? 'deeper' : c.role]}${c.days.length ? `: day${c.days.length > 1 ? 's' : ''} ${c.days.join(', ')}` : ''}` : 'Review day'}</td></tr>`; }).join('')}</tbody></table></div></section>`;
}
/* ---------- KS2 SATs standard: estimated scaled scores, always shown as a snapshot ---------- */
const rangeText = x => x.lo === x.hi ? scaledLabel(x.lo) : x.hi < 80 ? 'below 80' : `${scaledLabel(x.lo)} to ${scaledLabel(x.hi)}`;
const scalePos = v => ((Math.max(79.5, Math.min(120, v)) - 79.5) / 40.5) * 100;
function satsBlock(rec, a, who) {
  const mine = acct.reports.filter(r => isSats(r) && r.subject === rec.subject && r.at <= rec.at && (rec.childId ? r.childId === rec.childId : !r.childId && (r.name || '') === (rec.name || ''))).sort((x, y) => x.at - y.at);
  const hist = mine.map(r => { try { return { r, s: rebuild(r).sats }; } catch { return null; } }).filter(Boolean);
  const area = x => { const o = SATS_OUTCOMES[x.outcome], lo = scalePos(x.lo), hi = scalePos(x.hi);
    return `<div class="sk-sats"><div class="sk-sats-h"><h3>${esc(x.name)}</h3><span class="sk-band b-${o.colour === 'warn' ? 'building' : o.colour === 'brand' ? 'good' : 'secure'}">${o.name}</span></div>
      <p class="sk-sats-n">Likely range <b>${rangeText(x)}</b> <span class="muted">· best single estimate ${scaledLabel(x.est)}</span></p>
      <div class="sk-sscale" role="img" aria-label="Likely range ${rangeText(x)} on the SATs scale from 80 to 120. 100 meets the expected standard."><span class="sk-sr" style="left:${lo}%;width:${Math.max(1.5, hi - lo)}%"></span><span class="sk-se" style="left:${scalePos(x.est)}%"></span><span class="sk-sm" style="left:${scalePos(100)}%"></span><span class="sk-sm hi" style="left:${scalePos(110)}%"></span></div>
      <div class="sk-sscale-l" aria-hidden="true"><span style="left:0">80</span><span style="left:${scalePos(100)}%">100 · expected standard</span><span style="left:${scalePos(110)}%">110</span><span style="left:100%">120</span></div>
      <p>${o.text}</p><p class="muted small">From ${x.questions} questions (${x.sections.map(esc).join(' and ')}): ${x.pct}% of the marks, with each section weighted as in the real tests.${x.ended ? ' This check was ended early, so the estimate is lower than it would be for a finished check.' : ''}</p></div>`; };
  return `<section class="card sk-panel sk-snapshot"><h2>📸 A snapshot, not a final level</h2>
      <p><b>This is just a snapshot from a short assessment.</b> The information from this check is not enough to make a definite conclusion about ${who}’s actual level. It will be developed over time: as more checks are taken, there will be enough information to determine their level with more confidence.</p>
      <p class="muted small">The real KS2 tests are taken in May of Year 6 and are much longer (maths is three papers, reading is one hour). One short check can be affected by a good or bad day, by which questions came up, and by timing.</p></section>
    <section class="card sk-panel"><h2>${a.year === 6 ? 'Estimated SATs scaled scores' : `On the SATs scale: Year ${a.year} standard`}</h2><p class="muted">KS2 results are reported as scaled scores from 80 to 120. A score of 100 or more meets the expected standard. Because this check is short, we show a likely range, not a single score.</p>
      ${a.year < 6 ? `<p class="sk-satsnote">There are no official tests in Year ${a.year}, so these are not scaled scores. The questions are at the standard expected by the end of Year ${a.year}, and we show the result on the same scale as the Year 6 tests. Around 100 or above suggests ${who} is on track for the expected standard at this stage.</p>` : ''}${a.sats.map(area).join('')}
      <details class="sk-how"><summary>How the estimate works</summary><p>Each section is weighted by the marks it carries in the real tests (maths: arithmetic 40 and reasoning 70 of 110 marks; grammar, punctuation and spelling: grammar and punctuation 50 and spelling 20 of 70; reading: 50). The weighted percentage is converted to the SATs scale using the average of the Standards and Testing Agency’s published scaled score conversion tables for 2024, 2025 and 2026. In those years, meeting the expected standard (100) needed 25 to 28 of 50 reading marks, 34 or 35 of 70 grammar, punctuation and spelling marks, and 54 to 58 of 110 maths marks. The tables change every year to keep the standard the same when tests differ in difficulty. The range is about one margin of error either side of the estimate, and is wider when there are fewer questions.</p>
      <p class="small">Read more: <a href="https://www.gov.uk/guidance/understanding-scaled-scores-at-key-stage-2" target="_blank" rel="noopener">Understanding scaled scores at key stage 2 (GOV.UK)</a>.</p></details></section>
    <section class="card sk-panel"><h2>Building the picture over time</h2>${hist.length > 1 ? `<p>${hist.length} SATs ${SUBJECTS[rec.subject].name === 'English' ? 'English' : 'maths'} checks are saved for ${who} up to this one. ${hist.length >= 3 ? 'Look at the pattern across them rather than any single result.' : 'A third check, a few weeks from now, will make the pattern clearer.'}</p>
      <div class="scrollx"><table class="ptable"><thead><tr><th>Date</th><th>Standard</th>${hist[0].s.map(x => `<th>${esc(x.name)}</th>`).join('')}</tr></thead><tbody>${hist.map(h => `<tr${h.r.id === rec.id ? ' class="sk-this"' : ''}><td>${new Date(h.r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}${h.r.id === rec.id ? ' (this check)' : ''}</td><td>Year ${h.r.year}</td>${h.s.map(x => `<td>${rangeText(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : `<p>This is the first SATs ${SUBJECTS[rec.subject].name === 'English' ? 'English' : 'maths'} check saved for ${who}. Each new check, a few weeks apart, adds more information. Over several checks, the pattern gives a much more reliable picture of their level than any one result.</p>`}</section>`;
}
function run_answers(a, rec) {
  const A = assessmentOf(rec);
  return A.sections.map(s => { const m = s.questions.map(q => a.marked[q.id]); const c = m.filter(x => x.status === 'correct').length;
    return `<details class="sk-ans"><summary><b>${esc(s.title)}</b> <span class="muted">${c} of ${s.questions.length} correct</span></summary><ol>${s.questions.map(q => { const r = a.marked[q.id];
      return `<li class="st-${r.status}"><span class="sk-st">${r.status === 'correct' ? '✔' : r.status === 'blank' ? '–' : '✖'}</span><div><p>${q.challenge ? '<span class="sk-chal">⭐ Challenge</span> ' : ''}${esc(q.kind === 'spell' ? `Spell: “${q.sentence}”` : q.prompt).replace(/\n/g, '<br>')}</p><p class="small"><b>Answer given:</b> ${r.given ? esc(r.given) : '<i>left blank</i>'}${r.status !== 'correct' ? ` · <b>Correct answer:</b> ${esc(q.answer)}` : ''}</p>${r.status !== 'correct' ? `<p class="small muted">${esc(q.explain)}</p>` : ''}</div></li>`; }).join('')}</ol></details>`; }).join('');
}

/* ---------- parent guide ---------- */
function guideView() {
  frame('Parent guide', `<p class="sk-eyebrow">Family workspace</p><h1 class="sk-h1">Parent guide</h1><p class="muted sk-lede">Set your child up in a quiet place. The programme handles the timing, marking and results.</p>
    <section class="card sk-panel"><h2>Before they begin</h2><ol><li>Choose the year your child is starting and one subject. Maths and English can be taken on different days.</li><li>Choose a tutor and test the spoken cues with the device volume on. The clock also shows each time cue on screen.</li><li>For maths, give your child scrap paper and a pencil. Let them work on their own, and leave a question blank if they’re stuck.</li></ol></section>
    <section class="card sk-panel"><h2>Read the results together</h2><p>Look at correct, incorrect and unanswered questions separately. Try a missed question again without a timer: a correct untimed answer suggests recall or pace needs practice. If the same mistake comes up again, use the worked explanation and practise the method. Small groups of mistakes give you clues about what to look at next.</p></section>
    <section class="card sk-panel"><h2>Keep a copy</h2><p>Reports are saved to your parent account, so you can open them on any device and compare checks over time. Select “Print / save as PDF” on a report for a paper or PDF copy to keep or share. You can delete a report at any time.</p></section>
    <section class="card sk-panel"><h2>How the timing works</h2><p>Each section has its own timer. <b>Once a section starts, its timer can’t be paused</b>, like in a real test, so get everything ready first: pencil and paper, a drink, a quiet room. Between sections the clock is stopped, so that is the time for a break. The tutor says when to start and when one minute is left. When time is up, the check moves on to the next section by itself. All the questions in a section are on one page, like a test paper, so children can work straight down without pressing Next. They can skip a question and come back to it, change any answer while the section’s time lasts, and finish early if they’re done.</p></section>
    <section class="card sk-panel"><h2>What the scores mean</h2><p>The <b>adjusted score</b> makes a small allowance for age: a child born in August is almost a year younger than one born the previous September, so we add up to 3 points for younger children and take off up to 3 for older ones. The bands are a guide to where to focus, not a prediction.</p>
      <div class="scrollx"><table class="ptable"><thead><tr><th>Adjusted score</th><th>Band</th><th>What it means</th></tr></thead><tbody>${BANDS.map((b, i) => `<tr><td>${b.min}${i ? `–${BANDS[i - 1].min - 1}` : '+'}%</td><td><span class="sk-band b-${b.key}">${b.name}</span></td><td>${b.text}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="card sk-panel"><h2>The KS2 SATs standard check</h2><p>This is a separate, shorter check for Years 3 to 6, at the standard expected by the end of the child’s school year. Maths has an arithmetic section and a reasoning section; English has reading, grammar and punctuation, and spelling, like the real KS2 tests. The report gives an estimated range on the SATs scale of 80 to 120, where 100 or more meets the expected standard. The estimate uses the Standards and Testing Agency’s published conversion tables from recent years. There are no official tests in Years 3 to 5, so for those years the same scale is used as a guide to whether a child is on track, not as a scaled score.</p>
      <p><b>It is a snapshot.</b> One short check is not enough information to make a definite conclusion about a child’s actual level. The picture builds over time: take a new check every few weeks and look at the pattern across the reports, not a single result. Writing is assessed by teachers in Year 6 and is not part of the estimate.</p></section>
    <section class="card sk-panel"><h2>Why Years 3 to 5?</h2><p>Most 11+ tests are sat in September of Year 6, so the useful time to find gaps is from the start of Year 3 to the start of Year 5. That leaves time to build strong foundations calmly, rather than cramming in the final weeks. The Year 3 check covers what children learn by the end of Year 2.</p></section>
    <section class="card sk-panel"><h2>Try again later</h2><p>Every check uses new questions, so repeating it in four to six weeks is a fair way to see progress.</p></section>`, 'guide');
}

// Load the account first (reports live there), then show the page.
view.innerHTML = '<p class="muted">Loading…</p>';
loadAccount().finally(route);
