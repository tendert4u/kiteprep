// KitePrep app shell + router
import { esc, capDaily } from './util.js';
import * as st from './store.js';
import { $, go, toast, modal, LOGO, tip, initTips } from './ui.js';
import * as X from './explain.js';
import { renderDetail } from './detail.js';
import { kidHome, kidSubjects, kidTopic, kidHomework, kidMocks, kidRewards, kidCerts, kidWriting, kidPath, kidDiagnostic, kidHouse, kidNav, startActivity, resumeWork } from './kid.js';
import { getResume } from './resume.js';
import { adminCheck, adminSignIn, adminSetPassword, adminNeedsServer, adminBar, adminSignOut } from './adminauth.js';
import { mountAsk } from './askhelp.js';
import { TOPICS } from './data/syllabus.js';
import { kidBoards, kidChallenge } from './boards.js';
import { adminPage } from './adminpage.js';
import { libraryPage } from './librarypage.js';
import { kidReading } from './reading.js';
import { kidTables } from './mtc.js';
import { mountWords, WORD_COINS, WORD_DAILY_COINS } from './vocab.js';
import { mountFractions, award, COINS, DAILY_COINS } from './fractions.js';
import { dayKey } from './learner.js';
import { videosPage } from './videos.js';
import { startStudyClock } from './studytime.js';
import { calendarPage } from './calendar.js';
import { guidesPage } from './parent-guides.js';
import { syllabusPage, lessonPage } from './syllabus-browser.js';
import { welcomePage } from './welcome.js';
import { syncFloatBoard } from './floatboard.js';
import { lessonVideo, playVideo } from './tutor.js';
import { question } from './data/syllabus.js';
import { videosPage as tutorVideos } from './videos.js';

/** Give a game's coins (already limited by capDaily) and tell the pupil; once the day's limit is used up, say so once. */
function gameCoins(kid, key, game, r, cap, reason = game) {
  if (r.coins) { st.earn(kid, r.coins, reason); toast(`🪙 +${r.coins} coin${r.coins > 1 ? 's' : ''}${r.capped ? `: that's today's ${cap}` : ''}`, 'gold'); }
  else if (!kid[key].told) { kid[key].told = true; toast(`You've earned today's ${cap} ${game} coins. Keep playing for practice; more coins tomorrow!`); }
  st.persist();
}
import { bandForYear } from './data/words.js';
import { parentHome, childReport, addChildPage, billing, enterAs, papersPage, nav as parentNav } from './parent.js';
import { forgotPage, resetPage, verifyPage, accountPage } from './account.js';

const app = $('#app');

function topbar() {
  const s = st.state().session; const f = st.family(); const c = st.activeChild();
  let right = '';
  if (c) right = `<span class="who"${tip(X.pupil(c), 'year', c.id)}><span class="kav xs">${c.avatar}</span>${esc(c.name)} <small class="yr">Year ${c.year}</small></span><span class="coinchip"${tip(X.coins(c), 'rewards', c.id)}>🪙 ${c.coins}</span>`;
  else if (s && f) right = `<div class="kidswitch">${st.kids().map(k => `<button class="kidbtn" data-kid="${k.id}" title="Open ${esc(k.name)}'s school"><span>${k.avatar}</span>${esc(k.name)}</button>`).join('')}</div><button class="btn sm ghost" data-logout>Log out</button>`;
  else right = `<a class="btn sm ghost" href="index.html">About</a>`;
  const view = c ? 'pupil' : location.hash.startsWith('#/tutor') ? 'tutor' : 'parent';
  const viewAs = s && f ? `<label class="viewas"><span>View as</span><select data-viewas aria-label="View as">${[['pupil', 'Pupil'], ['parent', 'Parent'], ['tutor', 'Tutor']].map(([k, l]) => `<option value="${k}"${view === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : '';
  return `<header class="top"><div class="top-in"><a class="brand" href="${c ? '#/kid' : s ? '#/parent' : 'index.html'}" title="${s ? 'My dashboard' : 'KitePrep home page'}">${LOGO}<span>KitePrep</span></a>${viewAs}<div class="top-r">${right}<button class="btn sm ghost theme" data-themetoggle aria-label="Switch between light and dark mode" title="Light / dark mode">🌓</button></div></div></header>`;
}

function authPage(mode = 'login') {
  app.innerHTML = `${topbar()}<main class="wrap auth"><section class="auth-hero"><h1>Your child's online 11+ school</h1><p class="lede">English, maths, verbal and non-verbal reasoning, taught by Pip in short animated lessons. Daily timetable, homework diary, mock exams and certificates, plus a parent dashboard that shows exactly where your child stands.</p>
    <ul class="ticks"><li>Matched to Kent, Bucks, CSSE, Sutton SET, GL, ISEB & independent schools</li><li>Not chosen schools yet? The All-Rounder plan prepares for any 11+</li><li>3-day free trial: 2 days of lessons, then a readiness test and report · cancel in two clicks</li></ul>
    <a class="btn video" href="#/welcome/demo" target="_blank" rel="noopener">✨ Explore the demo family</a></section>
    <section class="card auth-card"><div class="tabs small"><a href="#/login" class="${mode === 'login' ? 'on' : ''}">Log in</a><a href="#/welcome" target="_blank" rel="noopener">Start free trial ↗</a></div>
    <form class="form" data-auth>${mode === 'signup' ? '<label>Your name<input name="name" autocomplete="name" required></label>' : ''}<label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" minlength="${mode === 'signup' ? 8 : 1}" required></label>
    ${mode === 'signup' ? '<label class="chk"><input type="checkbox" required> I agree to the <a class="link" href="terms.html" target="_blank" rel="noopener">terms</a> and <a class="link" href="privacy.html" target="_blank" rel="noopener">privacy policy</a>. My child\'s data is never sold or shown to other families.</label>' : ''}<p class="err" hidden></p><button class="btn primary big-btn">${mode === 'signup' ? 'Create parent account' : 'Log in'}</button>${mode === 'login' ? '<p class="sm center"><a class="link" href="#/forgot">Forgotten your password?</a></p>' : ''}</form>
    <p class="muted sm">Children sign in through the parent account, with an optional PIN, so there are no child emails or passwords to remember.</p></section></main>`;
  bindTop();
  const dm = $('[data-demo]'); if (dm) dm.onclick = async e => { e.target.disabled = true; e.target.textContent = 'Loading the demo…'; try { await st.seedDemo(); } catch (x) { e.target.disabled = false; e.target.textContent = '✨ Explore the demo family'; return toast(x.message, 'bad'); } toast('👋 Welcome to the demo family: Maya (Kent Test) and Leo (All-Rounder)'); go('#/parent'); };
  $('[data-auth]').onsubmit = async e => { e.preventDefault(); const d = new FormData(e.target); const err = $('.err', e.target);
    try { if (mode === 'signup') { await st.signup({ name: d.get('name'), email: d.get('email'), password: d.get('password') }); if (backToStudio()) return; go('#/welcome'); } else { await st.login(d.get('email'), d.get('password')); if (backToStudio()) return; go('#/parent'); } }
    catch (x) { err.hidden = false; err.textContent = x.message; } };
}

/** Parents sent here from the Kite Club Studio go back to the check they were starting (same-site pages only). */
function backToStudio() {
  let to = null; try { to = sessionStorage.getItem('kp-after-login'); sessionStorage.removeItem('kp-after-login'); } catch (e) { /* ignore */ }
  if (!to || !/^skills\.html(#[A-Za-z0-9/_-]*)?$/.test(to)) return false;
  location.href = to; return true;
}
function bindTop() {
  const t = document.querySelector('button[data-themetoggle]'); if (t) t.onclick = () => { const r = document.documentElement; const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('studywise:theme', r.dataset.theme); } catch (e) { /* ignore */ } };
  const l = document.querySelector('[data-logout]'); if (l) l.onclick = async () => { await st.logout(); go('#/login'); };
  const p = document.querySelector('[data-parent]'); if (p) p.onclick = () => parentGate();
  const va = document.querySelector('[data-viewas]'); if (va) va.onchange = () => viewAs(va.value, va);
  document.querySelectorAll('[data-kid]').forEach(b => b.onclick = () => enterAs(b.dataset.kid));
}

/** Switch between the pupil, parent and tutor views. Leaving the pupil view always needs the parent password. */
function viewAs(to, sel) {
  const kid = st.activeChild(); const reset = () => { if (sel) sel.value = kid ? 'pupil' : location.hash.startsWith('#/tutor') ? 'tutor' : 'parent'; };
  if (kid) { if (to === 'pupil') return; reset(); return parentGate(to === 'tutor' ? '#/tutor' : '#/parent'); }
  if (to === 'parent') return go('#/parent'); if (to === 'tutor') return go('#/tutor');
  const kids = st.kids(); reset();
  if (kids.length === 1) return enterAs(kids[0].id);
  if (!kids.length) return go('#/parent/add');
  const m = modal(`<h2>Whose school?</h2><p class="muted">Choose a child to open their pupil view.</p><div class="kidpick">${kids.map(k => `<button class="btn" data-pick="${k.id}"><span class="kav xs">${k.avatar}</span> ${esc(k.name)}</button>`).join('')}</div>`);
  m.el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { m.close(); enterAs(b.dataset.pick); });
}
// Parental gate: children can't wander into billing or settings.
function parentGate(to = '#/parent') {
  const m = modal(`<h2>👤 Grown-ups only</h2><p class="muted">Enter the parent account password to leave the pupil area.</p><form class="form" data-g><label>Password<input type="password" autocomplete="current-password" required></label><p class="err" hidden></p><button class="btn primary">Continue</button></form>`);
  m.el.querySelector('[data-g]').onsubmit = async e => { e.preventDefault();
    try { await st.verifyParent(m.el.querySelector('input').value); st.exitChild(); m.close(); go(to); }
    catch (x) { const er = m.el.querySelector('.err'); er.hidden = false; er.textContent = 'That password isn\'t right.'; } };
}

const pickChild = id => (id && st.child(decodeURIComponent(id))) || st.kids()[0] || null;
/** Child chooser for grown-up pages that show one child at a time. */
const childTabs = (base, ch, tail = '') => st.kids().length > 1 ? `<div class="childtabs" role="tablist" aria-label="Choose a child">${st.kids().map(k => `<a role="tab" href="${base}/${k.id}${tail}" class="${k.id === ch.id ? 'on' : ''}" aria-selected="${k.id === ch.id}"><span class="kav xs">${k.avatar}</span>${esc(k.name)}</a>`).join('')}</div>` : '';
/** The tutor view's side menu. Tutor view uses the parent's login on this device: separate tutor logins aren't built yet. */
const tutorNav = (active, ch) => `<nav class="kidnav sidenav" aria-label="Tutor menu"><button class="navtoggle" type="button" aria-expanded="false">☰ Menu<span aria-hidden="true">▾</span></button><p class="navh">Teaching</p>${[['syllabus', '📚', 'Syllabus'], ['lessons', '🎬', 'Lessons']].map(([id, ic, l]) => `<a href="#/tutor/${ch.id}/${id}" class="${active === id ? 'on' : ''}"><span aria-hidden="true">${ic}</span>${l}</a>`).join('')}
  <p class="navh">${esc(ch.name)}</p><a href="#/parent/child/${ch.id}"><span aria-hidden="true">📊</span>Progress report</a><a href="#/parent/child/${ch.id}/homework"><span aria-hidden="true">📒</span>Homework</a><a href="#/parent/child/${ch.id}/mocks"><span aria-hidden="true">📝</span>Tests & mocks</a>
  </nav><p class="muted tutornote">Tutor view uses your login on this device. Separate tutor logins are coming soon.</p>`;
async function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?'); const params = new URLSearchParams(query);
  const parts = path.split('/').filter(Boolean); const [a, b, c, d] = parts;
  // Leaving a page closes any open dialog or video and stops Pip talking.
  document.querySelectorAll('.modal, .vmodal').forEach(m => m.remove()); document.body.classList.remove('noscroll');
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const s = st.state().session; window.scrollTo(0, 0);
  // Links from emails work whether or not someone is signed in.
  if (a === 'forgot' || a === 'reset' || a === 'verify') { app.innerHTML = `${topbar()}<main class="wrap auth-narrow" id="main"></main>`; bindTop(); const m = $('#main'); return a === 'forgot' ? forgotPage(m) : a === 'reset' ? resetPage(m, b) : verifyPage(m, b); }
  if (a === 'welcome') { if (st.activeChild()) return go('#/kid'); app.innerHTML = `${topbar()}<main class="wrap welcome" id="main"></main>`; bindTop(); return welcomePage($('#main'), { demo: b === 'demo' }); }
  // Admin has its own sign-in, separate from parent accounts (adminauth.js); a parent or pupil session never opens it.
  if (a === 'admin') {
    app.innerHTML = `<header class="top"><div class="top-in"><a class="brand" href="index.html" title="KitePrep home page">${LOGO}<span>KitePrep</span></a><span class="chip c-prog">Admin</span><div class="top-r"><button class="btn sm ghost theme" data-themetoggle aria-label="Switch between light and dark mode" title="Light / dark mode">🌓</button></div></div></header><main class="wrap" id="main"></main>`; bindTop(); const m = $('#main');
    document.title = 'Admin · KitePrep';
    // Without the server there is nothing to sign in to. The example dashboard only shows in a local copy or the Claude preview, never on a public web address.
    const previewHost = /^(localhost|127\.0\.0\.1|\[::1\])$|(^|\.)claudeusercontent\.com$|(^|\.)claude\.ai$/i.test(location.hostname) || location.protocol === 'file:';
    if (!st.serverMode()) return previewHost ? (b === 'library' ? libraryPage(m) : adminPage(m, b || '', c || null)) : adminNeedsServer(m);
    if (b === 'set') return adminSetPassword(m, c || '');
    if (!(await adminCheck())) return adminSignIn(m, { onIn: () => route() });
    m.insertAdjacentHTML('beforebegin', `<div class="wrap">${adminBar()}</div>`); document.querySelector('[data-adminout]').onclick = adminSignOut;
    return b === 'library' ? libraryPage(m) : adminPage(m, b || '', c || null);
  }
  if (!s || !st.family()) { return authPage(a === 'signup' ? 'signup' : 'login'); }
  const kid = st.activeChild();
  if (a === 'lesson') {
    const ch = st.child(decodeURIComponent(b || '')); const role = kid ? 'pupil' : 'parent';
    app.innerHTML = `${topbar()}<main class="wrap lessonwrap" id="main"></main>`; bindTop(); const m = $('#main');
    if (!ch || (kid && kid.id !== ch.id)) { m.innerHTML = '<section class="card"><h1>Lesson not available</h1><p class="muted">This lesson belongs to another child’s school.</p></section>'; return; }
    document.title = 'Lesson · KitePrep';
    return lessonPage(m, ch, decodeURIComponent(c || ''), { role, onWatch: tid => { const t = TOPICS[tid]; playVideo(lessonVideo(t, question(tid, 1)), { title: t.title }); }, onPractise: tid => go('#/kid/topic/' + tid) });
  }
  if (a === 'kid') {
    if (!kid) return go('#/parent');
    app.innerHTML = `${topbar()}<main class="wrap" id="main"></main>`; bindTop(); const m = $('#main');
    // Trial over and no plan yet: the pupil area is locked (their work is kept).
    if (st.family().access === false) { m.innerHTML = `<section class="card locked"><div class="lock-pip">🔒</div><h1>Your free trial has finished</h1><p>Well done for everything you learned, ${esc(kid.name)}! All your progress, coins and certificates are saved.</p><p class="muted">Ask a grown-up to choose a plan, and you can carry on with Pip straight away.</p><button class="btn primary" data-parent>👤 Grown-ups: choose a plan</button></section>`; bindTop(); return; }
    // Back after the window closed or the page reloaded: reopen unfinished work at the same question or scene (resume.js).
    if (!resumeChecked) { resumeChecked = true; const rs = getResume(kid); if (rs && !(rs.go.hash && rs.go.hash === location.hash)) return resumeWork(m, kid, rs); }
    switch (b) {
      case 'subjects': return syllabusPage(m, kid, { role: 'pupil', nav: kidNav('subjects'), subject: c, onContinue: (topic, kind) => startActivity(m, kid, { kind: ['learn', 'practice', 'check', 'review', 'stretch'].includes(kind) ? kind : 'practice', topic }) });
      case 'explain': await st.loadCohort(kid); return renderDetail(m, kid, parts.slice(2), { base: '#/kid' });
      case 'path': return kidPath(m, kid);
      case 'house': return kidHouse(m, kid);
      case 'diagnostic': return kidDiagnostic(m, kid, c);
      case 'topic': await st.loadCohort(kid); return kidTopic(m, kid, c);
      case 'homework': return kidHomework(m, kid, c, d, params);
      case 'mocks': await st.loadCohort(kid); return kidMocks(m, kid, c);
      case 'rewards': return kidRewards(m, kid);
      case 'certificates': return kidCerts(m, kid);
      case 'writing': return kidWriting(m, kid);
      case 'boards': return kidBoards(m, kid, kidNav('boards'), c ? decodeURIComponent(c) : null);
      case 'challenge': return kidChallenge(m, kid, kidNav('boards'), c);
      case 'reading': return kidReading(m, kid, kidNav('reading'), c || 'month', d ? decodeURIComponent(d) : null);
      case 'words': { m.innerHTML = `${kidNav('words')}<div class="page-h"><p class="eyebrow">Vocabulary</p><h1>🔤 Word games</h1><p class="muted">Learn new words, then use them. Words are chosen for Year ${kid.year}, and you can try harder ones too. Each word you get right earns coins: ${WORD_COINS.y34} for Years 3–4 words, ${WORD_COINS.y5} for Year 5, ${WORD_COINS.y6} for Year 6, up to ${WORD_DAILY_COINS} a day.</p></div><section class="card" data-vb></section>`;
        kid.words ||= {}; return mountWords(m.querySelector('[data-vb]'), { band: bandForYear(kid.year), bandPicker: true, boxes: () => kid.words, save: () => st.persist(), earn: (n, why) => gameCoins(kid, 'wordCoins', 'Word games', capDaily(kid.wordCoins ||= {}, dayKey(), n, WORD_DAILY_COINS), WORD_DAILY_COINS, `Word games: ${why}`) }); }
      case 'help': { const tp = c && TOPICS[c] && !TOPICS[c].writing ? c : null;
        m.innerHTML = `${kidNav('help')}<div class="page-h"><p class="eyebrow">Stuck on something?</p><h1>🙋 Ask a tutor</h1><p class="muted">Tell a tutor which topic is tricky and what's hard about it, and they'll help you with it. Amara does maths, Kai English, Aisha verbal reasoning and Rosa non-verbal reasoning. Pip can help with anything.</p></div><section class="card" data-ask></section>`;
        return mountAsk(m.querySelector('[data-ask]'), { c: kid, st, topicId: tp, start: a => { const root = m; startActivity(root, kid, a); } }); }
      case 'fractions': { m.innerHTML = `${kidNav('fractions')}<div class="page-h"><p class="eyebrow">Maths game</p><h1>🍕 Fraction Arcade</h1><p class="muted">Build, compare, match, add and place fractions. Pick a game and a level, or try the 60-second blitz. Each right answer earns coins: ${COINS.easy} on Easy, ${COINS.medium} on Medium, ${COINS.hard} on Hard, up to ${DAILY_COINS} a day.</p></div><section class="card" data-fa></section>`;
        return mountFractions(m.querySelector('[data-fa]'), { best: () => kid.fractionBest || 0, setBest: n => { kid.fractionBest = n; st.persist(); }, earn: diff => gameCoins(kid, 'faCoins', 'Fraction Arcade', award(kid.faCoins ||= {}, dayKey(), diff), DAILY_COINS) }); }
      case 'tables': return kidTables(m, kid, kidNav('tables'), c || null);
      case 'videos': return videosPage(m, { kid, nav: kidNav('videos') });
      default: return kidHome(m, kid);
    }
  }
  if (kid) return go('#/kid');
  app.innerHTML = `${topbar()}<main class="wrap" id="main"></main>`; bindTop(); const m = $('#main');
  if (a === 'parent' && b === 'child' && d === 'explain') { await st.loadCohort(st.child(c)); return renderDetail(m, st.child(c), parts.slice(4), { base: `#/parent/child/${c}`, parent: true }); }
  if (a === 'parent' && b === 'child') { await st.loadCohort(st.child(c)); return childReport(m, c, d || 'overview'); }
  if (a === 'parent' && b === 'syllabus') { const ch = pickChild(c); if (!ch) return go('#/parent/add'); return syllabusPage(m, ch, { role: 'parent', nav: parentNav('syllabus') + childTabs('#/parent/syllabus', ch) }); }
  if (a === 'tutor') { const ch = pickChild(b); if (!ch) return go('#/parent/add'); m.classList.add('withside');
    const tab = c || 'syllabus'; const nav = tutorNav(tab, ch);
    if (tab === 'lessons') return tutorVideos(m, { nav });
    return syllabusPage(m, ch, { role: 'tutor', nav: nav + childTabs('#/tutor', ch, '/syllabus') }); }
  if (a === 'parent' && b === 'add') return addChildPage(m);
  if (a === 'parent' && b === 'billing') return billing(m, params);
  if (a === 'parent' && b === 'papers') return papersPage(m);
  if (a === 'parent' && b === 'videos') return videosPage(m, { nav: parentNav('videos') });
  if (a === 'parent' && b === 'calendar') return calendarPage(m, c || null, parentNav('calendar'));
  if (a === 'parent' && b === 'guides') return guidesPage(m, c, parentNav('guides'));
  if (a === 'parent' && b === 'account') return accountPage(m);
  if (location.hash !== '#/parent') history.replaceState(null, '', '#/parent');
  await Promise.all(st.kids().map(k => st.loadCohort(k)));
  if (location.hash.replace(/\?.*/, '') !== '#/parent') return;
  return parentHome(m);
}
try { const t = localStorage.getItem('studywise:theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* ignore */ }
// Side menu: the phone Menu button
document.addEventListener('click', e => {
  const t = e.target.closest('.navtoggle'); if (t) { const n = t.closest('.sidenav'); n.classList.toggle('open'); t.setAttribute('aria-expanded', n.classList.contains('open')); return; }
});
// Background sync notices (server mode)
let lastSyncErr = 0;
window.addEventListener('studywise:sync', e => {
  const d = e.detail;
  if (d.type === 'rejected') toast(d.message, 'bad');
  if (d.type === 'signedout') { toast('Your session has ended. Please log in again.'); go('#/login'); }
  if (d.type === 'error' && Date.now() - lastSyncErr > 60e3) { lastSyncErr = Date.now(); toast(d.offline ? '📴 Offline: your work is saved and will sync later.' : 'Couldn\'t save to the server. Retrying…', 'bad'); }
});
initTips();
// Error monitoring: unexpected errors are sent to the server log (admins see them on the dashboard).
window.addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) st.reportError(e.message, e.error?.stack || `${e.filename}:${e.lineno}`); });
window.addEventListener('unhandledrejection', e => { const r = e.reason; if (r && !r.offline && !r.status) st.reportError(String(r.message || r), r.stack); });
// The floating whiteboard follows the page: shown for pupils, hidden for grown-ups and on pages with their own board.
let resumeChecked = false; // once per page load
const routeAndBoard = () => Promise.resolve(route()).finally(syncFloatBoard);
window.addEventListener('hashchange', routeAndBoard);
startStudyClock();
st.init().then(routeAndBoard).catch(e => { app.innerHTML = `<main class="wrap"><div class="card"><h2>KitePrep couldn't start</h2><p class="muted">${esc(e.message)}</p><a class="btn primary" href="app.html">Try again</a></div></main>`; });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
