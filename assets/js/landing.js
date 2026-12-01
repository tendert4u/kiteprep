// Marketing site: renders exams, syllabus, pricing and outcomes from the same data the app uses.
import { liveSocial } from './brand.js';
import { SYLLABUS } from './data/syllabus.js';
import { EXAMS, SUBJECTS, LEARNING_OUTCOMES, SCHOOLS, SCHOOL_NOTES, SCHOOLS_CHECKED } from './data/exams.js';
import { PLANS, SIBLING, ADDONS, PAY_METHODS, money, seedDemo, init } from './store.js';
import { lessonVideo, playVideo } from './tutor.js';
import { question, TOPICS } from './data/syllabus.js';
import { esc } from './util.js';

const $ = s => document.querySelector(s);
// Exam cards: tap one to see the schools that use that test; tap a school for its address and contact details in a small box.
const schoolsFor = id => id === 'universal' ? SCHOOLS.filter(x => x.phone) : SCHOOLS.filter(x => x.exam === id);
$('#exams').innerHTML = Object.entries(EXAMS).map(([id, e]) => { const list = schoolsFor(id).filter(x => x.phone); const n = list.length;
  return `<article class="card exam ${id === 'universal' ? 'feat' : ''}" data-exam="${id}"><button class="exam-toggle" aria-expanded="false" aria-controls="sch-${id}"><p class="eyebrow">${esc(e.type)}</p><h3>${esc(e.name)}</h3><p class="muted sm">${esc(e.board)}</p><p>${esc(e.summary)}</p><p class="tags">${e.subjects.map(s => `<span class="stag s-${s}">${SUBJECTS[s].icon} ${SUBJECTS[s].short}</span>`).join(' ')}</p>
    <span class="exam-more">${n ? `🏫 ${n} school${n > 1 ? 's' : ''} · tap to see them` : '🏫 Which schools? Tap to see'} <span class="chev" aria-hidden="true">▾</span></span></button>
    <div class="exam-schools" id="sch-${id}" hidden><p class="sm">${esc(SCHOOL_NOTES[id] || '')}</p>${n ? `<ul class="school-list">${list.map(x => `<li><button class="school-btn" data-school="${SCHOOLS.indexOf(x)}"><b>${esc(x.name)}</b><small>${esc(x.intake || '')}${x.intake ? ' · ' : ''}${esc(x.address.split(', ').slice(-2).join(', '))}</small><span aria-hidden="true">›</span></button></li>`).join('')}</ul>` : ''}</div></article>`; }).join('');
function schoolBox(x) {
  document.querySelector('.school-box')?.remove(); const prev = document.activeElement;
  const el = document.createElement('div'); el.className = 'school-box'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'sbox-h');
  const host = x.web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  el.innerHTML = `<div class="sbox"><button class="sbox-x" aria-label="Close">✕</button><p class="eyebrow">${esc(EXAMS[x.exam].name)} · ${esc(x.area)}</p><h3 id="sbox-h">${esc(x.name)}</h3>${x.intake ? `<p class="muted sm">${esc(x.intake)}' school (Years 7–11)</p>` : ''}
    <dl><dt>📍 Address</dt><dd>${esc(x.address)}<br><a class="link sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.name + ', ' + x.address)}" target="_blank" rel="noopener">Show on a map</a></dd>
    <dt>📞 Phone</dt><dd><a class="link" href="tel:${x.phone.replace(/\s/g, '')}">${esc(x.phone)}</a></dd>
    ${x.email ? `<dt>✉️ Email</dt><dd><a class="link" href="mailto:${esc(x.email)}">${esc(x.email)}</a></dd>` : ''}
    <dt>🌐 Website</dt><dd><a class="link" href="${esc(x.web)}" target="_blank" rel="noopener">${esc(host)}</a></dd></dl>
    <p class="muted sm">Details from the Department for Education's school register and the school's own website, checked ${SCHOOLS_CHECKED}. Admissions details change, so always check with the school.</p></div>`;
  const close = () => { el.remove(); document.removeEventListener('keydown', key); prev && prev.focus && prev.focus(); };
  const key = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('.sbox-x')) close(); });
  document.addEventListener('keydown', key); document.body.appendChild(el); el.querySelector('.sbox-x').focus();
}
$('#exams').addEventListener('click', e => {
  const sb = e.target.closest('[data-school]'); if (sb) return schoolBox(SCHOOLS[+sb.dataset.school]);
  const t = e.target.closest('.exam-toggle'); if (!t) return;
  const card = t.closest('.exam'); const panel = card.querySelector('.exam-schools'); const open = panel.hidden;
  panel.hidden = !open; t.setAttribute('aria-expanded', String(open)); card.classList.toggle('open', open);
});
$('#syllabus').innerHTML = Object.entries(SYLLABUS).map(([s, list]) => `<section class="card s-${s} syl"><h3>${SUBJECTS[s].icon} ${SUBJECTS[s].name} <small class="muted">${list.length} topics</small></h3><ul class="ticks sm">${list.map(t => `<li>${t.title}</li>`).join('')}</ul><button class="btn sm video" data-demo-video="${list[0].id}">▶ Watch a sample lesson</button></section>`).join('');
$('#outcomes').innerHTML = LEARNING_OUTCOMES.map(lo => `<div class="lo"><span class="lo-code">${lo.code}</span><div><b>${lo.title}</b><p class="muted">${lo.text}</p><ul class="ticks sm">${lo.measures.map(m => `<li>${m}</li>`).join('')}</ul></div></div>`).join('');
function pricing(cycle) {
  const per = cycle === 'yearly' ? 'year' : 'month';
  $('#plans').innerHTML = Object.entries(PLANS).map(([id, p]) => `<article class="card plan ${id === 'family' ? 'feat' : ''}">${id === 'family' ? '<span class="chip c-due">Best for siblings</span>' : ''}<h3>${p.name}</h3><div class="price">${money(p[cycle])}<small>/${per}</small>${cycle === 'yearly' ? `<em>${money(p.yearly / 12)}/mo · save ${money(p.monthly * 12 - p.yearly)}</em>` : ''}</div><p class="muted">${p.blurb}</p>
    <ul class="ticks sm"><li>${p.seats} child${p.seats > 1 ? 'ren' : ''} included</li>${id === 'family' ? `<li><b>Extra siblings ${money(SIBLING[cycle])}/${per} each</b> (up to ${SIBLING.max} children)</li>` : ''}<li>Full English, maths, VR & NVR syllabus</li><li>Animated lessons + explanation for every mistake</li><li>Daily timetable, homework with deadlines</li><li>Exam-specific mocks & certificates</li><li>Parent dashboard & cohort comparison</li><li>Rewards, badges & House Cup</li></ul><a class="btn primary big-btn" href="app.html#/signup">Start 3-day free trial</a></article>`).join('');
}
pricing('monthly');
document.querySelectorAll('input[name=lcycle]').forEach(i => i.onchange = () => pricing(i.value));
$('#addons').innerHTML = ADDONS.map(a => `<div class="addon static${a.ready ? '' : ' soon'}"><span><b>${a.name}</b> <em>${a.ready ? `${money(a.price)}${a.per === 'month' ? '/mo' : ' one-off'}` : 'Coming soon'}</em><small>${a.detail}</small></span></div>`).join('');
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
