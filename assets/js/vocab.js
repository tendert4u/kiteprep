// Vocabulary builder: word of the day, flash cards (5-box spaced repetition), and four short games, all using words for
// the child's year group. In the app, progress and coins are saved to the child; on the public "Try it" page nothing is saved
// except flash-card boxes in this browser.
import { esc } from './util.js';
import { WORDS, BANDS, wordsFor } from './data/words.js';

const STOP = new Set(['very', 'with', 'that', 'something', 'someone', 'about', 'when', 'because', 'from', 'they', 'your', 'have', 'there', 'other', 'others', 'people', 'things', 'thing', 'what', 'their', 'often', 'much', 'more', 'than', 'into', 'being', 'easily', 'extremely', 'slightly', 'really', 'quite']);
const tokens = w => new Set(w.def.toLowerCase().replace(/[^a-z ]/g, ' ').split(' ').filter(x => x.length > 3 && !STOP.has(x)));
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pick = a => a[Math.floor(Math.random() * a.length)];
/** Two words mean nearly the same: shared synonyms, one names the other, or overlapping meanings. */
export function similar(a, b) { if (a === b || a.word === b.word) return true; const as = new Set([a.word, ...a.syn]), bs = new Set([b.word, ...b.syn]); if ([...as].some(x => bs.has(x))) return true; const ta = tokens(a); return [...tokens(b)].some(x => ta.has(x)); }
/** Two words are "related" if one could reasonably be mistaken for the other: shared synonyms, one names the other, or similar meanings. */
export function related(a, b) {
  if (a === b || a.word === b.word) return true;
  const as = new Set([a.word, ...a.syn]), bs = new Set([b.word, ...b.syn]);
  if ([...as].some(x => bs.has(x))) return true;
  if (a.ant && (a.ant === b.ant || a.ant === b.word || bs.has(a.ant))) return true; if (b.ant && (b.ant === a.word || as.has(b.ant))) return true;
  const ta = tokens(a); return [...tokens(b)].some(x => ta.has(x));
}

/** Is this word (or synonym) tied to t anywhere in the whole word list? Used to keep distractors clearly wrong. */
const linked = (t, s) => WORDS.some(u => (u.word === s || u.syn.includes(s)) && related(t, u));
/* ---------- question makers (each returns { prompt, options, answer, word } or null) ---------- */
// Word games and flash cards in the pupil app: coins per word by word level (harder words earn more), up to a daily
// limit (as with the Fraction Arcade).
export const WORD_COINS = { y34: 1, y5: 2, y6: 3 };
export const WORD_DAILY_COINS = 30;
export const GAMES = {
  meaning: { name: 'Meaning match', blurb: 'Read the meaning, pick the word.', make(t, L) {
    const others = shuffle(L.filter(u => !related(t, u))); const diff = others.filter(u => u.cls !== t.cls), same = others.filter(u => u.cls === t.cls);
    const d = [...same.slice(0, 1), ...diff.slice(0, 2)]; if (d.length < 3) d.push(...others.filter(u => !d.includes(u)).slice(0, 3 - d.length)); if (d.length < 3) return null;
    return { prompt: `Which word means <b>${esc(t.def)}</b>?`, options: shuffle([t.word, ...d.map(u => u.word)]), answer: t.word, word: t };
  } },
  synonym: { name: 'Same meaning', blurb: 'Find the word that means the same.', make(t, L) {
    if (!t.syn.length) return null; const ans = pick(t.syn); const pool = shuffle(L.filter(u => !related(t, u)).flatMap(u => u.syn.map(s => ({ s, u })))).filter(x => !t.syn.includes(x.s) && x.s !== t.ant && !linked(t, x.s));
    const d = []; if (t.ant) d.push(t.ant); for (const x of pool) { if (d.length >= 3) break; if (!d.includes(x.s)) d.push(x.s); } if (d.length < 3) return null;
    return { prompt: `Which word means the same as <b>${esc(t.word)}</b>?`, options: shuffle([ans, ...d]), answer: ans, word: t, trap: t.ant ? { [t.ant]: 'That\'s the opposite!' } : {} };
  } },
  opposite: { name: 'Opposites', blurb: 'Spot the word with the opposite meaning.', make(t, L) {
    if (!t.ant) return null; const d = t.syn.slice(0, 2); const other = shuffle(L.filter(u => u.ant && !related(t, u) && u.cls !== t.cls && u.ant !== t.ant && !linked(t, u.ant) && !WORDS.some(v => (v.word === u.ant || v.syn.includes(u.ant)) && t.ant && similar(v, WORDS.find(z => z.word === t.ant) || { word: t.ant, syn: [], def: '' })))); if (other[0]) d.push(other[0].ant);
    if (d.length < 3) { const more = shuffle(L.filter(u => !related(t, u) && u.cls !== t.cls)); for (const u of more) { if (d.length >= 3) break; if (!d.includes(u.word)) d.push(u.word); } }
    return d.length < 3 ? null : { prompt: `Which word is the <b>opposite</b> of <b>${esc(t.word)}</b>?`, options: shuffle([t.ant, ...d]), answer: t.ant, word: t, trap: Object.fromEntries(t.syn.map(s => [s, 'That means the same, not the opposite.'])) };
  } },
  spell: { name: 'Spell it', blurb: 'Use the clue to write the missing word.', make(t) {
    const re = new RegExp(`\\b${t.word.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i'); if (!re.test(t.ex) || t.word.includes(' ')) return null;
    return { prompt: `<span class="vg-gap">${esc(t.ex).replace(re, m => `<b>${m[0]}${' _'.repeat(t.word.length - 1)}</b>`)}</span><small class="muted">Clue: ${esc(t.def)} (${t.word.length} letters)</small>`, typed: true, answer: t.word, word: t };
  } }
};
/** Word of the day: the same word for everyone in a year band on a given date. */
export function wordOfDay(band, date = new Date()) { const L = wordsFor(band); const d = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) / 864e5); return L[(d * 7 + band.length) % L.length]; }

/* ---------- flash cards: 5 boxes; a known card moves up a box and comes back later ---------- */
export const BOX_DAYS = [0, 1, 3, 7, 14];
export function dueCards(L, boxes, now = Date.now(), n = 10) {
  const seen = L.filter(w => boxes[w.word]).filter(w => boxes[w.word].due <= now).sort((a, b) => boxes[a.word].box - boxes[b.word].box);
  const fresh = L.filter(w => !boxes[w.word]); return [...seen, ...shuffle(fresh)].slice(0, n);
}
export function review(boxes, word, knew, now = Date.now()) { const b = boxes[word]?.box || 0; const box = knew ? Math.min(5, b + 1) : 1; boxes[word] = { box, due: now + BOX_DAYS[box - 1] * 864e5 }; return boxes[word]; }

/* ---------- UI ---------- */
const card = w => `<div class="vw"><div class="vw-h"><b class="vw-word">${esc(w.word)}</b><span class="chip">${esc(w.cls)}</span></div><p class="vw-def">${esc(w.def)}</p><p class="vw-ex">“${esc(w.ex)}”</p><p class="sm"><span class="muted">Similar:</span> ${w.syn.map(esc).join(', ')}${w.ant ? ` · <span class="muted">Opposite:</span> ${esc(w.ant)}` : ''}</p></div>`;

/**
 * Mount the vocabulary builder in `host`.
 * opts.band: 'y34' | 'y5' | 'y6' · opts.boxes(): object of flash-card boxes · opts.save(): persist · opts.earn(coins, reason): coins already scaled by WORD_COINS for the word level · opts.bandPicker
 */
export function mountWords(host, opts) {
  let band = opts.band, tab = 'today';
  const tabs = [['today', 'Word of the day'], ['cards', 'Flash cards'], ...Object.entries(GAMES).map(([k, g]) => [k, g.name]), ['list', 'All words']];
  const draw = () => {
    host.innerHTML = `<div class="vocab">${opts.bandPicker ? `<div class="vb-band" role="radiogroup" aria-label="Word level">${Object.entries(BANDS).map(([k, l]) => `<button class="pill${k === band ? ' on' : ''}" data-band="${k}" aria-pressed="${k === band}">${l}</button>`).join('')}</div>` : ''}
      <nav class="vb-tabs" aria-label="Word activities">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</nav><div class="vb-body" data-body></div></div>`;
    host.querySelectorAll('[data-band]').forEach(b => b.onclick = () => { band = b.dataset.band; draw(); });
    host.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
    const body = host.querySelector('[data-body]'); const L = wordsFor(band);
    if (tab === 'today') { const w = wordOfDay(band); body.innerHTML = `<p class="eyebrow">${BANDS[band]} · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>${card(w)}<p class="muted sm">Try to use <b>${esc(w.word)}</b> in a sentence today, out loud or in your writing.</p><button class="btn" data-add>Add to my flash cards</button>`;
      body.querySelector('[data-add]').onclick = e => { const bx = opts.boxes(); if (!bx[w.word]) { bx[w.word] = { box: 1, due: Date.now() }; opts.save(); } e.target.textContent = 'Added ✓'; e.target.disabled = true; }; }
    else if (tab === 'cards') flash(body, L);
    else if (tab === 'list') list(body, L);
    else game(body, L, GAMES[tab]);
  };
  function flash(body, L) {
    const bx = opts.boxes(); const deck = dueCards(L, bx); let i = 0, known = 0;
    const counts = [1, 2, 3, 4, 5].map(b => L.filter(w => bx[w.word]?.box === b).length);
    const show = () => {
      if (i >= deck.length) { body.innerHTML = `<div class="vg-end"><h3>Done for now 🎉</h3><p>You knew <b>${known}</b> of ${deck.length}. Cards you knew come back later; the others come back sooner.</p><button class="btn primary" data-again>Another set</button></div>`; body.querySelector('[data-again]').onclick = () => flash(body, L); if (known) opts.earn?.(known * WORD_COINS[band], 'Flash cards'); return; }
      const w = deck[i];
      body.innerHTML = `<div class="fc-meta"><span>Card ${i + 1} of ${deck.length}</span><span class="fc-boxes" title="Words in each box: box 5 means you know it really well">${counts.map((n, k) => `<i title="Box ${k + 1}: ${n} words">${n}</i>`).join('')}</span></div>
        <button class="fc" data-flip aria-label="Flip the card"><span class="fc-front"><b>${esc(w.word)}</b><small>What does it mean? Say it, then tap to check.</small></span></button>
        <div class="fc-act" hidden><button class="btn" data-no>Not yet</button><button class="btn primary" data-yes>I knew it</button></div>`;
      body.querySelector('[data-flip]').onclick = e => { e.currentTarget.outerHTML = card(w); body.querySelector('.fc-act').hidden = false; };
      body.querySelector('[data-yes]').onclick = () => { review(bx, w.word, true); known++; opts.save(); i++; show(); };
      body.querySelector('[data-no]').onclick = () => { review(bx, w.word, false); opts.save(); i++; show(); };
    };
    show();
  }
  function list(body, L) {
    body.innerHTML = `<label class="vb-search">Search<input type="search" placeholder="Find a word" data-q></label><div class="vw-list" data-wl></div>`;
    const out = body.querySelector('[data-wl]'); const fill = q => { out.innerHTML = L.filter(w => !q || w.word.includes(q) || w.def.includes(q)).sort((a, b) => a.word.localeCompare(b.word)).map(card).join('') || '<p class="muted">No words match.</p>'; };
    body.querySelector('[data-q]').oninput = e => fill(e.target.value.trim().toLowerCase()); fill('');
  }
  function game(body, L, G) {
    const qs = []; for (const t of shuffle(L)) { const q = G.make(t, L); if (q) qs.push(q); if (qs.length >= 8) break; }
    let i = 0, score = 0;
    const next = () => {
      if (i >= qs.length) { body.innerHTML = `<div class="vg-end"><h3>${score === qs.length ? 'Perfect score! 🌟' : score >= qs.length * 0.75 ? 'Great work! 🎉' : 'Good practice 👍'}</h3><p>You scored <b>${score} out of ${qs.length}</b>.</p><button class="btn primary" data-again>Play again</button></div>`; body.querySelector('[data-again]').onclick = () => game(body, L, G); if (score) opts.earn?.(score * WORD_COINS[band], G.name); return; }
      const q = qs[i];
      body.innerHTML = `<div class="vg"><div class="fc-meta"><span>${esc(G.blurb)}</span><span>${i + 1} / ${qs.length} · ⭐ ${score}</span></div><p class="vg-q">${q.prompt}</p>
        ${q.typed ? `<form class="inrow" data-tf><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer" required><button class="btn primary">Check</button></form>` : `<div class="vg-opts">${q.options.map(o => `<button class="choice" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`}<div data-fb aria-live="polite"></div></div>`;
      const done = (given, btn) => {
        const ok = given.trim().toLowerCase() === q.answer.toLowerCase(); if (ok) score++;
        body.querySelectorAll('[data-o]').forEach(b => { b.disabled = true; if (b.dataset.o === q.answer) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); });
        const tf = body.querySelector('[data-tf]'); if (tf) tf.querySelectorAll('input,button').forEach(x => { x.disabled = true; });
        body.querySelector('[data-fb]').innerHTML = `<div class="qz-fb ${ok ? 'ok' : 'no'}"><p class="qz-verdict">${ok ? '✓ Correct!' : `✗ ${esc(q.trap?.[given] || 'Not quite.')} The answer is <b>${esc(q.answer)}</b>.`}</p>${card(q.word)}<button class="btn primary" data-next>${i + 1 === qs.length ? 'See my score' : 'Next'} →</button></div>`;
        body.querySelector('[data-next]').onclick = () => { i++; next(); }; body.querySelector('[data-next]').focus({ preventScroll: true });
      };
      body.querySelectorAll('[data-o]').forEach(b => b.onclick = () => done(b.dataset.o, b));
      const tf = body.querySelector('[data-tf]'); if (tf) { tf.onsubmit = e => { e.preventDefault(); done(tf.querySelector('input').value, null); }; tf.querySelector('input').focus({ preventScroll: true }); }
    };
    if (!qs.length) body.innerHTML = '<p class="muted">Not enough words for this game at this level yet.</p>'; else next();
  }
  draw();
}
export { WORDS };
