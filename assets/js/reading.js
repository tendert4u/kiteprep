// Reading corner: books of the month, the child's own reading log (books, new words, things learned, favourite lines),
// a word bank with practice, and the parent's view with advice. Everything lives in the child's record (c.reading),
// so it syncs to the server like the rest of their work.
import { esc, uid } from './util.js';
import * as st from './store.js';
import { toast, go, ask, $, $$, date, rel } from './ui.js';
import { BOOKS, BANDS, bandOf, booksOfMonth, TIPS_FOR_GROWN_UPS } from './data/books.js';

const LIMITS = { books: 300, words: 1500, notes: 60, text: 600 };
const clip = (s, n = LIMITS.text) => String(s || '').trim().slice(0, n);
export function readingOf(c) { return c.reading ||= { books: [], words: [], earned: {} }; }
/** Coins for reading, capped per day so it rewards real reading rather than typing. */
function reward(c, kind, coins, cap, reason) {
  const R = readingOf(c); const d = new Date().toDateString(); if (R.earned.day !== d) R.earned = { day: d };
  if ((R.earned[kind] || 0) >= cap) return 0; R.earned[kind] = (R.earned[kind] || 0) + 1; st.earn(c, coins, reason); return coins;
}
export function addBook(c, { title, author = '', status = 'reading', fromList = false, byParent = false }) {
  const R = readingOf(c); if (R.books.length >= LIMITS.books) throw new Error('Your bookshelf is full!');
  const t = clip(title, 120); if (!t) throw new Error('Please type the book\'s title.');
  if (R.books.some(b => b.title.toLowerCase() === t.toLowerCase() && b.status !== 'finished')) throw new Error('That book is already on your shelf.');
  const b = { id: uid('bk_'), title: t, author: clip(author, 80), status, pages: 0, rating: 0, summary: '', quote: '', notes: [], added: Date.now(), started: status === 'reading' ? Date.now() : null, finished: null, fromList, byParent };
  R.books.unshift(b); st.persist(); return b;
}
export function addWord(c, { word, meaning = '', sentence = '', bookId = null }) {
  const R = readingOf(c); if (R.words.length >= LIMITS.words) throw new Error('Your word bank is full!');
  const w = clip(word, 40).toLowerCase(); if (!w) throw new Error('Type the new word first.');
  if (R.words.some(x => x.word === w)) throw new Error(`"${w}" is already in your word bank.`);
  const x = { id: uid('w_'), word: w, meaning: clip(meaning, 200), sentence: clip(sentence, 200), bookId, at: Date.now(), score: 0, seen: 0 }; R.words.unshift(x);
  const coins = reward(c, 'words', 5, 10, 'New words collected'); st.persist(); return { word: x, coins };
}
const stars = (n, attr = '') => [1, 2, 3, 4, 5].map(i => `<button class="star${i <= n ? ' on' : ''}" ${attr}="${i}" aria-label="${i} star${i > 1 ? 's' : ''}">★</button>`).join('');
const bookTitle = (c, id) => readingOf(c).books.find(b => b.id === id)?.title || '';

/* ---------- pupil ---------- */
export function kidReading(root, c, nav, view = 'month', arg = null) {
  const R = readingOf(c); const band = bandOf(c.year); const bm = booksOfMonth(band);
  const tabs = [['month', '🌟 This month'], ['books', `📚 My books (${R.books.length})`], ['words', `🔤 Word bank (${R.words.length})`], ['practise', '🎯 Practise words']];
  const head = `${nav}<div class="page-h"><p class="eyebrow">Reading corner</p><h1>📖 My reading</h1><p class="muted">Readers become great writers. Read every day, collect new words, and write down what you learn.</p></div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<a role="tab" aria-selected="${k === view}" class="${k === view || (view === 'book' && k === 'books') ? 'on' : ''}" href="#/kid/reading/${k}">${l}</a>`).join('')}</div>`;
  const finished = R.books.filter(b => b.status === 'finished').length, reading = R.books.filter(b => b.status === 'reading');
  if (view === 'book') return bookPage(root, c, head, arg);
  if (view === 'books') {
    root.innerHTML = `${head}<section class="card"><h3>Add a book I'm reading</h3><form class="form inline-form" data-addbook><label>Title<input name="title" required maxlength="120" placeholder="e.g. The Explorer"></label><label>Author<input name="author" maxlength="80" placeholder="e.g. Katherine Rundell"></label>
      <label>Status<select name="status"><option value="reading">Reading now</option><option value="want">Want to read</option><option value="finished">Finished</option></select></label><button class="btn primary">Add to my shelf</button></form></section>
      ${['reading', 'want', 'finished'].map(s => { const list = R.books.filter(b => b.status === s); return list.length ? `<section class="card"><h3>${s === 'reading' ? '📖 Reading now' : s === 'want' ? '🔖 Want to read' : `✅ Finished (${list.length})`}</h3><div class="shelf">${list.map(b => `<a class="bookcard" href="#/kid/reading/book/${b.id}"><b>${esc(b.title)}</b><small>${esc(b.author || '')}</small><span class="muted sm">${R.words.filter(w => w.bookId === b.id).length} words · ${b.notes.length} notes${b.rating ? ' · ' + '★'.repeat(b.rating) : ''}${b.byParent ? ' · suggested by your grown-up' : ''}</span></a>`).join('')}</div></section>` : ''; }).join('') || '<div class="card empty"><p>Your shelf is empty. Add the book you\'re reading, or pick one from <a class="link" href="#/kid/reading/month">this month\'s books</a>.</p></div>'}`;
    $('[data-addbook]', root).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); try { const b = addBook(c, { title: d.get('title'), author: d.get('author'), status: d.get('status') }); toast(`📚 Added ${esc(b.title)}`); go(`#/kid/reading/book/${b.id}`); } catch (x) { toast(x.message, 'bad'); } };
    return;
  }
  if (view === 'words') {
    root.innerHTML = `${head}<section class="card"><h3>Add a new word</h3><form class="form wordform" data-addword><label>New word<input name="word" required maxlength="40" placeholder="e.g. bewildered"></label><label>What it means<input name="meaning" maxlength="200" placeholder="e.g. very confused"></label>
      <label>My own sentence<input name="sentence" maxlength="200" placeholder="e.g. I was bewildered by the maze."></label><label>From the book<select name="book"><option value="">(not from a book)</option>${R.books.map(b => `<option value="${b.id}">${esc(b.title)}</option>`).join('')}</select></label><button class="btn primary">Save word (+5 🪙)</button></form>
      <p class="muted sm">Tip: work out the meaning from the sentence first, then check it in a dictionary. Using the word in your own sentence helps you remember it.</p></section>
      <section class="card"><div class="row-between"><h3>My word bank</h3>${R.words.length ? '<a class="btn sm" href="#/kid/reading/practise">🎯 Practise</a>' : ''}</div>${R.words.length ? `<div class="scrollx"><table class="ptable wordtable"><thead><tr><th>Word</th><th>Meaning</th><th>My sentence</th><th>Book</th><th></th></tr></thead><tbody>${R.words.map(w => `<tr><td><b>${esc(w.word)}</b>${w.score >= 3 ? ' ⭐' : ''}</td><td>${esc(w.meaning)}</td><td class="muted">${esc(w.sentence)}</td><td class="muted sm">${esc(bookTitle(c, w.bookId))}</td><td><button class="btn sm ghost" data-delword="${w.id}" aria-label="Remove ${esc(w.word)}">✕</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No words yet. Every time you meet a word you don\'t know, add it here!</p>'}</section>`;
    $('[data-addword]', root).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); try { const r = addWord(c, { word: d.get('word'), meaning: d.get('meaning'), sentence: d.get('sentence'), bookId: d.get('book') || null }); toast(`🔤 "${esc(r.word.word)}" saved${r.coins ? ` · +${r.coins} 🪙` : ''}`); kidReading(root, c, nav, 'words'); } catch (x) { toast(x.message, 'bad'); } };
    $$('[data-delword]', root).forEach(b => b.onclick = () => { R.words = R.words.filter(w => w.id !== b.dataset.delword); st.persist(); kidReading(root, c, nav, 'words'); });
    return;
  }
  if (view === 'practise') return practise(root, c, head, nav);
  // This month
  const onShelf = t => R.books.some(b => b.title.toLowerCase() === t.toLowerCase());
  root.innerHTML = `${head}<div class="two">
    <section class="card"><h3>📅 Books of the month · ${esc(bm.month)}</h3><p class="muted sm">Chosen for ${BANDS[band]}. Pick one, or keep reading your own book!</p>
      <div class="picks">${[...bm.picks, bm.news].map((b, i) => `<div class="pick"><b>${esc(b.title)}</b><small>${esc(b.author)} · ${esc(b.genre)}</small><p class="sm">${esc(b.why)}</p>${onShelf(b.title) ? '<span class="chip c-done">On my shelf ✓</span>' : `<button class="btn sm" data-pick="${i}">+ Add to my shelf</button>`}</div>`).join('')}</div></section>
    <section class="card"><h3>🔤 Word challenge: ${esc(bm.words.theme)}</h3><p>This month, collect words about <b>${esc(bm.words.theme.replace(/^Words for /, '').toLowerCase())}</b> from your reading. Here are some to start you off:</p>
      <p class="wordchips">${bm.words.examples.map(w => `<span>${esc(w)}</span>`).join('')}</p><a class="btn primary sm" href="#/kid/reading/words">Add a word I found</a>
      <h4 style="margin-top:16px">My reading this month</h4><div class="stats"><div><b>${reading.length}</b><small>Reading now</small></div><div><b>${R.books.filter(b => b.finished && Date.now() - b.finished < 31 * 864e5).length}</b><small>Finished</small></div><div><b>${R.words.filter(w => Date.now() - w.at < 31 * 864e5).length}</b><small>New words</small></div></div></section></div>
    ${reading.length ? `<section class="card"><h3>📖 Carry on reading</h3><div class="shelf">${reading.map(b => `<a class="bookcard" href="#/kid/reading/book/${b.id}"><b>${esc(b.title)}</b><small>${esc(b.author)}</small><span class="muted sm">${b.pages ? `Page ${b.pages} · ` : ''}add words and what you learned →</span></a>`).join('')}</div></section>` : ''}
    <section class="card"><h3>More great books for ${BANDS[band]}</h3><ul class="ticks booklist">${BOOKS[band].map(b => `<li><b>${esc(b.title)}</b> by ${esc(b.author)} <span class="muted sm">· ${esc(b.why)}</span></li>`).join('')}</ul></section>`;
  const all = [...bm.picks, bm.news];
  $$('[data-pick]', root).forEach(b => b.onclick = () => { const p = all[+b.dataset.pick]; try { addBook(c, { title: p.title, author: p.author, status: 'want', fromList: true }); toast(`🔖 ${esc(p.title)} is on your shelf`); kidReading(root, c, nav, 'month'); } catch (x) { toast(x.message, 'bad'); } });
}

function bookPage(root, c, head, id) {
  const R = readingOf(c); const b = R.books.find(x => x.id === id); if (!b) return go('#/kid/reading/books');
  const words = R.words.filter(w => w.bookId === b.id);
  root.innerHTML = `${head}<p class="crumb"><a class="link" href="#/kid/reading/books">← My books</a></p>
    <section class="card bookhead"><div><h2>${esc(b.title)}</h2><p class="muted">${esc(b.author)}${b.started ? ` · started ${date(b.started)}` : ''}${b.finished ? ` · finished ${date(b.finished)}` : ''}</p></div>
      <div class="bookctl"><label>Status<select data-status><option value="want"${b.status === 'want' ? ' selected' : ''}>Want to read</option><option value="reading"${b.status === 'reading' ? ' selected' : ''}>Reading now</option><option value="finished"${b.status === 'finished' ? ' selected' : ''}>Finished</option></select></label>
      <label>Page I'm on<input type="number" min="0" max="5000" data-pages value="${b.pages || ''}"></label><div><span class="muted sm">My rating</span><div class="stars">${stars(b.rating, 'data-rate')}</div></div></div></section>
    <div class="two">
      <section class="card"><h3>🔤 New words from this book (${words.length})</h3><form class="form wordform" data-bookword><label>Word<input name="word" required maxlength="40"></label><label>Meaning<input name="meaning" maxlength="200"></label><label>My sentence<input name="sentence" maxlength="200"></label><button class="btn primary sm">Save word</button></form>
        ${words.length ? `<ul class="wordlist">${words.map(w => `<li><b>${esc(w.word)}</b>${w.meaning ? `: ${esc(w.meaning)}` : ''}${w.sentence ? `<br><small class="muted">"${esc(w.sentence)}"</small>` : ''}</li>`).join('')}</ul>` : ''}</section>
      <section class="card"><h3>💡 Things I learned</h3><p class="muted sm">Facts, ideas, how a character changed, a clever way the writer described something…</p><form class="form" data-note><label class="sr-only" for="nt">Something I learned</label><textarea id="nt" name="text" maxlength="${LIMITS.text}" rows="3" required placeholder="e.g. I learned that the Amazon is home to pink river dolphins."></textarea><button class="btn primary sm">Add note</button></form>
        ${b.notes.length ? `<ul class="notelist">${b.notes.map(n => `<li>${esc(n.text)} <small class="muted">${rel(n.at)}</small> <button class="btn sm ghost" data-delnote="${n.id}" aria-label="Remove note">✕</button></li>`).join('')}</ul>` : ''}</section></div>
    <div class="two"><section class="card"><h3>📝 What happened (in my own words)</h3><textarea data-summary rows="5" maxlength="${LIMITS.text}" placeholder="Summarise the story so far in 3 or 4 sentences.">${esc(b.summary)}</textarea><button class="btn sm" data-savesum>Save</button></section>
      <section class="card"><h3>✨ My favourite line</h3><textarea data-quote rows="3" maxlength="300" placeholder="Copy a sentence you loved, and say why.">${esc(b.quote)}</textarea><button class="btn sm" data-savequote>Save</button>
      <p style="margin-top:12px"><button class="btn sm ghost" data-delbook>Remove this book</button></p></section></div>`;
  const save = (msg = 'Saved ✓') => { st.persist(); toast(msg); };
  $('[data-status]', root).onchange = e => { const v = e.target.value; const was = b.status; b.status = v; if (v === 'reading' && !b.started) b.started = Date.now(); if (v === 'finished' && was !== 'finished') { b.finished = Date.now(); if (!b.rewarded) { b.rewarded = true; st.earn(c, 30, `Finished a book: ${b.title}`, 3); toast(`🎉 You finished ${esc(b.title)}! +30 🪙`, 'gold'); } } save(); bookPage(root, c, head, id); };
  $('[data-pages]', root).onchange = e => { b.pages = Math.max(0, Math.min(5000, +e.target.value || 0)); save(); };
  $$('[data-rate]', root).forEach(s => s.onclick = () => { b.rating = +s.dataset.rate; save('Rating saved ✓'); bookPage(root, c, head, id); });
  $('[data-bookword]', root).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); try { const r = addWord(c, { word: d.get('word'), meaning: d.get('meaning'), sentence: d.get('sentence'), bookId: b.id }); toast(`🔤 "${esc(r.word.word)}" saved${r.coins ? ` · +${r.coins} 🪙` : ''}`); bookPage(root, c, head, id); } catch (x) { toast(x.message, 'bad'); } };
  $('[data-note]', root).onsubmit = e => { e.preventDefault(); const t = clip(new FormData(e.target).get('text')); if (!t) return; if (b.notes.length >= LIMITS.notes) return toast('That\'s a lot of notes! Remove an old one first.', 'bad'); b.notes.unshift({ id: uid('n_'), text: t, at: Date.now() }); const k = reward(c, 'notes', 3, 5, 'Reading notes'); save(k ? `💡 Note saved · +${k} 🪙` : '💡 Note saved'); bookPage(root, c, head, id); };
  $$('[data-delnote]', root).forEach(x => x.onclick = () => { b.notes = b.notes.filter(n => n.id !== x.dataset.delnote); save('Removed'); bookPage(root, c, head, id); });
  $('[data-savesum]', root).onclick = () => { b.summary = clip($('[data-summary]', root).value); save(); };
  $('[data-savequote]', root).onclick = () => { b.quote = clip($('[data-quote]', root).value, 300); save(); };
  $('[data-delbook]', root).onclick = async () => { if (!(await ask(`Remove "${esc(b.title)}" from your shelf? Words you saved stay in your word bank.`, { ok: 'Remove', danger: true }))) return; R.books = R.books.filter(x => x.id !== b.id); R.words.forEach(w => { if (w.bookId === b.id) w.bookId = null; }); st.persist(); go('#/kid/reading/books'); };
}

/* Word practice: meaning → word (multiple choice when there are 4+ words), otherwise flashcards. Words you know well come up less. */
function practise(root, c, head, nav) {
  const R = readingOf(c);
  if (!R.words.length) { root.innerHTML = `${head}<div class="card empty"><p>Add some words to your word bank first, then practise them here.</p><a class="btn primary" href="#/kid/reading/words">Go to my word bank</a></div>`; return; }
  const pickWord = () => R.words.slice().sort((a, b) => (a.score - b.score) || ((a.last || 0) - (b.last || 0)))[Math.floor(Math.random() * Math.min(4, R.words.length))];
  let done = 0, right = 0;
  const next = () => {
    const w = pickWord(); w.seen = (w.seen || 0) + 1; w.last = Date.now(); const canMC = R.words.filter(x => x.meaning).length >= 4 && w.meaning;
    const opts = canMC ? [w, ...R.words.filter(x => x.id !== w.id && x.meaning).sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5) : null;
    root.innerHTML = `${head}<section class="card practisecard"><p class="eyebrow">Word ${done + 1} · ${right} right so far</p>
      ${canMC ? `<h2>Which word means…</h2><p class="bigmeaning">"${esc(w.meaning)}"</p><div class="choices">${opts.map(o => `<button class="choice" data-w="${o.id}">${esc(o.word)}</button>`).join('')}</div>`
        : `<h2 class="bigword">${esc(w.word)}</h2><p class="muted">Say what it means, and use it in a sentence. Then check.</p><div data-reveal hidden><p><b>${esc(w.meaning || '(no meaning saved yet)')}</b></p>${w.sentence ? `<p class="muted">"${esc(w.sentence)}"</p>` : ''}<div class="cta"><button class="btn primary" data-knew>✓ I knew it</button><button class="btn" data-notyet>Not yet</button></div></div><button class="btn primary" data-show>Show me</button>`}
      <p class="muted sm" style="margin-top:14px"><a class="link" href="#/kid/reading/words">Finish practising</a></p></section>`;
    const mark = ok => { done++; if (ok) { right++; w.score = Math.min(5, (w.score || 0) + 1); } else w.score = 0; if (done % 5 === 0) { const k = reward(c, 'practise', 5, 4, 'Word practice'); if (k) toast(`🎯 +${k} 🪙 for practising`); } st.persist(); setTimeout(next, ok ? 500 : 1300); };
    if (canMC) $$('[data-w]', root).forEach(b => b.onclick = () => { const ok = b.dataset.w === w.id; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) $(`[data-w="${w.id}"]`, root).classList.add('right'); $$('[data-w]', root).forEach(x => x.disabled = true); mark(ok); });
    else { $('[data-show]', root).onclick = e => { e.target.hidden = true; $('[data-reveal]', root).hidden = false; }; $('[data-knew]', root).onclick = () => mark(true); $('[data-notyet]', root).onclick = () => mark(false); }
  };
  void nav; next();
}

/* ---------- parent ---------- */
export function parentReading(T, c) {
  const R = readingOf(c); const band = bandOf(c.year); const bm = booksOfMonth(band); const month = Date.now() - 31 * 864e5;
  const fin = R.books.filter(b => b.status === 'finished'), now = R.books.filter(b => b.status === 'reading');
  T.innerHTML = `<div class="two"><section class="card"><h3>📖 ${esc(c.name)}'s reading</h3><div class="stats"><div><b>${now.length}</b><small>Reading now</small></div><div><b>${fin.length}</b><small>Books finished</small></div><div><b>${R.words.length}</b><small>Words in the word bank</small></div><div><b>${R.words.filter(w => w.at >= month).length}</b><small>New words (30 days)</small></div></div>
      ${now.length ? `<p><b>Reading now:</b> ${now.map(b => `${esc(b.title)}${b.pages ? ` (page ${b.pages})` : ''}`).join(', ')}</p>` : '<p class="muted">Not reading a book in Studywise yet. Suggest one below!</p>'}</section>
    <section class="card"><h3>📅 Books of the month · ${esc(bm.month)}</h3><p class="muted sm">For ${BANDS[band]}. "Suggest" puts the book on ${esc(c.name)}'s "want to read" shelf.</p>${[...bm.picks, bm.news].map((b, i) => `<div class="pick"><b>${esc(b.title)}</b> <small class="muted">${esc(b.author)}</small><p class="sm">${esc(b.why)}</p><button class="btn sm" data-suggest="${i}">Suggest to ${esc(c.name)}</button></div>`).join('')}
      <p class="sm"><b>Word challenge:</b> ${esc(bm.words.theme)} (e.g. ${bm.words.examples.slice(0, 3).map(esc).join(', ')}).</p></section></div>
    <section class="card"><h3>🔤 Word bank</h3>${R.words.length ? `<div class="scrollx"><table class="ptable"><thead><tr><th>Word</th><th>Meaning</th><th>Sentence</th><th>Book</th><th>Added</th></tr></thead><tbody>${R.words.slice(0, 100).map(w => `<tr><td><b>${esc(w.word)}</b>${w.score >= 3 ? ' ⭐' : ''}</td><td>${esc(w.meaning)}</td><td class="muted">${esc(w.sentence)}</td><td class="muted sm">${esc(bookTitle(c, w.bookId))}</td><td class="muted sm">${date(w.at)}</td></tr>`).join('')}</tbody></table></div><p class="muted sm">⭐ = practised and known. Try using these words at home this week.</p>` : '<p class="muted">No words yet.</p>'}</section>
    ${R.books.some(b => b.notes.length || b.summary || b.quote) ? `<section class="card"><h3>💡 What ${esc(c.name)} has learned from books</h3>${R.books.filter(b => b.notes.length || b.summary || b.quote).map(b => `<div class="booknotes"><h4>${esc(b.title)}${b.rating ? ` <span class="muted">${'★'.repeat(b.rating)}</span>` : ''}</h4>${b.summary ? `<p><b>Summary:</b> ${esc(b.summary)}</p>` : ''}${b.quote ? `<p><b>Favourite line:</b> <i>${esc(b.quote)}</i></p>` : ''}${b.notes.length ? `<ul>${b.notes.map(n => `<li>${esc(n.text)}</li>`).join('')}</ul>` : ''}</div>`).join('')}</section>` : ''}
    <section class="card"><h3>👪 How to build vocabulary at home</h3><ul class="ticks">${TIPS_FOR_GROWN_UPS.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <details><summary><b>Recommended books for ${BANDS[band]}</b></summary><ul class="ticks booklist">${BOOKS[band].map(b => `<li><b>${esc(b.title)}</b> by ${esc(b.author)} <span class="muted sm">· ${esc(b.why)}</span></li>`).join('')}</ul></details>
      ${Object.keys(BOOKS).filter(k => k !== band).map(k => `<details><summary>Books for ${BANDS[k]}</summary><ul class="ticks booklist">${BOOKS[k].map(b => `<li><b>${esc(b.title)}</b> by ${esc(b.author)}</li>`).join('')}</ul></details>`).join('')}</section>`;
  const all = [...bm.picks, bm.news];
  $$('[data-suggest]', T).forEach(b => b.onclick = () => { const p = all[+b.dataset.suggest]; try { addBook(c, { title: p.title, author: p.author, status: 'want', fromList: true, byParent: true }); toast(`🔖 Suggested ${esc(p.title)} to ${esc(c.name)}`); parentReading(T, c); } catch (x) { toast(x.message, 'bad'); } });
}
