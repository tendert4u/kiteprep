// The welcome page for new families (app.html#/welcome, opened in its own tab from "Start free trial" and the demo).
// Before registering: what the 3-day trial includes, plans, useful links, and the registration form.
// After registering: add a child, then choose the pupil, parent or tutor dashboard.
import * as st from './store.js';
import { $, go, toast } from './ui.js';
import { esc } from './util.js';
import { enterAs } from './parent.js';
import { DAY_PLAN, TRIAL_DAYS, trialInfo } from './trial.js';
import { PLANS, money } from './pricing.js';

const fmtDate = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const LINKS = [
  ['check.html', '🎯', 'Free readiness check', 'A short check of where your child is now, with a free report.'],
  ['try.html', '🎬', 'Try a lesson', 'Watch Pip teach a topic and try sample questions.'],
  ['guides/what-is-the-11-plus.html', '📘', 'What is the 11+?', 'A plain-English guide to the tests and how they work.'],
  ['guides/key-dates.html', '📅', 'Key dates', 'Registration deadlines, test days and results days.'],
  ['guides/help-at-home.html', '🏡', 'Helping at home', 'Simple ways to support your child each week.'],
  ['privacy.html', '🔒', 'Privacy', 'How we keep your child’s data safe. It is never sold.'],
  ['terms.html', '📄', 'Terms', 'Membership, the trial and cancelling.']
];
const INCLUDED = [['📚', 'All four 11+ subjects', 'English, maths, verbal and non-verbal reasoning, covering all 61 skills on the 11+ syllabus.'],
  ['🎬', 'Animated lessons', 'Pip and the tutor team teach each topic step by step, then your child practises.'],
  ['🗓️', 'A daily timetable', 'A plan built from your child’s check-up, so they always know what to do next.'],
  ['📝', 'Homework, tests and mocks', 'Weekly progress tests and timed mock exams in your exam’s style.'],
  ['📊', 'A parent dashboard', 'See exactly what your child has mastered and what needs more work.'],
  ['🏆', 'Rewards and certificates', 'Coins, house points and certificates that keep children motivated.']];

const steps = (done) => `<ol class="wsteps">${['Register', 'Add your child', 'Choose a dashboard'].map((s, i) => `<li class="${i < done ? 'done' : i === done ? 'now' : ''}"><b>${i < done ? '✓' : i + 1}</b>${s}</li>`).join('')}</ol>`;

function infoSections() {
  const plans = Object.values(PLANS).map(p => `<div class="wplan"><h3>${p.name}</h3><p class="price">${money(p.monthly)}<small>/month</small></p><p class="muted sm">or ${money(p.yearly)} a year · ${esc(p.blurb)}</p></div>`).join('');
  return `<section class="card"><h2>Your ${TRIAL_DAYS}-day free trial</h2><div class="wdays">${[1, 2, 3].map(d => `<div class="wday"><span class="wdn">Day ${d}</span><h3>${esc(DAY_PLAN[d].title.replace(/^Day \d: /, ''))}</h3><p class="muted sm">${esc(DAY_PLAN[d].parent)}</p></div>`).join('')}</div></section>
  <section class="card"><h2>What your child gets</h2><div class="wgrid">${INCLUDED.map(([ic, h, p]) => `<div class="witem"><span aria-hidden="true">${ic}</span><div><h3>${h}</h3><p class="muted sm">${p}</p></div></div>`).join('')}</div></section>
  <section class="card"><h2>Plans after the trial</h2><p class="muted">No card details are needed to start. Choose a plan whenever you’re ready. If you don’t, the pupil area locks when the trial ends and all your child’s work is kept.</p><div class="wplans">${plans}</div></section>
  <section class="card"><h2>Useful links</h2><div class="wlinks">${LINKS.map(([h, ic, t, p]) => `<a class="wlink" href="${h}" target="_blank" rel="noopener"><span aria-hidden="true">${ic}</span><span><b>${t}</b><small>${p}</small></span></a>`).join('')}</div></section>`;
}

export async function welcomePage(root, { demo = false } = {}) {
  document.title = 'Welcome · KitePrep';
  let s = st.state().session, f = st.family();
  if (demo && !(s && f)) { root.innerHTML = '<section class="card center"><h1>Loading the demo family…</h1></section>'; try { await st.seedDemo(); } catch (x) { toast(x.message, 'bad'); } s = st.state().session; f = st.family(); }
  // Not registered yet: the welcome, the information, and the registration form
  if (!(s && f)) {
    root.innerHTML = `<section class="whero"><p class="eyebrow">Welcome to KitePrep</p><h1>Start your ${TRIAL_DAYS}-day free trial</h1><p class="lede">Your child’s online 11+ school: short animated lessons, a daily timetable, homework, mock exams and a parent dashboard. Try everything free for ${TRIAL_DAYS} days.</p>${steps(0)}</section>
      <div class="wlayout"><div class="wmain">${infoSections()}</div>
      <aside class="card wreg" id="register"><h2>Register</h2><p class="muted sm">Create your parent account. Children sign in through it, so they don’t need their own email or password.</p>
        <form class="form" data-reg><label>Your name<input name="name" autocomplete="name" required></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
        <label class="chk"><input type="checkbox" required> I agree to the <a class="link" href="terms.html" target="_blank" rel="noopener">terms</a> and <a class="link" href="privacy.html" target="_blank" rel="noopener">privacy policy</a>.</label><p class="err" hidden></p><button class="btn primary big-btn">Start my free trial</button></form>
        <p class="sm center">Already registered? <a class="link" href="#/login">Log in</a></p><p class="sm center"><a class="link" href="#/welcome/demo">Or explore the demo family first</a></p></aside></div>`;
    root.querySelector('[data-reg]').onsubmit = async e => { e.preventDefault(); const d = new FormData(e.target); const err = $('.err', e.target);
      try { await st.signup({ name: d.get('name'), email: d.get('email'), password: d.get('password') }); toast('🎉 Welcome to KitePrep! Your trial has started'); welcomePage(root); } catch (x) { err.hidden = false; err.textContent = x.message; } };
    return;
  }
  // Registered: add a child, then choose where to go
  const kids = st.kids(); const t = trialInfo(f);
  const trialLine = t.inTrial ? `You’re on day ${t.day} of your ${TRIAL_DAYS}-day free trial. It ends at midnight on ${fmtDate(t.end - 1)}.` : st.isDemo() ? 'This is the demo family: Maya and Leo’s work is made-up example data.' : '';
  if (!kids.length) {
    root.innerHTML = `<section class="whero"><p class="eyebrow">Welcome${f.parentName ? ', ' + esc(f.parentName.split(' ')[0]) : ''}</p><h1>Next, add your child</h1><p class="lede">${trialLine} Tell us your child’s name, year group and target exam, and we’ll build their timetable.</p>${steps(1)}<button class="btn primary big" data-add>➕ Add your child</button></section><div class="wmain">${infoSections()}</div>`;
    root.querySelector('[data-add]').onclick = () => { try { sessionStorage.setItem('kp-after-add', 'welcome'); } catch (e) { /* ignore */ } go('#/parent/add'); };
    return;
  }
  root.innerHTML = `<section class="whero"><p class="eyebrow">Welcome${f.parentName ? ', ' + esc(f.parentName.split(' ')[0]) : ''}</p><h1>You’re all set. Where would you like to go?</h1><p class="lede">${trialLine}</p>${steps(2)}</section>
    <div class="wdoors">
      <section class="card wdoor"><span class="wdi" aria-hidden="true">🎒</span><h2>Pupil</h2><p class="muted">Your child’s school: today’s timetable, lessons with Pip, homework and rewards.</p><div class="wkids">${kids.map(k => `<button class="btn primary" data-pupil="${k.id}"><span class="kav xs">${k.avatar}</span> ${esc(k.name)}</button>`).join('')}</div></section>
      <section class="card wdoor"><span class="wdi" aria-hidden="true">👪</span><h2>Parent</h2><p class="muted">Progress reports, the syllabus checklist, homework, plans and settings.</p><button class="btn" data-door="#/parent">Open the parent dashboard</button></section>
      <section class="card wdoor"><span class="wdi" aria-hidden="true">🧑‍🏫</span><h2>Tutor</h2><p class="muted">Teach from the syllabus, tick off skills and use the lesson videos.</p><button class="btn" data-door="#/tutor">Open the tutor view</button><p class="muted sm">Uses your login on this device. Separate tutor logins are coming soon.</p></section>
    </div><p class="muted sm center">You can switch at any time with <b>View as</b> at the top of the page. Leaving the pupil view always asks for the parent password.</p>
    <details class="card wmore"><summary>Trial, plans and useful links</summary>${infoSections()}</details>`;
  root.querySelectorAll('[data-pupil]').forEach(b => b.onclick = () => enterAs(b.dataset.pupil));
  root.querySelectorAll('[data-door]').forEach(b => b.onclick = () => go(b.dataset.door));
}
