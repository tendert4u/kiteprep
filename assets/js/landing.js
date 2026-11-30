// Marketing site: renders exams, syllabus, pricing and outcomes from the same data the app uses.
import { liveSocial } from './brand.js';
import { SYLLABUS } from './data/syllabus.js';
import { EXAMS, SUBJECTS, LEARNING_OUTCOMES } from './data/exams.js';
import { PLANS, SIBLING, ADDONS, PAY_METHODS, money, seedDemo, init } from './store.js';
import { lessonVideo, playVideo } from './tutor.js';
import { question, TOPICS } from './data/syllabus.js';
import { esc } from './util.js';

const $ = s => document.querySelector(s);
$('#exams').innerHTML = Object.entries(EXAMS).map(([id, e]) => `<article class="card exam ${id === 'universal' ? 'feat' : ''}"><p class="eyebrow">${esc(e.type)}</p><h3>${esc(e.name)}</h3><p class="muted sm">${esc(e.board)}</p><p>${esc(e.summary)}</p><p class="tags">${e.subjects.map(s => `<span class="stag s-${s}">${SUBJECTS[s].icon} ${SUBJECTS[s].short}</span>`).join(' ')}</p></article>`).join('');
$('#syllabus').innerHTML = Object.entries(SYLLABUS).map(([s, list]) => `<section class="card s-${s} syl"><h3>${SUBJECTS[s].icon} ${SUBJECTS[s].name} <small class="muted">${list.length} topics</small></h3><ul class="ticks sm">${list.map(t => `<li>${t.title}</li>`).join('')}</ul><button class="btn sm video" data-demo-video="${list[0].id}">▶ Watch a sample lesson</button></section>`).join('');
$('#outcomes').innerHTML = LEARNING_OUTCOMES.map(lo => `<div class="lo"><span class="lo-code">${lo.code}</span><div><b>${lo.title}</b><p class="muted">${lo.text}</p><ul class="ticks sm">${lo.measures.map(m => `<li>${m}</li>`).join('')}</ul></div></div>`).join('');
function pricing(cycle) {
  const per = cycle === 'yearly' ? 'year' : 'month';
  $('#plans').innerHTML = Object.entries(PLANS).map(([id, p]) => `<article class="card plan ${id === 'family' ? 'feat' : ''}">${id === 'family' ? '<span class="chip c-due">Best for siblings</span>' : ''}<h3>${p.name}</h3><div class="price">${money(p[cycle])}<small>/${per}</small>${cycle === 'yearly' ? `<em>${money(p.yearly / 12)}/mo · save ${money(p.monthly * 12 - p.yearly)}</em>` : ''}</div><p class="muted">${p.blurb}</p>
    <ul class="ticks sm"><li>${p.seats} child${p.seats > 1 ? 'ren' : ''} included</li>${id === 'family' ? `<li><b>Extra siblings ${money(SIBLING[cycle])}/${per} each</b> (up to ${SIBLING.max} children)</li>` : ''}<li>Full English, maths, VR & NVR syllabus</li><li>Animated lessons + explanation for every mistake</li><li>Daily timetable, homework with deadlines</li><li>Exam-specific mocks & certificates</li><li>Parent dashboard & cohort comparison</li><li>Rewards, badges & House Cup</li></ul><a class="btn primary big-btn" href="app.html#/signup">Start 7-day free trial</a></article>`).join('');
}
pricing('monthly');
document.querySelectorAll('input[name=lcycle]').forEach(i => i.onchange = () => pricing(i.value));
$('#addons').innerHTML = ADDONS.map(a => `<div class="addon static"><span><b>${a.name}</b> <em>${money(a.price)}${a.per === 'month' ? '/mo' : ' one-off'}</em><small>${a.detail}</small></span></div>`).join('');
$('#paymethods').innerHTML = PAY_METHODS.map(p => `<span class="paychip">${p.name}</span>`).join('');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-demo-video]'); if (b) { const t = TOPICS[b.dataset.demoVideo]; const q = question(t.id, 1); q.visualHtml = q.visual || ''; if (q.pics) q.answerLabel = 'the figure shown'; playVideo(lessonVideo(t, q), { title: `${t.title} — sample lesson` }); }
  const d = e.target.closest('[data-try-demo]'); if (d) { e.preventDefault(); init().then(seedDemo).then(() => { location.href = 'app.html#/parent'; }).catch(x => alert(x.message)); }
});
const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
try { const t = localStorage.getItem('studywise:theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) { /* ignore */ }
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

// Social links appear in the footer once each account is live (assets/js/brand.js).
{ const el = document.querySelector('[data-social]'); const live = liveSocial(); if (el && live.length) { el.hidden = false; el.innerHTML = 'Follow us: ' + live.map(x => `<a class="link" href="${x.url}" rel="noopener" target="_blank">${x.name}</a>`).join(' · '); } }
