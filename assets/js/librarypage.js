// Admin → Question library (#/admin/library): browse every topic's questions with worked solutions, write your own,
// and import or export them as a spreadsheet (CSV). Live questions are mixed into pupils' practice for that topic.
import { esc } from './util.js';
import * as st from './store.js';
import { SYLLABUS, TOPICS, question } from './data/syllabus.js';
import { SUBJECTS } from './data/exams.js';
import { SUBTOPICS } from './data/skills.js';
import { STATUSES, LEVELS, LIMITS, toQuestion, toCSV, fromCSV, CSV_EXAMPLES } from './library.js';
import { methodHTML } from './session.js';
import { $, $$, toast, modal, ask, rel } from './ui.js';

export const adminTabs = active => `<nav class="tabs admintabs" aria-label="Admin">${[['', '📊 Overview'], ['members', '👨‍👩‍👧 Members'], ['learning', '📈 Learning'], ['health', '🩺 Health'], ['activity', '🕒 Activity'], ['comms', '✉️ Emails & reminders'], ['voices', '🎙️ Voices'], ['library', '📚 Question library']].map(([k, l]) => `<a href="#/admin${k ? '/' + k : ''}" class="${active === k || (k === '' && active === 'attention') ? 'on' : ''}">${l}</a>`).join('')}</nav>`;
const topicOpts = (sel = '', all = false) => `${all ? '<option value="">All topics</option>' : '<option value="">Choose a topic…</option>'}${Object.entries(SYLLABUS).map(([s, list]) => `<optgroup label="${esc(SUBJECTS[s].name)}">${list.filter(t => !t.writing).map(t => `<option value="${t.id}"${t.id === sel ? ' selected' : ''}>${esc(t.title)}</option>`).join('')}</optgroup>`).join('')}`;
const subOpts = (topic, sel = 'core') => `<option value="core">General</option>${Object.entries(SUBTOPICS[topic] || {}).map(([k, l]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(l)}</option>`).join('')}`;
const chip = s => `<span class="chip ${s === 'live' ? 'c-good' : s === 'draft' ? 'c-due' : 'c-bad'}">${s === 'live' ? 'Live' : s === 'draft' ? 'Draft' : 'Retired'}</span>`;
const plain = h => String(h).replace(/\*\*|_{4,}/g, m => m[0] === '_' ? '____' : '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const download = (name, text, type = 'text/csv') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); };

/** How a question looks to a pupil, with the answer and worked solution underneath. */
function questionCard(q, { badge = '' } = {}) {
  return `<article class="lib-q">${badge}${q.passage ? `<details class="lib-passage"><summary>📖 ${esc(q.passage.title)}</summary><div>${q.passage.text}</div></details>` : ''}
    <div class="prompt">${q.prompt}</div>${q.visual ? `<div class="visual">${q.visual}</div>` : ''}
    ${q.choices ? `<ol class="lib-choices" type="A">${q.choices.map(c => `<li class="${c === q.answer ? 'right' : ''}">${q.pics ? c : esc(c)}${c === q.answer ? ' ✓' : q.mis?.[c] ? ` <small class="muted">(${esc(q.mis[c])})</small>` : ''}</li>`).join('')}</ol>` : `<p><b>Answer:</b> ${esc(q.answer)}${q.accept?.length ? ` <small class="muted">(also accepted: ${q.accept.map(esc).join(', ')})</small>` : ''}</p>`}
    <details class="lib-sol" open><summary>Worked solution</summary>${methodHTML(q)}</details></article>`;
}

let STATE = { topic: '', status: '', q: '', list: [] };
export async function libraryPage(root) {
  root.innerHTML = `${adminTabs('library')}<p class="muted">Loading the question library…</p>`;
  try { STATE.list = await st.libraryAll(); } catch (e) { root.innerHTML = `${adminTabs('library')}<div class="card"><p class="bad">${esc(e.message)}</p></div>`; return; }
  render(root);
}
function render(root) {
  const L = STATE.list; const n = s => L.filter(x => x.status === s).length;
  const shown = L.filter(x => (!STATE.topic || x.topic === STATE.topic) && (!STATE.status || x.status === STATE.status) && (!STATE.q || `${x.prompt} ${x.answer} ${x.passage?.title || ''}`.toLowerCase().includes(STATE.q.toLowerCase())));
  root.innerHTML = `${adminTabs('library')}
  <div class="page-h"><p class="eyebrow">Admin</p><h1>Question library</h1><p class="muted">Every topic's built-in questions with worked solutions, plus the questions you write. <b>Live</b> questions join pupils' practice for their topic and level, more often the more a topic has (up to half its questions), and count towards mastery, gaps and readiness like any other question.${st.serverMode() ? '' : ' <b>Preview:</b> questions are saved in this browser only. On the live site they are saved on the server for every family.'}</p></div>
  <section class="atiles">${[[L.length, 'Your questions'], [n('live'), 'Live'], [n('draft'), 'Drafts'], [n('retired'), 'Retired']].map(([v, l]) => `<div class="atile"><b>${v}</b><span>${l}</span></div>`).join('')}</section>
  <section class="card"><div class="row-between"><h3>✍️ Your questions</h3><div class="cta"><button class="btn primary sm" data-new>+ Add a question</button><button class="btn sm" data-import>⬆️ Import spreadsheet</button><button class="btn sm ghost" data-export ${L.length ? '' : 'disabled'}>⬇️ Download all (CSV)</button><button class="btn sm ghost" data-template>Template</button></div></div>
    <div class="lib-filters"><label>Topic<select data-ftopic>${topicOpts(STATE.topic, true)}</select></label><label>Status<select data-fstatus><option value="">Any</option>${Object.keys(STATUSES).map(s => `<option value="${s}"${s === STATE.status ? ' selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select></label><label class="grow">Search<input type="search" data-fq value="${esc(STATE.q)}" placeholder="Words in the question or answer"></label></div>
    ${shown.length ? `<div class="scrollx"><table class="atable lib-table"><thead><tr><th>Topic</th><th>Level</th><th>Question</th><th>Answer</th><th>Status</th><th>Updated</th><th></th></tr></thead><tbody>${shown.map(x => `<tr><td>${esc(TOPICS[x.topic]?.title || x.topic)}<br><small class="muted">${esc(SUBTOPICS[x.topic]?.[x.sub] || 'General')}</small></td><td>${x.level}</td><td>${esc(plain(x.prompt).slice(0, 110))}${plain(x.prompt).length > 110 ? '…' : ''}${x.passage ? `<br><small class="muted">📖 ${esc(x.passage.title)}</small>` : ''}</td><td>${esc(x.answer)}</td><td>${chip(x.status)}</td><td>${x.updated ? rel(x.updated) : ''}</td><td class="nowrap"><button class="btn sm" data-edit="${x.id}">Edit</button> <button class="btn sm ghost" data-copy="${x.id}" title="Make a copy to edit">Copy</button></td></tr>`).join('')}</tbody></table></div>`
      : `<p class="muted">${L.length ? 'No questions match these filters.' : 'No questions yet. Add one, or import a spreadsheet: download the template to see the columns.'}</p>`}
  </section>
  <section class="card"><h3>📚 Built-in questions</h3><p class="muted sm">Built-in questions are generated fresh each time, so every pupil gets new numbers and wordings. Pick a topic to see examples with their worked solutions.</p>
    <div class="lib-filters"><label class="grow">Topic<select data-btopic>${topicOpts('', false)}</select></label><label>Level<select data-blevel>${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}"${k === '2' ? ' selected' : ''}>${l}</option>`).join('')}</select></label><button class="btn sm" data-bgen>Show 5 examples</button></div><div data-bout></div></section>`;
  const reload = () => libraryPage(root);
  $('[data-ftopic]', root).onchange = e => { STATE.topic = e.target.value; render(root); };
  $('[data-fstatus]', root).onchange = e => { STATE.status = e.target.value; render(root); };
  const fq = $('[data-fq]', root); let t; fq.oninput = () => { clearTimeout(t); t = setTimeout(() => { STATE.q = fq.value; render(root); const i = $('[data-fq]', root); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  $('[data-new]', root).onclick = () => editor(null, reload);
  $$('[data-edit]', root).forEach(b => b.onclick = () => editor(L.find(x => x.id === b.dataset.edit), reload));
  $$('[data-copy]', root).forEach(b => b.onclick = () => { const x = L.find(y => y.id === b.dataset.copy); editor({ ...x, id: null, status: 'draft' }, reload); });
  $('[data-export]', root).onclick = () => download(`kiteprep-questions-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(L));
  $('[data-template]', root).onclick = () => download('kiteprep-questions-template.csv', toCSV(CSV_EXAMPLES));
  $('[data-import]', root).onclick = () => importer(reload);
  $('[data-bgen]', root).onclick = () => {
    const topic = $('[data-btopic]', root).value; if (!topic) return toast('Choose a topic first.', 'bad'); const lv = +$('[data-blevel]', root).value;
    const qs = []; for (let i = 0; i < 30 && qs.length < 5; i++) { const q = TOPICS[topic].gen(lv); if (q && !qs.some(o => o.prompt === q.prompt)) qs.push(q); }
    $('[data-bout]', root).innerHTML = `<div class="lib-grid">${qs.map(q => questionCard(q, { badge: `<p class="eyebrow">${esc(TOPICS[topic].title)} · ${esc(SUBTOPICS[topic]?.[q.sub] || 'General')} · ${LEVELS[lv]}</p>` })).join('')}</div><p class="muted sm">Spotted a problem with a built-in question? Note it in the content review spreadsheet, or write a better version above.</p>`;
  };
}

/* ---------- add / edit a question ---------- */
function editor(x, done) {
  const v = x || { topic: STATE.topic || '', sub: 'core', level: 2, type: 'mc', prompt: '', answer: '', wrong: [], accept: [], explain: [], passage: null, status: 'draft' };
  const m = modal(`<h2>${x?.id ? 'Edit question' : 'Add a question'}</h2>
  <form class="form lib-form" data-lf>
    <div class="row3"><label>Topic<select name="topic" required>${topicOpts(v.topic)}</select></label><label>Subtopic<select name="sub">${subOpts(v.topic, v.sub)}</select></label><label>Level<select name="level">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}"${+k === +v.level ? ' selected' : ''}>${k}: ${l}</option>`).join('')}</select></label></div>
    <fieldset class="seg"><legend>Answer type</legend><label class="chk"><input type="radio" name="type" value="mc"${v.type !== 'input' ? ' checked' : ''}> Multiple choice</label><label class="chk"><input type="radio" name="type" value="input"${v.type === 'input' ? ' checked' : ''}> Typed answer</label></fieldset>
    <label>Question<textarea name="prompt" rows="3" maxlength="${LIMITS.prompt}" required placeholder="e.g. What is **3/4** of 36?">${esc(v.prompt)}</textarea><small class="muted">**bold**, ____ for a gap, and new lines are kept.</small></label>
    <label>Correct answer<input name="answer" maxlength="${LIMITS.answer}" required value="${esc(v.answer)}"></label>
    <label data-mc><span>Wrong answers: one per line, at least 2 (optional: add <code>||</code> and the mistake it shows)</span><textarea name="wrong" rows="4" placeholder="9 || Finds 1/4 but forgets to multiply by 3&#10;12&#10;48">${esc((v.wrong || []).map(w => w.text + (w.why ? ` || ${w.why}` : '')).join('\n'))}</textarea></label>
    <label data-in hidden>Other accepted answers: one per line (optional)<textarea name="accept" rows="2" placeholder="27.0">${esc((v.accept || []).join('\n'))}</textarea></label>
    <label>Worked solution: one step per line<textarea name="explain" rows="4" required placeholder="Divide by the bottom number: 36 ÷ 4 = 9.&#10;Multiply by the top number: 9 × 3 = **27**.">${esc((v.explain || []).join('\n'))}</textarea></label>
    <details${v.passage ? ' open' : ''}><summary>Reading passage (for comprehension questions)</summary><label>Passage title<input name="ptitle" maxlength="${LIMITS.title}" value="${esc(v.passage?.title || '')}"></label><label>Passage text (leave a blank line between paragraphs)<textarea name="ptext" rows="6" maxlength="${LIMITS.passage}">${esc(v.passage?.text || '')}</textarea></label></details>
    <label>Status<select name="status">${Object.entries(STATUSES).map(([k, l]) => `<option value="${k}"${k === v.status ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <p class="err" hidden></p>
    <div class="cta"><button class="btn primary">${x?.id ? 'Save changes' : 'Save question'}</button>${x?.id ? '<button type="button" class="btn danger" data-del>Delete</button>' : ''}</div>
  </form><h3>Preview</h3><div data-prev class="lib-preview"></div>`, { wide: true });
  const f = m.el.querySelector('[data-lf]'); const err = m.el.querySelector('.err');
  const read = () => { const d = new FormData(f); return { topic: d.get('topic'), sub: d.get('sub'), level: +d.get('level'), type: d.get('type'), prompt: d.get('prompt'), answer: d.get('answer'), wrong: d.get('wrong'), accept: d.get('accept'), explain: d.get('explain'), passage: d.get('ptext') ? { title: d.get('ptitle'), text: d.get('ptext') } : null, status: d.get('status') }; };
  const preview = () => {
    const typed = f.type.value === 'input'; f.querySelector('[data-mc]').hidden = typed; f.querySelector('[data-in]').hidden = !typed;
    const r = read(); const wrong = String(r.wrong || '').split('\n').map(l => { const [text, why] = l.split('||'); return { text: (text || '').trim(), why: (why || '').trim() }; }).filter(w => w.text);
    const q = toQuestion({ ...r, wrong, accept: String(r.accept || '').split('\n').map(s => s.trim()).filter(Boolean), explain: String(r.explain || '').split('\n').filter(s => s.trim()), passage: r.passage && r.passage.text ? r.passage : null }, { shuffle: a => a });
    m.el.querySelector('[data-prev]').innerHTML = r.prompt ? questionCard(q) : '<p class="muted">Start typing to see how pupils will see it.</p>';
  };
  f.topic.onchange = () => { f.sub.innerHTML = subOpts(f.topic.value); preview(); };
  f.addEventListener('input', preview); preview();
  f.onsubmit = async e => { e.preventDefault(); err.hidden = true; const b = f.querySelector('button.primary'); b.disabled = true;
    try { await st.librarySave(read(), x?.id || null); m.close(); toast(x?.id ? 'Question saved ✓' : 'Question added ✓'); done(); }
    catch (ex) { err.hidden = false; err.textContent = ex.message; b.disabled = false; } };
  const del = m.el.querySelector('[data-del]'); if (del) del.onclick = () => ask('This removes the question for good. To hide it but keep it, set its status to Retired instead.', { title: 'Delete this question?', ok: 'Delete', danger: true }).then(async y => { if (!y) return; try { await st.libraryDelete(x.id); m.close(); toast('Question deleted'); done(); } catch (ex) { toast(ex.message, 'bad'); } });
}

/* ---------- import a spreadsheet (CSV) ---------- */
function importer(done) {
  const m = modal(`<h2>Import questions from a spreadsheet</h2>
    <ol class="sm"><li>Download the <b>template</b> (it has the columns and two examples), or <b>Download all</b> to edit your existing questions.</li><li>Fill it in with Excel, Google Sheets or Numbers. Topic codes are listed below. Keep the <code>id</code> column to update a question; leave it empty for a new one.</li><li>Save as <b>CSV</b> and choose the file here. Every row is checked; rows with problems are listed and not imported.</li></ol>
    <label class="btn">Choose a CSV file<input type="file" accept=".csv,text/csv" data-file hidden></label><div data-res></div>
    <details><summary>Topic and subtopic codes</summary><div class="scrollx"><table class="atable"><thead><tr><th>Topic code</th><th>Topic</th><th>Subtopic codes</th></tr></thead><tbody>${Object.values(TOPICS).filter(t => !t.writing).map(t => `<tr><td><code>${t.id}</code></td><td>${esc(t.title)}</td><td>${['core', ...Object.keys(SUBTOPICS[t.id] || {})].map(k => `<code>${k}</code>`).join(' ')}</td></tr>`).join('')}</tbody></table></div><p class="muted sm">Level: 1 = Years 3–4, 2 = Year 5, 3 = Year 6 / stretch. Type: <code>choice</code> or <code>typed</code>. Status: <code>live</code>, <code>draft</code> or <code>retired</code>. In a wrong answer, add <code>|| mistake</code> to explain the mix-up. Solution steps: one per line in the cell.</p></details>`, { wide: true });
  m.el.querySelector('[data-file]').onchange = async e => {
    const file = e.target.files[0]; if (!file) return; const out = m.el.querySelector('[data-res]'); out.innerHTML = '<p class="muted">Checking…</p>';
    const { questions, errors } = fromCSV(await file.text());
    if (errors.length) { out.innerHTML = `<p class="bad">${esc(errors[0])}</p>`; return; }
    try { const r = await st.libraryImport(questions);
      out.innerHTML = `<p><b>${r.added}</b> added, <b>${r.updated}</b> updated${r.errors.length ? `, <b class="bad">${r.errors.length}</b> with problems:` : '. ✓'}</p>${r.errors.length ? `<ul class="sm">${r.errors.slice(0, 50).map(x => `<li>Row ${x.row}: ${esc(x.message)}</li>`).join('')}</ul>` : ''}`;
      if (r.added || r.updated) done(); }
    catch (ex) { out.innerHTML = `<p class="bad">${esc(ex.message)}</p>`; }
  };
}
