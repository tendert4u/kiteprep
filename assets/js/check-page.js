// Free readiness check page (check.html): setup → 12 adaptive questions → results with next steps, worked solutions
// and an optional "email me this report". Works without an account; nothing is saved unless the parent asks for the email.
import { esc } from './util.js';
import { question, TOPICS } from './data/syllabus.js';
import { EXAMS, SUBJECTS } from './data/exams.js';
import { planCheck, nextLevel, scoreCheck, nextSteps, START_LEVEL, EXAM_CHOICES } from './freecheck.js';
import { askQuestion, reviewHTML } from './quiz.js';
import * as api from './api.js';

const host = document.querySelector('#check-app'); const setup = host.querySelector('[data-setup]');
const state = { year: null, exam: 'universal' };
const BAR = { ahead: 'var(--good)', secure: 'var(--brand)', developing: 'var(--warn)', foundations: 'var(--bad)' };

function renderSetup() {
  setup.innerHTML = `<h2>Before you start</h2>
    <form class="form" data-start>
      <fieldset class="yr-pick" role="radiogroup" aria-label="Year group"><legend>Which year is your child in?</legend>${[3, 4, 5, 6].map(y => `<label><input type="radio" name="year" value="${y}" required${state.year === y ? ' checked' : ''}><span>Year ${y}</span></label>`).join('')}</fieldset>
      <label>Which test are they preparing for?<select name="exam">${EXAM_CHOICES.map(k => `<option value="${k}"${k === state.exam ? ' selected' : ''}>${k === 'universal' ? 'Not sure yet (all four subjects)' : esc(EXAMS[k].name)}</option>`).join('')}</select></label>
      <p class="err" hidden></p>
      <button class="btn primary big-btn">Start the check</button>
    </form>
    <div class="tool-tips"><h3>For the best result</h3><ul><li>Let your child answer on their own. Sit nearby, but please don't help: it's a snapshot of where they are, not a test to pass.</li><li>Paper and a pencil for working out are fine. No calculator.</li><li>Answers aren't marked until the end, just like a real test.</li></ul></div>`;
  const f = setup.querySelector('[data-start]');
  f.onsubmit = e => { e.preventDefault(); const d = new FormData(f); state.year = +d.get('year'); state.exam = d.get('exam');
    if (state.exam === 'sats' && state.year !== 6) { const er = f.querySelector('.err'); er.hidden = false; er.textContent = 'The SATs check is for Year 6. Choose Year 6, or a different test.'; return; }
    run(); };
}

async function run() {
  const plan = planCheck({ year: state.year, exam: state.exam }); const level = {}; const answers = [];
  host.querySelector('.tool-intro').hidden = true; setup.classList.add('running'); window.scrollTo({ top: 0, behavior: 'smooth' });
  for (const [i, it] of plan.items.entries()) {
    const lv = level[it.subject] ?? START_LEVEL[plan.year];
    let q = null; for (let k = 0; k < 5 && !q; k++) { try { q = question(it.topic, lv); } catch (e) { q = null; } }
    if (!q) continue;
    const r = await askQuestion(setup, q, { number: i + 1, total: plan.items.length, feedback: false, label: SUBJECTS[it.subject].name });
    answers.push({ ...it, level: lv, correct: r.correct, given: r.given, q }); level[it.subject] = nextLevel(lv, r.correct);
  }
  results(scoreCheck({ year: plan.year, exam: plan.exam, answers }), answers);
}

function results(r, answers) {
  setup.classList.remove('running'); const steps = nextSteps(r);
  const focus = [...new Set(r.subjects.flatMap(s => s.missed))].slice(0, 5);
  setup.innerHTML = `<div class="res">
    <p class="eyebrow">Year ${r.year} · ${r.exam === 'universal' ? 'All four subjects' : esc(r.examName)}</p>
    <h2>${r.overallLabel} for Year ${r.year}</h2>
    <p class="lede">Your child answered <b>${r.correct} of ${r.total}</b> questions correctly. Harder questions count for more, and every answer is compared with what's expected in Year ${r.year}.</p>
    <div class="res-subjects">${r.subjects.map(s => `<div class="res-sub s-${s.subject}"><div class="rs-h"><b>${esc(s.name)}</b><span class="chip">${esc(s.short)}</span></div><div class="rs-bar" role="img" aria-label="${esc(s.name)}: ${esc(s.label)}"><i style="width:${Math.min(100, Math.max(6, s.score / 1.3))}%;background:${BAR[s.band]}"></i></div><small class="muted">${s.correct} of ${s.total} correct · ${esc(s.label)}</small></div>`).join('')}</div>
    <div class="res-cols"><section><h3>What to do next</h3><ul class="g-list">${steps.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section><h3>Topics to work on</h3>${focus.length ? `<ul class="res-focus">${focus.map(t => `<li><b>${esc(TOPICS[t].title)}</b><span class="muted sm">${esc(TOPICS[t].lesson.tip)}</span></li>`).join('')}</ul>` : '<p>No gaps showed up in these questions. Well done! A longer check would look for the harder topics.</p>'}</section></div>
    <p class="g-note">This is a 12-question snapshot, so treat it as a guide rather than a verdict. The Studywise check-up in the free trial covers every topic, and the day-3 readiness report adds an estimated score range and a study plan.</p>
    <div class="res-actions"><a class="btn primary big" href="app.html#/signup">Start the 3-day free trial</a><button class="btn" data-again>Take the check again</button></div>
    <section class="card res-email" data-email><h3>📧 Email me this report</h3><p class="muted">We'll send the results, the topics to work on and the next steps to your inbox, so you have them to hand.</p>
      <form class="form" data-ef><label>Your email<input type="email" name="email" autocomplete="email" required></label>
        <label class="chk"><input type="checkbox" name="consent" required> Email me this report. <a class="link" href="privacy.html" target="_blank" rel="noopener">How we use your email</a></label>
        <label class="chk"><input type="checkbox" name="tips"> Also send me occasional 11+ tips and key-date reminders (you can unsubscribe at any time)</label>
        <p class="err" hidden></p><button class="btn primary">Send my report</button></form></section>
    <section class="res-review"><h3>Answers and worked solutions</h3>${reviewHTML(answers)}</section></div>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setup.querySelector('[data-again]').onclick = () => { host.querySelector('.tool-intro').hidden = false; renderSetup(); window.scrollTo({ top: 0 }); };
  const f = setup.querySelector('[data-ef]'); const err = f.querySelector('.err');
  f.onsubmit = async e => { e.preventDefault(); err.hidden = true; const d = new FormData(f); const b = f.querySelector('button'); b.disabled = true; b.textContent = 'Sending…';
    try {
      if (!(await api.probe())) throw new Error('Emailing reports isn\'t available in this preview. On the live site, the report arrives in a minute or two.');
      await api.call('POST', 'api/leads', { email: d.get('email'), consent: !!d.get('consent'), tips: !!d.get('tips'), result: { ...r, steps } });
      setup.querySelector('[data-email]').innerHTML = `<h3>📬 On its way</h3><p>We've emailed the report to <b>${esc(d.get('email'))}</b>. If it isn't there in a few minutes, check your spam folder.</p>`;
    } catch (x) { err.hidden = false; err.textContent = x.message; b.disabled = false; b.textContent = 'Send my report'; } };
}
renderSetup();
