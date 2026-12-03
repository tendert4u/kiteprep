// "Ask a tutor": a pupil who finds a topic hard picks a tutor (Amara for maths, Kai for English, Aisha for verbal
// reasoning, Rosa for non-verbal, or Pip for anything). The tutor asks which topic, which part, and what's tricky
// about it, then gives the matching help: the lesson again, a worked example one step at a time, a fix for a mix-up
// they keep making, or speed tips with timed practice. Requests are saved so the parent can see them.
// Help is rule-based (no AI): what a child types is matched to a kind of help and shown to their parent, never sent
// to an outside service.
import { esc } from './util.js';
import { SYLLABUS, TOPICS, question } from './data/syllabus.js';
import { SUBJECTS } from './data/exams.js';
import { CREW, CREW_ORDER, tutorSVG } from './crew.js';
import { say, soundSupported, speakable } from './tutor.js';

/* ---------- pure parts (tested) ---------- */
export const NEEDS = {
  idea: { label: "I don't get the idea", icon: '💡' },
  steps: { label: 'I get stuck on the steps', icon: '🪜' },
  mistakes: { label: 'I keep making mistakes', icon: '🔁' },
  time: { label: 'I run out of time', icon: '⏱️' }
};
const WORDS = [
  ['time', /\b(time|slow|quick|fast|faster|hurry|rush|timer|clock|finish)/],
  ['mistakes', /\b(mistake|wrong|silly|careless|muddle|mix|mixed|forget|forgot|keep getting)/],
  ['steps', /\b(step|stuck|how do|how to|method|where to start|start|work it out|working|order|next)/],
  ['idea', /\b(understand|get it|don'?t get|confus|idea|mean|what is|what are|why|explain|learn|new|never)/]
];
/** Match what a pupil typed to a kind of help; null when nothing matches (then the tutor starts with the lesson). */
export function routeText(text) {
  const s = String(text || '').toLowerCase();
  for (const [need, re] of WORDS) if (re.test(s)) return need;
  return null;
}
/** Which activity answers a need. `mistake` is the pupil's most recent mix-up in the topic, if any. */
export function helpFor(need, { mistake = null, p = null } = {}) {
  if (need === 'idea') return { kind: 'learn' };
  if (need === 'steps') return { kind: 'worked' };
  if (need === 'mistakes') return mistake ? { kind: 'fix', mistake } : { kind: 'guided', tips: 'check' };
  if (need === 'time') return p != null && p < 0.5 ? { kind: 'guided', tips: 'speed-first' } : { kind: 'timed', tips: 'speed' };
  return { kind: 'learn' };
}
/** Tutors a pupil can ask: each subject's tutor, plus Pip for anything. */
export const helpers = () => CREW_ORDER.map(id => ({ id, ...CREW[id] }));

const CHECK_TIPS = {
  maths: ['Read the question twice and underline what it asks for.', 'Estimate first, then check your answer is close.', 'Check the units and whether you need to round.'],
  english: ['Find the line in the passage that proves your answer.', 'Read the sentence again with your answer in it.', 'Watch out for answers that are true but don\'t answer the question.'],
  vr: ['Say the rule out loud before you choose.', 'Test your rule on every pair, not just the first one.', 'Write the alphabet at the top of your page to count letters.'],
  nvr: ['Change one thing at a time: shape, then shading, then position.', 'Cross out answers that break any part of the rule.', 'Turn the page (in your head) to check rotations.']
};
const SPEED_TIPS = ['Do the ones you know first, then come back.', 'Don\'t spend more than a minute on one question.', 'Practise little and often: speed grows from confidence.'];

/* ---------- the page ---------- */
const MAX_LOG = 50;
export function logHelp(c, entry) { const l = c.helpLog ||= []; l.push({ t: Date.now(), ...entry }); if (l.length > MAX_LOG) l.splice(0, l.length - MAX_LOG); }

/**
 * Mount the "Ask a tutor" chat in `host`.
 * deps: { c, st, startActivity(kindObj), topicId?, tutorId? } where startActivity runs learn/fix/guided/timed/practice.
 */
export function mountAsk(host, { c, st, start, topicId = null, tutorId = null }) {
  let tutor = tutorId || (topicId ? helperForSubject(TOPICS[topicId].subject) : null), subject = topicId ? TOPICS[topicId].subject : (tutor && CREW[tutor].subject) || null;
  let topic = topicId, sub = null, voice = false;
  host.innerHTML = `<div class="ask"><div class="ask-top">${soundSupported() ? '<label class="ask-voice"><input type="checkbox" data-voice> 🔊 Read it to me</label>' : ''}<button class="btn sm ghost" data-restart>↺ Start again</button></div><div class="ask-log" data-log aria-live="polite"></div><div class="ask-act" data-act></div></div>`;
  const log = host.querySelector('[data-log]'), act = host.querySelector('[data-act]');
  const vc = host.querySelector('[data-voice]'); if (vc) vc.onchange = () => { voice = vc.checked; };
  host.querySelector('[data-restart]').onclick = () => mountAsk(host, { c, st, start, tutorId: null });
  const T = () => CREW[tutor || 'pip'];
  const tutorSays = html => { log.insertAdjacentHTML('beforeend', `<div class="ask-msg"><span class="ask-av">${tutorSVG(tutor || 'pip', 'mini')}</span><div class="ask-b"><b>${T().name}</b><p>${html}</p></div></div>`); if (voice) say(speakable(html), { who: tutor || 'pip' }); scroll(); };
  const childSays = text => { log.insertAdjacentHTML('beforeend', `<div class="ask-msg me"><div class="ask-b"><p>${esc(text)}</p></div></div>`); scroll(); };
  const scroll = () => { const last = log.lastElementChild; last?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); };
  const choices = (opts, onPick) => { act.innerHTML = `<div class="ask-ch">${opts.map((o, i) => `<button class="btn${o.primary ? ' primary' : ''}" data-i="${i}">${o.html || esc(o.label)}</button>`).join('')}</div>`; act.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const o = opts[+b.dataset.i]; if (!o.silent) childSays(o.label); onPick(o); }); };

  function pickTutor() {
    tutor = null; tutorSays(`Hi ${esc(c.name)}! Who would you like help from?`);
    act.innerHTML = `<div class="ask-tutors">${helpers().map(h => `<button class="ask-tcard${h.subject ? ` s-${h.subject}` : ''}" data-t="${h.id}">${tutorSVG(h.id, 'mini')}<b>${h.name}</b><small>${h.subject ? SUBJECTS[h.subject].name : 'Any subject'}</small></button>`).join('')}</div>`;
    act.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tutor = b.dataset.t; subject = CREW[tutor].subject || null; childSays(`Help from ${CREW[tutor].name}, please`); tutorSays(`Hi! I'm ${T().name}, ${T().intro}. I'm here to help.`); subject ? pickTopic() : pickSubject(); });
  }
  function pickSubject() {
    tutorSays('Which subject is it?');
    choices(Object.keys(SYLLABUS).map(s => ({ label: `${SUBJECTS[s].icon} ${SUBJECTS[s].name}`, s })), o => { subject = o.s; pickTopic(); });
  }
  function pickTopic() {
    const all = SYLLABUS[subject].filter(t => !t.writing);
    const tricky = [...new Set(st.L.gaps(c, { subjects: [subject], limit: 8 }).map(g => g.topic))].slice(0, 4);
    tutorSays(tricky.length ? 'Which topic are you finding tricky? These are ones you\'ve been working on:' : 'Which topic are you finding tricky?');
    act.innerHTML = `<div class="ask-ch">${tricky.map(id => `<button class="btn" data-tp="${id}">${esc(TOPICS[id].title)}</button>`).join('')}</div>
      <label class="ask-sel">${tricky.length ? 'Or choose another topic' : 'Choose a topic'}<select data-sel><option value="">Choose…</option>${all.map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></label>`;
    const go = id => { topic = id; childSays(TOPICS[id].title); pickPart(); };
    act.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => go(b.dataset.tp));
    act.querySelector('[data-sel]').onchange = e => e.target.value && go(e.target.value);
  }
  function pickPart() {
    const sk = st.L.skills(c, topic);
    if (sk.length < 2) return pickNeed();
    tutorSays(`${esc(TOPICS[topic].title)} has a few parts. Which part is tricky?`);
    choices([...sk.map(s => ({ label: s.name, sub: s.sub })), { label: 'All of it, or I\'m not sure', sub: null }], o => { sub = o.sub; pickNeed(); });
  }
  function pickNeed() {
    tutorSays('Thanks for telling me. What are you finding difficult about it?');
    act.innerHTML = `<div class="ask-ch">${Object.entries(NEEDS).map(([k, n]) => `<button class="btn" data-need="${k}">${n.icon} ${n.label}</button>`).join('')}</div>
      <form class="ask-own" data-own><label>Or tell ${T().name} in your own words<textarea maxlength="200" rows="2" placeholder="For example: I don't know where to start" data-text></textarea></label><p class="muted sm">Please don't write your full name, address or school. Your grown-up can see what you write here.</p><button class="btn sm primary">Send</button></form>`;
    act.querySelectorAll('[data-need]').forEach(b => b.onclick = () => { childSays(NEEDS[b.dataset.need].label); answer(b.dataset.need, null); });
    act.querySelector('[data-own]').onsubmit = e => { e.preventDefault(); const text = act.querySelector('[data-text]').value.trim().slice(0, 200); if (!text) return; childSays(text); answer(routeText(text), text); };
  }
  function answer(need, text) {
    const t = TOPICS[topic], m = c.model?.topics?.[topic];
    const mistake = st.L.misconceptions(c).find(x => x.topic === topic && !x.fixed) || null;
    const h = helpFor(need || 'idea', { mistake, p: m?.n ? m.p : null });
    logHelp(c, { tutor, topic, sub, need: need || 'other', text: text || null, help: h.kind }); st.persist();
    const a = { topic, sub };
    if (text && need) tutorSays(`Thanks for telling me. It sounds like ${{ idea: 'the idea itself is confusing', steps: 'the steps are where you get stuck', mistakes: 'mistakes keep creeping in', time: 'time is the problem' }[need]}. Let's sort that out.`);
    if (text && !need) tutorSays('Thank you for explaining. Let\'s start from the beginning and see if that helps. If it doesn\'t, ask me again or tell your grown-up.');
    if (h.kind === 'learn') {
      if (need) tutorSays(`Let's go back to the big idea. I'll explain ${esc(t.title)} in a short lesson, then we'll try a few together with hints.`);
      return choices([{ label: `▶ Watch the lesson`, primary: true, silent: true }, { label: 'Ask about something else', silent: true, again: true }], o => o.again ? pickTopic() : start({ kind: 'learn', ...a }));
    }
    if (h.kind === 'worked') return worked(a);
    if (h.kind === 'fix') {
      tutorSays(`I've noticed something from your answers: <b>${esc(mistake.label)}</b>. Lots of people mix this up. Let me show you how to fix it, then you can try some.`);
      return choices([{ label: '▶ Fix it with me', primary: true, silent: true }, { label: 'Ask about something else', silent: true, again: true }], o => o.again ? pickTopic() : start({ kind: 'fix', ...a }));
    }
    if (h.kind === 'guided') {
      const tips = h.tips === 'speed-first' ? ['Speed comes after confidence, so let\'s get confident first.', ...SPEED_TIPS.slice(0, 1)] : CHECK_TIPS[t.subject];
      tutorSays(`${h.tips === 'speed-first' ? 'Let\'s get sure of the method first: speed follows.' : 'Here\'s my checking trick:'}<ul>${tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>Now let's try some together. Hints are there if you need them.`);
      return choices([{ label: '✏️ Practise with hints', primary: true, silent: true }, { label: 'Ask about something else', silent: true, again: true }], o => o.again ? pickTopic() : start({ kind: 'guided', ...a }));
    }
    tutorSays(`Here are my speed tips:<ul>${SPEED_TIPS.map(x => `<li>${esc(x)}</li>`).join('')}</ul>Let's try a timed set. Don't worry about the score: it's practice.`);
    return choices([{ label: '⏱️ Timed practice', primary: true, silent: true }, { label: 'Ask about something else', silent: true, again: true }], o => o.again ? pickTopic() : start({ kind: 'timed', ...a }));
  }
  function worked(a) {
    const t = TOPICS[topic]; let q;
    try { q = question(topic, 1, sub); } catch { q = null; }
    if (!q || !q.explain?.length) { tutorSays('Let\'s watch it explained, then try some together.'); return choices([{ label: '▶ Watch the lesson', primary: true, silent: true }], () => start({ kind: 'learn', ...a })); }
    tutorSays(`Let's do one together, one step at a time.${q.passage ? `<details class="ask-pass" open><summary>Read the passage first</summary>${passageHTML(q.passage)}</details>` : ''}<span class="ask-q">${q.prompt}${q.visual || ''}</span>`);
    let i = 0;
    const next = () => {
      if (i < q.explain.length) { tutorSays(`<b>Step ${i + 1}:</b> ${q.explain[i]}`); i++; }
      if (i < q.explain.length) return choices([{ label: 'Next step →', primary: true, silent: true }], next);
      tutorSays(`That's the method for ${esc(t.title)}. Now you try some, with hints if you need them.`);
      choices([{ label: '✏️ Practise with hints', primary: true, silent: true }, { label: 'Show me another example', silent: true, more: true }], o => o.more ? worked(a) : start({ kind: 'guided', ...a }));
    };
    choices([{ label: 'Show me step 1 →', primary: true, silent: true }], next);
  }

  if (topic) { tutorSays(`Hi ${esc(c.name)}! I'm ${T().name}, ${T().intro}. You'd like help with <b>${esc(TOPICS[topic].title)}</b>.`); pickPart(); }
  else if (tutor) { tutorSays(`Hi ${esc(c.name)}! I'm ${T().name}, ${T().intro}.`); subject ? pickTopic() : pickSubject(); }
  else pickTutor();
}
const passageHTML = p => typeof p === 'string' ? p : `${p.title ? `<b>${esc(p.title)}</b>` : ''}${p.text || ''}`;
const helperForSubject = s => CREW_ORDER.find(id => CREW[id].subject === s) || 'pip';
