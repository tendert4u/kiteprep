// Studywise app shell + router
import { esc } from './util.js';
import * as st from './store.js';
import { $, go, toast, modal, LOGO } from './ui.js';
import { kidHome, kidSubjects, kidTopic, kidHomework, kidMocks, kidRewards, kidCerts, kidWriting } from './kid.js';
import { parentHome, childReport, addChildPage, billing, enterAs } from './parent.js';

const app = $('#app');

function topbar() {
  const s = st.state().session; const f = st.family(); const c = st.activeChild();
  let right = '';
  if (c) right = `<span class="who"><span class="kav xs">${c.avatar}</span>${esc(c.name)}</span><span class="coinchip">🪙 ${c.coins}</span><button class="btn sm ghost" data-parent>👤 Parent</button>`;
  else if (s && f) right = `<div class="kidswitch">${st.kids().map(k => `<button class="kidbtn" data-kid="${k.id}" title="Open ${esc(k.name)}'s school"><span>${k.avatar}</span>${esc(k.name)}</button>`).join('')}</div><button class="btn sm ghost" data-logout>Log out</button>`;
  else right = `<a class="btn sm ghost" href="index.html">About</a>`;
  return `<header class="top"><div class="top-in"><a class="brand" href="${c ? '#/kid' : s ? '#/parent' : '#/'}">${LOGO}<span>Studywise</span></a><span class="mode">${c ? 'Pupil' : s ? 'Parent' : ''}</span><div class="top-r">${right}<button class="btn sm ghost theme" data-theme aria-label="Toggle dark mode">🌓</button></div></div></header>`;
}

function authPage(mode = 'login') {
  app.innerHTML = `${topbar()}<main class="wrap auth"><section class="auth-hero"><h1>Your child's online 11+ school</h1><p class="lede">English, maths, verbal and non-verbal reasoning, taught by Pip in short animated lessons. Daily timetable, homework diary, mock exams and certificates, plus a parent dashboard that shows exactly where your child stands.</p>
    <ul class="ticks"><li>Matched to Kent, Bucks, CSSE, Sutton SET, GL, ISEB & independent schools</li><li>Not chosen schools yet? The All-Rounder plan prepares for any 11+</li><li>7-day free trial · cancel in two clicks</li></ul>
    <button class="btn video" data-demo>✨ Explore the demo family</button></section>
    <section class="card auth-card"><div class="tabs small"><a href="#/login" class="${mode === 'login' ? 'on' : ''}">Log in</a><a href="#/signup" class="${mode === 'signup' ? 'on' : ''}">Start free trial</a></div>
    <form class="form" data-auth>${mode === 'signup' ? '<label>Your name<input name="name" autocomplete="name" required></label>' : ''}<label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" minlength="${mode === 'signup' ? 8 : 1}" required></label>
    ${mode === 'signup' ? '<label class="chk"><input type="checkbox" required> I agree to the terms and privacy policy. My child\'s data is never sold or shown to other families.</label>' : ''}<p class="err" hidden></p><button class="btn primary big-btn">${mode === 'signup' ? 'Create parent account' : 'Log in'}</button></form>
    <p class="muted sm">Children sign in through the parent account, with an optional PIN, so there are no child emails or passwords to remember.</p></section></main>`;
  bindTop();
  $('[data-demo]').onclick = async () => { await st.seedDemo(); toast('👋 Welcome to the demo family: Maya (Kent Test) and Leo (All-Rounder)'); go('#/parent'); };
  $('[data-auth]').onsubmit = async e => { e.preventDefault(); const d = new FormData(e.target); const err = $('.err', e.target);
    try { if (mode === 'signup') { await st.signup({ name: d.get('name'), email: d.get('email'), password: d.get('password') }); toast('🎉 Account created: now add your child'); go('#/parent/add'); } else { await st.login(d.get('email'), d.get('password')); go('#/parent'); } }
    catch (x) { err.hidden = false; err.textContent = x.message; } };
}

function bindTop() {
  const t = document.querySelector('[data-theme]'); if (t) t.onclick = () => { const r = document.documentElement; const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('studywise:theme', r.dataset.theme); } catch (e) { /* ignore */ } };
  const l = document.querySelector('[data-logout]'); if (l) l.onclick = () => { st.logout(); go('#/login'); };
  const p = document.querySelector('[data-parent]'); if (p) p.onclick = parentGate;
  document.querySelectorAll('[data-kid]').forEach(b => b.onclick = () => enterAs(b.dataset.kid));
}

// Parental gate: children can't wander into billing or settings.
function parentGate() {
  const m = modal(`<h2>👤 Grown-ups only</h2><p class="muted">Enter the parent account password to leave the pupil area.</p><form class="form" data-g><label>Password<input type="password" autocomplete="current-password" required></label><p class="err" hidden></p><button class="btn primary">Continue</button></form>`);
  m.el.querySelector('[data-g]').onsubmit = async e => { e.preventDefault();
    try { await st.login(st.me().email, m.el.querySelector('input').value); m.close(); go('#/parent'); }
    catch (x) { const er = m.el.querySelector('.err'); er.hidden = false; er.textContent = 'That password isn\'t right.'; } };
}

function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); const [a, b, c, d] = parts;
  // Leaving a page closes any open dialog or video and stops Pip talking.
  document.querySelectorAll('.modal, .vmodal').forEach(m => m.remove()); document.body.classList.remove('noscroll');
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const s = st.state().session; window.scrollTo(0, 0);
  if (!s || !st.family()) { return authPage(a === 'signup' ? 'signup' : 'login'); }
  const kid = st.activeChild();
  if (a === 'kid') {
    if (!kid) return go('#/parent');
    app.innerHTML = `${topbar()}<main class="wrap" id="main"></main>`; bindTop(); const m = $('#main');
    switch (b) {
      case 'subjects': return kidSubjects(m, kid, c);
      case 'topic': return kidTopic(m, kid, c);
      case 'homework': return kidHomework(m, kid, c);
      case 'mocks': return kidMocks(m, kid, c);
      case 'rewards': return kidRewards(m, kid);
      case 'certificates': return kidCerts(m, kid);
      case 'writing': return kidWriting(m, kid);
      default: return kidHome(m, kid);
    }
  }
  if (kid) return go('#/kid');
  app.innerHTML = `${topbar()}<main class="wrap" id="main"></main>`; bindTop(); const m = $('#main');
  if (a === 'parent' && b === 'child') return childReport(m, c, d || 'overview');
  if (a === 'parent' && b === 'add') return addChildPage(m);
  if (a === 'parent' && b === 'billing') return billing(m);
  if (location.hash !== '#/parent') history.replaceState(null, '', '#/parent');
  return parentHome(m);
}
try { const t = localStorage.getItem('studywise:theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* ignore */ }
window.addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
