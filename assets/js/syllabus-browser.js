// The detailed 11+ syllabus (61 skills, data/checklist.js), for pupils, parents and tutors: search, browse by subject or
// all subjects, show completed / to complete / all, "pick up where you left off", and each skill's lesson opening in a
// new browser tab. Parents and tutors can tick a skill off; pupils see the same page without the tick boxes.
// A tick is the grown-up's record. KitePrep's own measure (from the child's answers) is shown beside it, and a skill
// also counts as complete when every KitePrep topic that teaches it is mastered.
import { esc } from './util.js';
import { TOPICS } from './data/syllabus.js';
import { SUBJECTS } from './data/exams.js';
import { CHECKLIST, CHECKLIST_ORDER, SKILLS, SKILL_COUNT } from './data/checklist.js';
import * as st from './store.js';
import { tutorSVG, tutorFor } from './tutor.js';
import { CREW } from './crew.js';
import { rel, toast, $, $$ } from './ui.js';

const KEY = 'kp-syl-filters';
export const lessonHref = (c, skillId) => `app.html#/lesson/${encodeURIComponent(c.id)}/${encodeURIComponent(skillId)}`;
const loadF = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saveF = f => { try { sessionStorage.setItem(KEY, JSON.stringify(f)); } catch { /* private mode */ } };
const who = subject => tutorFor({ subject });

/** How one skill stands for a child. */
export function skillState(c, id) {
  const k = SKILLS[id]; const signed = c.checklist?.[id] || null;
  const tops = k.topics.filter(t => TOPICS[t]);
  const mastered = tops.length > 0 && tops.every(t => st.L.stage(c, t).key === 'mastered');
  const answered = tops.reduce((n, t) => n + (c.progress?.[t]?.n || 0), 0);
  const ps = tops.map(t => c.model?.topics?.[t]).filter(m => m && m.n);
  let mastery = ps.length ? Math.round(ps.reduce((a, m) => a + m.p, 0) / ps.length * 100) : null;
  if (k.sub && tops[0]) { const sk = st.L.skills(c, tops[0]).find(s => s.sub === k.sub); if (sk?.p != null) mastery = Math.round(sk.p * 100); }
  const last = Math.max(0, ...tops.map(t => c.progress?.[t]?.last || 0)) || null;
  const stage = !tops.length ? { key: 'soon', label: 'Lesson coming soon', chip: 'c-new' } : mastered ? { key: 'mastered', label: 'Mastered', chip: 'c-good' } : answered ? st.L.stage(c, tops[0]) : { key: 'new', label: 'Not started', chip: 'c-new' };
  return { k, signed, mastered, done: !!signed || mastered, answered, mastery, last, stage, hasLesson: tops.length > 0 };
}
export const doneCount = c => Object.keys(SKILLS).filter(id => skillState(c, id).done).length;

/** Tick a skill off (or undo). by: 'parent' | 'tutor'. */
export function signOff(c, id, on, by = 'parent') {
  c.checklist ||= {};
  if (on) c.checklist[id] = { by, at: Date.now() }; else delete c.checklist[id];
  st.persist();
}

/** Where the child left off, as a skill: today's next lesson, else the last thing they worked on, else the next skill to do. */
export function pickUp(c) {
  const skillFor = topic => Object.values(SKILLS).find(k => k.topics[0] === topic && !skillState(c, k.id).done) || Object.values(SKILLS).find(k => k.topics.includes(topic));
  const pending = (c.today?.periods || []).find(p => p.topic && !p.done && TOPICS[p.topic]);
  if (pending && skillFor(pending.topic)) return { skill: skillFor(pending.topic).id, topic: pending.topic, kind: pending.kind, why: 'Next on today’s timetable' };
  const last = [...(c.log || [])].reverse().find(x => TOPICS[x.topic] && st.L.stage(c, x.topic).key !== 'mastered');
  if (last && skillFor(last.topic)) return { skill: skillFor(last.topic).id, topic: last.topic, kind: 'practice', why: `Last worked on ${rel(last.d)}` };
  const next = Object.values(SKILLS).find(k => k.topics.length && !skillState(c, k.id).done);
  return next ? { skill: next.id, topic: next.topics[0], kind: 'learn', why: 'The next skill to do' } : null;
}
const VERB = { learn: 'Learn', practice: 'Practise', check: 'Mastery check', review: 'Review', stretch: 'Stretch', weekly: 'Weekly test', mock: 'Mock exam' };

export function pickUpCard(c, { pupil = false } = {}) {
  const p = pickUp(c);
  if (!p) return `<section class="card pickup"><div class="pu-av">${tutorSVG('pip', 'mini')}</div><div class="pu-txt"><h2>Everything’s complete! 🎉</h2><p class="muted">Keep it fresh with reviews and mock exams.</p></div></section>`;
  const k = SKILLS[p.skill]; const t = TOPICS[p.topic]; const w = tutorFor(t);
  return `<section class="card pickup s-${t.subject}"><div class="pu-av">${tutorSVG(w, 'mini')}</div><div class="pu-txt"><p class="eyebrow">Pick up where ${pupil ? 'you' : esc(c.name)} left off</p>
    <h2>${esc(k.title)}</h2><p class="muted">${VERB[p.kind] || 'Continue'} with ${esc(CREW[w].name)} · ${esc(SUBJECTS[t.subject].name)} · ${esc(p.why)}</p>
    <div class="cta">${pupil ? `<button class="btn primary" data-continue="${esc(p.topic)}" data-kind="${esc(p.kind)}">▶ Continue learning</button>` : ''}<a class="btn${pupil ? '' : ' primary'}" href="${lessonHref(c, k.id)}" target="_blank" rel="noopener">📖 Open the lesson in a new tab</a></div></div></section>`;
}

/** The syllabus page. role: 'pupil' | 'parent' | 'tutor'. onContinue(topicId, kind) starts work (pupils). */
export function syllabusPage(root, c, { role = 'pupil', nav = '', subject = null, onContinue = null } = {}) {
  const pupil = role === 'pupil'; const canSign = !pupil;
  const f = { q: '', subject: 'all', status: 'all', ...loadF() }; if (subject && CHECKLIST[subject]) f.subject = subject;
  const done = doneCount(c);
  root.innerHTML = `${nav}<div class="page-h sylh"><div><p class="eyebrow">11+ syllabus${pupil ? '' : ` · ${role === 'tutor' ? 'Tutor' : 'Parent'} view`}</p><h1>${pupil ? 'My syllabus' : `${esc(c.name)}’s syllabus`}</h1>
      <p class="muted">${done} of ${SKILL_COUNT} skills complete. ${pupil ? 'Tap a skill to open its lesson in a new tab.' : 'Open any skill’s lesson in a new tab, and tick skills off when they’re secure.'}</p></div>
      <div class="syl-ring" style="--p:${Math.round(done / SKILL_COUNT * 100)}" role="img" aria-label="${done} of ${SKILL_COUNT} skills complete"><b>${Math.round(done / SKILL_COUNT * 100)}%</b><small>complete</small></div></div>
    ${pickUpCard(c, { pupil })}
    <section class="card sylbar"><form class="form sylf" data-f>
      <label class="sylq">Find a skill<input type="search" name="q" placeholder="Search, e.g. fractions, hidden word, nets" value="${esc(f.q)}" autocomplete="off"></label>
      <label>Subject<select name="subject"><option value="all">All subjects</option>${CHECKLIST_ORDER.map(s => `<option value="${s}"${f.subject === s ? ' selected' : ''}>${SUBJECTS[s].icon} ${esc(SUBJECTS[s].name)}</option>`).join('')}</select></label>
      <fieldset class="seg"><legend>Show</legend>${[['all', 'All'], ['todo', 'To complete'], ['done', 'Completed']].map(([k, l]) => `<label><input type="radio" name="status" value="${k}"${f.status === k ? ' checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
    </form><p class="muted sm" data-count aria-live="polite"></p></section>
    <div data-list></div>
    <p class="muted sm">${canSign ? 'Your ticks are your own record. Beside each skill is how KitePrep measures it from the answers; a skill also counts as complete once KitePrep has seen it mastered. ' : ''}“Lesson coming soon” skills don’t have a KitePrep lesson yet.</p>`;
  const form = $('[data-f]', root); form.onsubmit = e => e.preventDefault();
  const draw = () => {
    const q = f.q.trim().toLowerCase();
    const match = k => !q || [k.title, k.about, ...k.topics.map(t => TOPICS[t]?.title)].some(x => String(x || '').toLowerCase().includes(q));
    const subs = f.subject === 'all' ? CHECKLIST_ORDER : [f.subject]; let shown = 0;
    $('[data-list]', root).innerHTML = subs.map(s => {
      const list = CHECKLIST[s].filter(k => match(k) && (f.status === 'all' || (f.status === 'done') === skillState(c, k.id).done)); shown += list.length;
      const sd = CHECKLIST[s].filter(k => skillState(c, k.id).done).length; const w = who(s);
      return `<section class="card sylsub s-${s}"><header class="sylsub-h"><span class="syl-av">${tutorSVG(w, 'mini')}</span><div><h2>${SUBJECTS[s].icon} ${esc(SUBJECTS[s].name)}</h2><p class="muted sm">With ${esc(CREW[w].name)} · ${sd} of ${CHECKLIST[s].length} complete</p></div><div class="sylbarmini" aria-hidden="true"><i style="width:${Math.round(sd / CHECKLIST[s].length * 100)}%"></i></div></header>
        ${list.length ? `<ul class="syllist">${list.map(k => row(c, k, canSign)).join('')}</ul>` : `<p class="muted">${q ? 'No skills match your search here.' : f.status === 'done' ? 'None completed yet.' : 'All complete! 🎉'}</p>`}</section>`;
    }).join('') || '<section class="card"><p class="muted">Nothing to show.</p></section>';
    $('[data-count]', root).textContent = `Showing ${shown} of ${SKILL_COUNT} skills${q ? ` matching “${f.q.trim()}”` : ''}.`;
    $$('[data-sign]', root).forEach(b => b.onchange = () => { const id = b.dataset.sign; signOff(c, id, b.checked, role === 'tutor' ? 'tutor' : 'parent'); toast(b.checked ? `✅ ${SKILLS[id].title} ticked off` : `${SKILLS[id].title} is back on the to-do list`); syllabusPage(root, c, { role, nav, onContinue }); });
  };
  form.oninput = form.onchange = () => { const d = new FormData(form); f.q = d.get('q') || ''; f.subject = d.get('subject'); f.status = d.get('status'); saveF(f); draw(); };
  const go = $('[data-continue]', root); if (go && onContinue) go.onclick = () => onContinue(go.dataset.continue, go.dataset.kind);
  draw();
}

function row(c, k, canSign) {
  const x = skillState(c, k.id);
  const box = canSign ? `<label class="sylchk" title="Tick off"><input type="checkbox" data-sign="${k.id}"${x.signed ? ' checked' : ''} aria-label="Tick off ${esc(k.title)}"><span></span></label>` : `<span class="sylchk ro${x.done ? ' on' : ''}" aria-label="${x.done ? 'Complete' : 'Not complete yet'}">${x.done ? '✓' : ''}</span>`;
  return `<li class="sylrow${x.done ? ' done' : ''}">${box}
    <div class="sylt"><a class="link" href="${lessonHref(c, k.id)}" target="_blank" rel="noopener">${esc(k.title)} <span class="ext" aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
      <small class="muted">${esc(k.about)}</small>
      ${x.signed ? `<small class="signed">✔ Ticked off by the ${esc(x.signed.by)} ${rel(x.signed.at)}</small>` : x.mastered ? '<small class="signed">✔ Mastered on KitePrep</small>' : ''}</div>
    <div class="sylm"><span class="chip stagechip ${x.stage.chip}">${esc(x.stage.label)}</span><small class="muted">${x.mastery != null ? `${x.mastery}%` : ''}${x.last ? ` · ${rel(x.last)}` : ''}</small></div></li>`;
}

/* ---------- one skill's lesson, on its own page (opened in a new tab) ---------- */
export function lessonPage(root, c, id, { role = 'pupil', onWatch, onPractise } = {}) {
  const k = SKILLS[id]; if (!k) { root.innerHTML = '<section class="card"><h1>Lesson not found</h1><p class="muted">This link doesn’t match a skill in the syllabus.</p></section>'; return; }
  const x = skillState(c, id); const pupil = role === 'pupil'; const s = k.subject; const tops = k.topics.filter(t => TOPICS[t]);
  const w = tops[0] ? tutorFor(TOPICS[tops[0]]) : who(s);
  root.innerHTML = `<section class="lessonhero s-${s}"><div class="lh-av">${tutorSVG(w, 'mini')}</div><div><p class="eyebrow">${SUBJECTS[s].icon} ${esc(SUBJECTS[s].name)} · 11+ syllabus</p><h1>${esc(k.title)}</h1>
      <p>${esc(k.about)}</p><p class="muted sm"><span class="chip stagechip ${x.stage.chip}">${esc(x.stage.label)}</span> ${x.mastery != null ? `${x.mastery}% on KitePrep` : ''}${x.signed ? ` · ticked off by the ${esc(x.signed.by)} ${rel(x.signed.at)}` : ''}</p>
      ${pupil ? '' : `<label class="chk"><input type="checkbox" data-sign${x.signed ? ' checked' : ''}> Tick off ${esc(k.title)} for ${esc(c.name)}</label>`}</div></section>
    ${tops.length ? tops.map(tid => { const t = TOPICS[tid]; const tw = tutorFor(t); return `<section class="card lessonpart s-${t.subject}"><div class="lp-h"><span class="syl-av">${tutorSVG(tw, 'mini')}</span><div><h2>${esc(t.title)}</h2><p class="muted sm">Lesson with ${esc(CREW[tw].name)}, ${esc(CREW[tw].intro)}</p></div>
        <div class="cta"><button class="btn primary" data-watch="${tid}">▶ Watch the lesson</button>${pupil ? `<button class="btn" data-practise="${tid}">✏️ Practise</button>` : ''}</div></div>
        <div class="two"><div><h3>🧠 Key ideas</h3><ul class="ticks">${t.lesson.ideas.map(i => `<li>${i}</li>`).join('')}</ul></div><div class="callout tip"><b>${esc(CREW[tw].name)}’s top tip</b>${t.lesson.tip}</div></div></section>`; }).join('')
      : `<section class="card"><h2>📚 KitePrep lesson coming soon</h2><p>There isn’t a KitePrep lesson for this skill yet. ${pupil ? 'Ask your grown-up or tutor to go through it with you.' : `You can still teach it your own way and tick it off when ${esc(c.name)} is secure.`}</p></section>`}
    <p class="muted sm">This lesson opened in its own tab. Close the tab to go back to the syllabus.${!pupil && tops.length ? ` Practising happens in ${esc(c.name)}’s school, so answers count towards their progress.` : ''}</p>`;
  $$('[data-watch]', root).forEach(b => b.onclick = () => onWatch && onWatch(b.dataset.watch));
  $$('[data-practise]', root).forEach(b => b.onclick = () => onPractise && onPractise(b.dataset.practise));
  const sb = $('[data-sign]', root); if (sb) sb.onchange = () => { signOff(c, id, sb.checked, role === 'tutor' ? 'tutor' : 'parent'); toast(sb.checked ? '✅ Ticked off' : 'Back on the to-do list'); lessonPage(root, c, id, { role, onWatch, onPractise }); };
}
