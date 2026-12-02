// "Pip" — the animated young-adult tutor. Builds short (< 6 min) animated video lessons from syllabus content
// and plays them with speech (Web Speech API, child-pitched voice), captions, pop-ups and confetti.
import { esc, strip, pick } from './util.js';
import { renderDiagram, CONCEPT, TIP_DIAGRAM } from './diagrams.js';

// Put a staged diagram beside the scene text (the diagram builds up one step at a time as Pip talks).
const withDgm = (html, spec, stage, anim = 'new') => { const d = spec ? renderDiagram(spec, stage, { anim }) : ''; return d ? `<div class="v-split"><div class="v-txt">${html}</div><div class="v-dgm">${d}</div></div>` : html; };

const MAX_SECONDS = 6 * 60;
// Pip, our tutor: a friendly young-adult avatar in a KitePrep hoodie (kite badge). { kite: true } adds a kite on a string, flown from the raised hand.
export const PIP_KITE = `<g class="pip-kite"><path d="M177 134Q200 62 238 0" class="pip-string"/><g transform="translate(196 -56) scale(2)"><g transform="rotate(14 21 15)"><path d="M8.84 11Q8.94 10.37 9.6 9.8Q19.7 1.2 21 1.2V11Z" class="k1"/><path d="M21 1.2Q22.3 1.2 32.4 9.8Q33.06 10.37 33.16 11L21 11Z" class="k2"/><path d="M21 29.3Q20.3 29.3 19.6 28.3L9.3 12.5Q8.72 11.71 8.84 11H21Z" class="k3"/><path d="M33.16 11Q33.28 11.71 32.7 12.5L22.4 28.3Q21.7 29.3 21 29.3V11Z" class="k4"/><path d="M21 2V28.6M9 11H33" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M15.6 7.6h3.4M17.3 5.9v3.4" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.1"/><path d="M25.3 5.4l2 3.4h-4z" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1"/><path d="M13.4 20.6l2.4-6.4 2.4 6.4M14.3 18.4h3" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.2"/><path d="M23.6 15.4a1.9 1.9 0 1 1 2.6 1.8c-.7.3-.9.7-.9 1.4" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.2"/><circle cx="25.3" cy="20.4" r=".75" fill="#fff"/><path d="M21 30C22 33 25 33.4 25.4 36S28 39 30.5 39.6" fill="none" class="pip-ktail"/><path d="M22.9 32.9l1.9-1.4v2.6zM22.9 32.9l-1.6 1.6-.7-2.5z" class="k1"/><path d="M26.6 37.3l1.9-1.4v2.6zM26.6 37.3l-1.6 1.6-.7-2.5z" class="k3"/></g></g></g>`;
export const PIP_SVG = (cls = '', { kite = false } = {}) => `
<svg class="pip ${cls}${kite ? ' with-kite' : ''}" viewBox="${kite ? '0 -64 270 304' : '0 0 200 240'}" aria-hidden="true">${kite ? PIP_KITE : ''}
<g class="pip-body">
 <path d="M22 240C24 204 46 184 82 177L100 184L118 177C154 184 176 204 178 240Z" class="pip-shirt"/>
 <path d="M70 182Q100 210 130 182Q124 172 100 174Q76 172 70 182Z" class="pip-hood"/>
 <path d="M89 176L100 191L111 176Z" class="pip-tee"/>
 <path d="M93 190L91 216M107 190L109 216" class="pip-cord"/>
 <g class="pip-badge" transform="translate(127 213) scale(.62) translate(-100 -193)"><path d="M100 176L87 191L100 211L113 191Z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M100 176L87 191H100Z" class="k1"/><path d="M100 176L113 191H100Z" class="k2"/><path d="M87 191L100 211V191Z" class="k3"/><path d="M113 191L100 211V191Z" class="k4"/><path d="M100 177V210M88 191H112" stroke="#fff" stroke-width="1.8"/></g>
</g>
<g class="pip-arm"><path d="M150 196Q178 182 177 150" class="pip-limb"/><g class="pip-hand"><rect x="168" y="130" width="18" height="18" rx="7" class="pip-skin"/><rect x="168.4" y="117" width="4.6" height="17" rx="2.3" class="pip-skin" transform="rotate(-8 170.7 130)"/><rect x="173.6" y="114" width="4.6" height="19" rx="2.3" class="pip-skin"/><rect x="178.6" y="115" width="4.6" height="18" rx="2.3" class="pip-skin" transform="rotate(6 180.9 130)"/><rect x="183.2" y="119" width="4.4" height="15" rx="2.2" class="pip-skin" transform="rotate(14 185.4 132)"/><rect x="161" y="134" width="4.6" height="13" rx="2.3" class="pip-skin" transform="rotate(-48 166 140)"/></g></g>
<g class="pip-headg">
 <path d="M90 140V175Q100 181 110 175V140Z" class="pip-skin"/>
 <path d="M90 154Q100 166 110 154V161Q100 170 90 161Z" class="pip-shade"/>
 <g transform="translate(0 9)">
 <path d="M63 106C57 66 76 44 100 44C126 44 143 64 137 106Z" class="pip-hair"/>
 <ellipse cx="66" cy="106" rx="6" ry="9" class="pip-skin"/><ellipse cx="134" cy="106" rx="6" ry="9" class="pip-skin"/>
 <path d="M67 102C67 74 82 62 100 62C118 62 133 74 133 102C133 126 121 146 100 148C79 146 67 126 67 102Z" class="pip-skin"/>
 <path d="M64 100C59 70 74 46 101 45C127 44 143 62 137 98C134 88 131 82 126 78C118 84 102 82 92 74C86 82 76 86 69 88C67 92 66 96 64 100Z" class="pip-hair"/>
 <path d="M92 74C98 62 114 56 128 62C122 58 108 56 98 60C92 63 90 68 92 74Z" class="pip-hairhi"/>
 <path d="M80 93Q87 88 94 91M106 91Q113 88 120 93" class="pip-brow"/>
 <g class="pip-eyes"><ellipse cx="87" cy="104" rx="4.3" ry="5.2" class="pip-eye"/><ellipse cx="113" cy="104" rx="4.3" ry="5.2" class="pip-eye"/><circle cx="88.6" cy="102" r="1.5" class="pip-glint"/><circle cx="114.6" cy="102" r="1.5" class="pip-glint"/></g>
 <path d="M100 110Q97.5 117 100 118.5Q101.5 119 102.5 118" class="pip-nose"/>
 <circle cx="77" cy="120" r="6" class="pip-cheek"/><circle cx="123" cy="120" r="6" class="pip-cheek"/>
 <g class="pip-mouth"><path d="M89 127Q100 140 111 127Q100 130 89 127Z" class="pip-lips"/><path d="M91.5 128Q100 131 108.5 128L107.6 130.4Q100 133 92.4 130.4Z" class="pip-teeth"/></g>
 </g></g></svg>`;

const SPOKEN = [[/×/g, ' times '], [/÷/g, ' divided by '], [/−/g, ' minus '], [/(\d)\s*-\s*(\d)/g, '$1 minus $2'], [/=/g, ' equals '], [/°/g, ' degrees'], [/²/g, ' squared'], [/³/g, ' cubed'], [/%/g, ' percent'], [/(\d)\/(\d)/g, '$1 over $2'], [/→/g, ' becomes '], [/✓/g, ''], [/£(\d+)/g, '$1 pounds'], [/\bcm²/g, ' square centimetres'], [/\bcm³/g, ' cubic centimetres'], [/\be\.g\./g, 'for example']];
export const speakable = h => SPOKEN.reduce((s, [a, b]) => s.replace(a, b), strip(h)).replace(/\s+/g, ' ').trim();

/* ---------- video builders ---------- */
const POPS = ['⭐', '🌟', '✨', '💡', '🎉', '🧠', '🚀', '👏'];
export function lessonVideo(topic, example, { challenge = null } = {}) {
  const sc = [];
  sc.push({ mood: 'wave', title: topic.title, show: `<div class="v-title"><small>${esc(topic.strand || '')}</small><h2>${esc(topic.title)}</h2></div>`, say: `Hi! I'm Pip, your learning buddy! Today we're learning ${topic.title}. Let's go!`, pop: '👋' });
  topic.lesson.ideas.forEach((idea, i) => sc.push({ mood: i % 2 ? 'think' : 'happy', title: `Big idea ${i + 1}`, show: withDgm(`<div class="v-idea"><span class="v-num">${i + 1}</span><p>${idea}</p></div>`, CONCEPT[topic.id]?.[i], 99, 'all'), say: speakable(idea), pop: POPS[i % POPS.length] }));
  if (example) {
    sc.push({ mood: 'think', title: 'Let\'s try one together', show: withDgm(`<div class="v-q">${example.diagram ? '' : example.visualHtml || ''}<div class="v-qp">${example.prompt}</div></div>`, example.diagram, 0), say: `Let's try one together. ${speakable(example.prompt)}`, pop: '🤔' });
    example.explain.forEach((st, i) => sc.push({ mood: 'happy', title: `Step ${i + 1}`, show: withDgm(`<div class="v-step"><span class="v-num">${i + 1}</span><div>${st}</div></div>`, example.diagram, i + 1), say: speakable(st) }));
    sc.push({ mood: 'wow', title: 'The answer', show: withDgm(`<div class="v-ans">Answer: <b>${esc(strip(example.answerLabel || example.answer))}</b></div>`, example.diagram, 99, 'none'), say: `So the answer is ${speakable(example.answerLabel || example.answer)}. Brilliant!`, confetti: true, pop: '🎉' });
  }
  sc.push({ mood: 'happy', title: 'Top tip', show: withDgm(`<div class="v-tip"><b>Top tip</b><p>${topic.lesson.tip}</p></div>`, TIP_DIAGRAM[topic.id], 99, 'all'), say: `Here's my top tip. ${speakable(topic.lesson.tip)}`, pop: '💡' });
  if (challenge) sc.push({ mood: 'think', title: 'Your turn! Pip\'s challenge', cta: true, show: withDgm(`<div class="v-q"><div class="v-qp">${challenge.prompt}</div><p class="v-chal">✏️ Work it out on your whiteboard, then press <b>Check my working</b>. I'll give you a hint, not the answer!</p></div>`, challenge.diagram && ['rect', 'tri-area', 'cuboid', 'lshape', 'line-angles', 'iso', 'polygon', 'tri-angles'].includes(challenge.diagram.type) ? challenge.diagram : null, 0), say: `Now it's your turn! Here's a challenge. ${speakable(challenge.prompt)} Work it out on your whiteboard, show every step, then press check my working. I'll give you a hint, but not the answer!`, pop: '✏️' });
  else sc.push({ mood: 'wave', title: 'You\'ve got this', show: `<div class="v-title"><h2>You've got this! 🙌</h2><small>Now try some practice questions.</small></div>`, say: `You've got this! Now let's try some practice questions. See you soon!`, pop: '🙌' });
  return trim(sc);
}
export function fixVideo(topic, q, given, misLabel = null) {
  const sc = [];
  sc.push({ mood: 'happy', title: 'Let\'s fix it together', show: `<div class="v-title"><small>${esc(topic.title)}</small><h2>Mistakes help us learn! 💪</h2></div>`, say: `Ooh, that one was tricky! Don't worry, mistakes help your brain grow. Let's fix it together.`, pop: '💪' });
  sc.push({ mood: 'think', title: 'The question', show: withDgm(`<div class="v-q">${q.diagram ? '' : q.visualHtml || ''}<div class="v-qp">${q.prompt}</div>${given != null && !q.pics ? `<div class="v-given">You answered: <s>${esc(strip(given))}</s></div>` : ''}</div>`, q.diagram, 0), say: `Here's the question. ${speakable(q.prompt)}`, pop: '🔍' });
  if (misLabel || (given != null && q.mis && q.mis[given])) { const lab = misLabel || q.mis[given]; sc.push({ mood: 'think', title: 'A common mix-up', show: `<div class="v-idea"><span class="v-num">⚠️</span><p>Lots of people get caught out here: <b>${esc(lab)}</b>. Let's see why.</p></div>`, say: `Here's a really common mix-up: ${speakable(lab)}. Let's see why that trips us up.`, pop: '⚠️' }); }
  sc.push({ mood: 'think', title: 'Remember the foundation', show: `<div class="v-idea"><span class="v-num">💡</span><p>${topic.lesson.ideas[0]}</p></div>`, say: `First, remember the foundation. ${speakable(topic.lesson.ideas[0])}` });
  q.explain.forEach((st, i) => sc.push({ mood: 'happy', title: `Step ${i + 1}`, show: withDgm(`<div class="v-step"><span class="v-num">${i + 1}</span><div>${st}</div></div>`, q.diagram, i + 1), say: speakable(st) }));
  sc.push({ mood: 'wow', title: 'The answer', show: withDgm(`<div class="v-ans">${q.pics ? 'The correct figure:' : 'Correct answer:'} <b>${q.pics ? q.answer : esc(strip(q.answerLabel || q.answer))}</b></div>`, q.diagram, 99, 'none'), say: q.pics ? `And that's the correct figure. Nice work sticking with it!` : `So the correct answer is ${speakable(q.answerLabel || q.answer)}. Nice work sticking with it!`, confetti: true, pop: '🎉' });
  sc.push({ mood: 'wave', title: 'Top tip', show: `<div class="v-tip"><b>Remember next time</b><p>${topic.lesson.tip}</p></div>`, say: `Remember next time: ${speakable(topic.lesson.tip)} You've got this!`, pop: '🌟' });
  return trim(sc);
}
export const estSeconds = scenes => Math.round(scenes.reduce((t, s) => t + Math.max(4, s.say.split(/\s+/).length / 2.6 + 1.2), 0));
function trim(sc) { while (estSeconds(sc) > MAX_SECONDS && sc.length > 4) sc.splice(sc.length - 3, 1); return sc; }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/* ---------- voice ---------- */
/* ---------- Pip's voice: the most natural British voice on this device, at a normal pitch ---------- */
// Device voices differ (Windows/Edge has natural "Online" voices, Apple has "Premium"/"Enhanced" ones, Chrome has Google's).
// We rank them, use the best by default, and let families choose a voice and speed (saved on this device).
const VOICE_KEY = 'studywise:voice'; const PITCH = 1.05; // a warm young-adult voice: no artificial squeak
const NOVELTY = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Pipe Organ|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley|Junior|Ralph|Fred|Kathy|Princess/i;
const GOOD = /Sonia|Libby|Ryan|Thomas|Maisie|Serena|Kate|Daniel|Arthur|Martha|Stephanie|Oliver|Google UK English/i;
const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(VOICE_KEY)) || {}; } catch (e) { return {}; } };
export function rankVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const score = v => (v.lang.replace('_', '-') === 'en-GB' ? 40 : v.lang.startsWith('en') ? 10 : -100) + (/Natural|Neural|Online/i.test(v.name) ? 30 : 0) + (/Premium|Enhanced/i.test(v.name) ? 25 : 0) + (GOOD.test(v.name) ? 15 : 0) - (NOVELTY.test(v.name) ? 200 : 0) - (/Compact/i.test(v.name) ? 5 : 0);
  return speechSynthesis.getVoices().map(v => ({ v, s: score(v) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.v);
}
let voice = null;
function pickVoice() {
  const ranked = rankVoices(); if (!ranked.length) return null; const want = loadPrefs().name;
  return (want && ranked.find(v => v.name === want)) || ranked[0];
}
export const voiceRate = () => +(loadPrefs().rate || 1);
export function setVoice({ name, rate } = {}) { const p = { ...loadPrefs(), ...(name !== undefined ? { name } : {}), ...(rate !== undefined ? { rate } : {}) }; try { localStorage.setItem(VOICE_KEY, JSON.stringify(p)); } catch (e) { /* private mode */ } voice = pickVoice(); }
const nice = v => v.name.replace(/^(Microsoft|Google)\s+/, '').replace(/\s*Online\s*\(Natural\)/i, ' (natural)').replace(/\s*-\s*English.*$/i, '').replace(/\s*\(Enhanced\)|\s*\(Premium\)/i, ' (enhanced)');
/** A small "Pip's voice" chooser: voice, speed and a sample. Used on the Account page and the free lesson page. */
export function voicePicker(host) {
  const draw = () => {
    const ranked = rankVoices().slice(0, 8); const cur = pickVoice(); const rate = voiceRate();
    if (!soundSupported()) { host.innerHTML = '<p class="muted sm">This browser has no built-in voices, so Pip\'s lessons show captions instead.</p>'; return; }
    host.innerHTML = `<div class="vpick"><label>Voice<select data-vname>${ranked.length ? ranked.map((v, i) => `<option value="${esc(v.name)}"${cur && v.name === cur.name ? ' selected' : ''}>${esc(nice(v))}${i === 0 ? ' (recommended)' : ''}</option>`).join('') : '<option>Loading voices…</option>'}</select></label>
      <label>Speed<select data-vrate>${[[0.9, 'A little slower'], [1, 'Normal'], [1.1, 'A little faster']].map(([r, l]) => `<option value="${r}"${r === rate ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn" type="button" data-vtry>🔊 Hear Pip</button></div><p class="muted sm">Voices come from this device, so each phone, tablet or computer has its own choice. "Natural" and "enhanced" voices sound the most lifelike.</p>`;
    host.querySelector('[data-vname]').onchange = e => setVoice({ name: e.target.value });
    host.querySelector('[data-vrate]').onchange = e => setVoice({ rate: +e.target.value });
    host.querySelector('[data-vtry]').onclick = () => say('Hi, I\'m Pip! Let\'s find a third of twenty-four together. Twenty-four divided by three is eight.');
  };
  draw(); if (soundSupported() && !speechSynthesis.getVoices().length) speechSynthesis.addEventListener('voiceschanged', draw, { once: true });
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) { speechSynthesis.addEventListener('voiceschanged', () => { voice = pickVoice(); }); voice = pickVoice(); }

/** Speak with Pip's voice. Returns false when this browser has no speech support. */
export const soundSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
export function say(text, { onstart, onend, rate = 1 } = {}) {
  if (!soundSupported()) return false;
  try { speechSynthesis.cancel(); speechSynthesis.resume(); } catch (e) { /* ignore */ }
  const u = new SpeechSynthesisUtterance(text); voice = voice || pickVoice(); if (voice) u.voice = voice;
  u.pitch = PITCH; u.rate = voiceRate() * rate; u.lang = voice?.lang || 'en-GB'; if (onstart) u.onstart = onstart; if (onend) { u.onend = onend; u.onerror = onend; }
  speechSynthesis.speak(u); return true;
}

/* ---------- player ---------- */
export function playVideo(scenes, { title = 'Lesson', onClose, cta = null } = {}) {
  const total = estSeconds(scenes);
  const el = document.createElement('div'); el.className = 'vmodal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="vplayer">
    <div class="vtop"><b>🎬 ${esc(title)}</b><span class="vlen">${mmss(total)}</span><button class="vx" aria-label="Close video">✕</button></div>
    <div class="vstage"><div class="vboard"><div class="vchalk"></div></div><div class="vpip">${PIP_SVG()}</div><div class="vpops"></div><div class="vconf"></div>
      ${cta ? `<button class="btn primary vcta" hidden>${esc(cta.label)}</button>` : ''}<div class="vcap" aria-live="polite"></div><button class="vbig" aria-label="Play with sound">▶</button><div class="vnosound" hidden>🔇 No sound? Turn your volume up and check this tab isn't muted. Some browsers have no built-in voices: captions are on so you won't miss anything.</div></div>
    <div class="vbar"><div class="vprog"><i></i>${scenes.map((_, i) => `<span style="left:${scenes.slice(0, i).reduce((t, s) => t + estSeconds([s]), 0) / total * 100}%"></span>`).join('')}</div></div>
    <div class="vctl"><button class="vb vprev" aria-label="Previous scene">⏮</button><button class="vb vplay" aria-label="Play">▶</button><button class="vb vnext" aria-label="Next scene">⏭</button>
      <span class="vscene"></span><span class="vsp"></span>
      <label class="vtog"><input type="checkbox" class="vcc" checked> Captions</label><label class="vtog"><input type="checkbox" class="vvoice" checked> 🔊 Voice</label>
      <select class="vrate" aria-label="Speed"><option value="0.85">0.85×</option><option value="1" selected>1×</option><option value="1.2">1.2×</option></select></div></div>`;
  document.body.appendChild(el); document.body.classList.add('noscroll');
  const $ = s => el.querySelector(s);
  let i = 0, playing = false, timer = null, startedAt = 0, token = 0, heard = false;
  const hasTTS = 'speechSynthesis' in window;
  if (!hasTTS) { $('.vvoice').checked = false; $('.vvoice').disabled = true; $('.vnosound').hidden = false; $('.vnosound').textContent = '🔇 This browser can\'t play Pip\'s voice, so captions are on. Try Chrome, Edge or Safari for sound.'; }
  function render() {
    const s = scenes[i]; const pip = $('.vpip .pip'); pip.dataset.mood = s.mood || 'happy';
    $('.vchalk').innerHTML = `<div class="vscene-t">${esc(s.title || '')}</div><div class="vshow">${s.show}</div>`;
    $('.vcap').textContent = s.say; $('.vcap').hidden = !$('.vcc').checked;
    $('.vscene').textContent = `${i + 1} / ${scenes.length}`; if (cta) $('.vcta').hidden = !s.cta;
    const before = scenes.slice(0, i).reduce((t, x) => t + estSeconds([x]), 0); $('.vprog i').style.width = (before / total * 100) + '%';
    if (s.pop) { const p = document.createElement('span'); p.className = 'vpop'; p.textContent = s.pop; p.style.left = (55 + Math.random() * 35) + '%'; p.style.top = (8 + Math.random() * 30) + '%'; $('.vpops').appendChild(p); setTimeout(() => p.remove(), 2600); }
    if (s.confetti) confetti($('.vconf'));
  }
  function speak() {
    const s = scenes[i]; const my = ++token; const pip = $('.vpip .pip'); pip.classList.add('talking');
    const minMs = Math.max(2500, s.say.split(/\s+/).length / 3.4 * 1000 / (+$('.vrate').value));
    // If speech ends suspiciously early (no voice installed, muted engine), keep the scene up long enough to read.
    const done = () => { if (my !== token) return; const left = minMs - (Date.now() - startedAt); if (left > 120) { timer = setTimeout(() => { startedAt -= left; done(); }, left); return; } pip.classList.remove('talking'); if (playing) { if (i < scenes.length - 1) { i++; render(); timer = setTimeout(speak, 450); } else { playing = false; ui(); $('.vprog i').style.width = '100%'; } } };
    const rate = +$('.vrate').value; startedAt = Date.now();
    if (hasTTS && $('.vvoice').checked) {
      speechSynthesis.cancel(); try { speechSynthesis.resume(); } catch (e) { /* Chrome can get stuck paused */ }
      const u = new SpeechSynthesisUtterance(s.say); voice = voice || pickVoice(); if (voice) u.voice = voice;
      u.pitch = PITCH; u.rate = voiceRate() * rate; u.lang = voice?.lang || 'en-GB'; u.onend = done; u.onerror = done; u.onstart = () => { heard = true; $('.vnosound').hidden = true; };
      // No sound after 2.5s? Say so clearly and turn captions on, so nothing is missed.
      if (!heard) setTimeout(() => { if (my === token && !heard && playing && $('.vvoice').checked) { $('.vnosound').hidden = false; $('.vcc').checked = true; $('.vcap').hidden = false; } }, 2500);
      // Fallback in case the browser never fires onend
      const ms = Math.max(3000, s.say.split(/\s+/).length / 2.4 * 1000 / rate) + 4000; timer = setTimeout(() => { if (my === token && speechSynthesis.speaking === false) done(); }, ms);
      speechSynthesis.speak(u);
    } else timer = setTimeout(done, Math.max(3200, s.say.split(/\s+/).length / 2.6 * 1000 / rate + 800));
  }
  function stop() { token++; clearTimeout(timer); if (hasTTS) speechSynthesis.cancel(); $('.vpip .pip').classList.remove('talking'); }
  function ui() { $('.vplay').textContent = playing ? '⏸' : '▶'; $('.vplay').setAttribute('aria-label', playing ? 'Pause' : 'Play'); $('.vbig').hidden = playing; }
  function play() { playing = true; ui(); speak(); }
  function pause() { playing = false; stop(); ui(); }
  function go(d) { stop(); i = Math.max(0, Math.min(scenes.length - 1, i + d)); render(); if (playing) speak(); }
  function close(skip = false) { pause(); el.remove(); document.body.classList.remove('noscroll'); document.removeEventListener('keydown', key); if (!skip) onClose && onClose(); }
  if (cta) $('.vcta').onclick = () => { close(true); cta.onClick(); };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === ' ' && e.target.tagName !== 'SELECT') { e.preventDefault(); playing ? pause() : play(); } if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
  document.addEventListener('keydown', key);
  $('.vplay').onclick = () => playing ? pause() : play(); $('.vbig').onclick = play;
  $('.vprev').onclick = () => go(-1); $('.vnext').onclick = () => go(1); $('.vx').onclick = () => close();
  $('.vcc').onchange = () => { $('.vcap').hidden = !$('.vcc').checked; };
  $('.vvoice').onchange = () => { if (playing) { stop(); speak(); } };
  el.addEventListener('click', e => { if (e.target === el) close(); });
  render(); ui(); $('.vbig').focus();
  return { close };
}
export function confetti(host, n = 60) {
  const cols = ['#FFC23D', '#E8553A', '#0E9488', '#5B55D6', '#2E9BFF', '#FF6FB5'];
  for (let k = 0; k < n; k++) { const c = document.createElement('i'); c.style.left = Math.random() * 100 + '%'; c.style.background = pick(cols); c.style.animationDelay = Math.random() * .5 + 's'; c.style.animationDuration = 1.6 + Math.random() * 1.4 + 's'; c.style.transform = `rotate(${Math.random() * 360}deg)`; host.appendChild(c); setTimeout(() => c.remove(), 3600); }
}
