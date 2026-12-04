// "Try KitePrep" page (try.html): real practice questions, a lesson from Pip and the word games, all matched to the
// year group the parent picks. No account; nothing is saved except flash-card boxes in this browser.
import { esc } from './util.js';
import { question, TOPICS } from './data/syllabus.js';
import { SUBJECTS } from './data/exams.js';
import { POOLS, START_LEVEL, nextLevel } from './freecheck.js';
import { askQuestion } from './quiz.js';
import { lessonVideo, playVideo, voicePicker } from './tutor.js';
import { mountWords } from './vocab.js';
import { mountFractions } from './fractions.js';
import { bandForYear } from './data/words.js';
import { init, seedDemo } from './store.js';

const $ = s => document.querySelector(s);
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
let year = ls.get('studywise:try-year') || 5;

function years() {
  $('[data-years]').innerHTML = `<span class="yr-l">My child is in</span>${[3, 4, 5, 6].map(y => `<button class="pill${y === year ? ' on' : ''}" data-y="${y}" aria-pressed="${y === year}">Year ${y}</button>`).join('')}`;
  document.querySelectorAll('[data-y]').forEach(b => b.onclick = () => { year = +b.dataset.y; ls.set('studywise:try-year', year); years(); practiceIntro(); lesson(); words(); });
}

/* ---------- practice ---------- */
function practiceIntro() {
  const host = $('[data-practice]');
  host.innerHTML = `<div class="subj-pick">${Object.keys(SUBJECTS).map(s => `<button class="subj-btn s-${s}" data-s="${s}"><span>${SUBJECTS[s].icon}</span><b>${esc(SUBJECTS[s].name)}</b><small>${POOLS[s][year].length} topics for Year ${year}</small></button>`).join('')}</div>`;
  host.querySelectorAll('[data-s]').forEach(b => b.onclick = () => practise(b.dataset.s));
}
async function practise(subject) {
  const host = $('[data-practice]'); const topics = POOLS[subject][year].slice().sort(() => Math.random() - 0.5); let lv = START_LEVEL[year], score = 0;
  for (let i = 0; i < 5; i++) {
    const t = topics[i % topics.length]; let q = null; for (let k = 0; k < 5 && !q; k++) { try { q = question(t, lv); } catch { q = null; } }
    if (!q) continue; const r = await askQuestion(host, q, { number: i + 1, total: 5, feedback: true }); if (r.correct) score++; lv = nextLevel(lv, r.correct);
  }
  host.innerHTML = `<div class="vg-end"><h3>${score} out of 5</h3><p>${score >= 4 ? 'Excellent work.' : score >= 2 ? 'A good start.' : 'These were tricky ones.'} In KitePrep, every topic starts with a short lesson, then practice adapts to your child, and the parent dashboard shows exactly which skills need work.</p>
    <div class="cta center"><button class="btn" data-more>Try another subject</button><a class="btn primary" href="skills.html">Take the 11+ Foundation Assessment Check</a></div></div>`;
  host.querySelector('[data-more]').onclick = practiceIntro; host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- a lesson from Pip ---------- */
function lesson() {
  const host = $('[data-lesson]'); const ids = [...new Set(Object.keys(SUBJECTS).flatMap(s => POOLS[s][year]))].filter(id => TOPICS[id] && !id.startsWith('n-'));
  host.innerHTML = `<div class="lesson-pick"><label>Choose a topic<select data-topic>${Object.keys(SUBJECTS).filter(s => s !== 'nvr').map(s => `<optgroup label="${esc(SUBJECTS[s].name)}">${ids.filter(id => TOPICS[id].subject === s).map(id => `<option value="${id}">${esc(TOPICS[id].title)}</option>`).join('')}</optgroup>`).join('')}</select></label><button class="btn primary" data-play>▶ Watch the lesson</button></div>
    <p class="muted sm">About 2 minutes. Your tutor explains the big ideas, works through an example step by step, then gives a top tip.</p><details class="vpick-d"><summary>Change the tutors' voice</summary><div data-vp></div></details>`;
  voicePicker(host.querySelector('[data-vp]'));
  host.querySelector('[data-play]').onclick = () => { const t = TOPICS[host.querySelector('[data-topic]').value]; let ex = null; try { ex = question(t.id, START_LEVEL[year]); } catch { ex = null; } playVideo(lessonVideo(t, ex), { title: t.title }); };
}

/* ---------- word games ---------- */
function words() {
  const boxes = ls.get('studywise:try-words') || {};
  mountWords($('[data-words]'), { band: bandForYear(year), boxes: () => boxes, save: () => ls.set('studywise:try-words', boxes) });
}

document.addEventListener('click', e => { const d = e.target.closest('[data-try-demo]'); if (d) { e.preventDefault(); init().then(seedDemo).then(() => { location.href = 'app.html#/parent'; }).catch(x => alert(x.message)); } });
/* ---------- Fraction Arcade (not tied to the year: it has its own levels) ---------- */
function fractions() { mountFractions($('[data-fractions]'), { best: () => ls.get('studywise:try-fractions-best') || 0, setBest: n => ls.set('studywise:try-fractions-best', n) }); }

years(); practiceIntro(); lesson(); words(); fractions();
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
