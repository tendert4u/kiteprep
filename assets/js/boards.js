// KitePrep pages around the whiteboard: the pupil's boards and lesson history, Pip's "Your turn!" challenge
// (with "Check my working"), and the parent's read-only view. This is the glue between the independent
// whiteboard module, the AI check endpoint and the learner model.
import { esc, strip } from './util.js';
import { TOPICS, question } from './data/syllabus.js';
import * as st from './store.js';
import * as api from './api.js';
import { toast, go, ask, $, date, rel } from './ui.js';
import { isCorrect, hintsFor, methodHTML } from './session.js';
import { renderDiagram } from './diagrams.js';
import { fixVideo, playVideo, confetti, tutorName } from './tutor.js';
import { mountWhiteboard } from './whiteboard/board.js';
import { createDoc } from './whiteboard/model.js';
import { localStorageAdapter, serverStorageAdapter } from './whiteboard/storage.js';

export const boardStorage = () => st.serverMode() ? serverStorageAdapter : localStorageAdapter;
const SHAPE_FIRST = new Set(['rect', 'tri-area', 'cuboid', 'lshape', 'line-angles', 'iso', 'polygon', 'tri-angles']);
const STATUS = { correct: ['✅', 'Spot on!', 'c-done'], method_slip: ['🔍', 'Great method: one small slip', 'c-warn'], partly: ['🧩', 'Part of the way there', 'c-warn'], incorrect: ['💭', 'Not quite yet', 'c-bad'], unclear: ['✏️', 'Pip needs to see more', 'c-new'] };
const KIND = { challenge: '✏️ Pip\'s challenge', free: '🗒️ My board', lesson: '🎬 Lesson notes' };
let active = null; // the mounted board (destroyed when leaving the page)
export function leaveBoard() { if (active) { active.destroy(); active = null; } }
window.addEventListener('hashchange', () => { if (active && !/#\/(kid\/(boards|challenge)|parent\/child\/[^/]+\/boards)/.test(location.hash)) leaveBoard(); });

/* ---------- challenge questions ---------- */
let pending = null;
/** A question at (or above) the pupil's own level, preferably one with written working. */
export function challengeQuestion(c, topicId) {
  const lv = Math.min(3, Math.max(st.L.expectedLevel(c), st.L.workingLevel(c, topicId) || 1)); let q = null;
  for (let i = 0; i < 15; i++) { q = question(topicId, lv); if (q && !q.pics && !q.passage && (q.type === 'input' || i > 10)) break; }
  return q;
}
export const setPendingChallenge = (topicId, q) => { pending = { topicId, q }; };
const takePending = topicId => { const p = pending && pending.topicId === topicId ? pending.q : null; pending = null; return p; };
const qRecord = q => ({ topic: q.topic, prompt: q.prompt, answer: q.answer, accept: q.accept || null, choices: q.choices || null, type: q.type || null, explain: q.explain, mis: q.mis || null, diagram: q.diagram || null, level: q.level, sub: q.sub || null, target: q.target });
const qPicture = q => q.visual ? `<div class="visual">${q.visual}</div>` : q.diagram && SHAPE_FIRST.has(q.diagram.type) ? `<div class="visual qdgm">${renderDiagram(q.diagram, 0)}</div>` : '';

/* ---------- pupil: boards and lesson history ---------- */
export async function kidBoards(root, c, nav, boardId) {
  leaveBoard(); const S = boardStorage();
  if (boardId) return openBoard(root, c, nav, boardId, { base: '#/kid/boards' });
  root.innerHTML = `${nav}<section class="hello"><div><h1>✏️ My whiteboard</h1><p class="muted">Work things out, draw diagrams, write on worksheets (pictures or PDFs) and keep everything in one place. Pip's challenges after each lesson are saved here too.</p></div>
    <div class="cta"><button class="btn primary" data-new>+ New board</button></div></section><section data-list><p class="muted">Loading your boards…</p></section>`;
  $('[data-new]', root).onclick = async () => { try { const b = await S.create({ childId: c.id, title: `My board · ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, mode: 'practice', context: { kind: 'free' }, doc: createDoc('grid') }); go(`#/kid/boards/${b.id}`); } catch (e) { toast(e.message, 'bad'); } };
  await renderList($('[data-list]', root), c, '#/kid/boards');
}
async function renderList(el, c, base) {
  let list = []; try { list = await boardStorage().list(c.id); } catch (e) { el.innerHTML = `<p class="bad">Couldn't load boards: ${esc(e.message)}</p>`; return; }
  if (!list.length) { el.innerHTML = `<div class="card empty"><p>No boards yet. Watch a lesson with Pip and take the challenge at the end, or start a new board.</p></div>`; return; }
  el.innerHTML = `<h2 class="h2">Lesson history</h2><div class="boards">${list.map(b => { const r = b.context?.result; const s = r && STATUS[r.status];
    return `<a class="bcard" href="${base}/${encodeURIComponent(b.id)}">${b.thumb ? `<img src="${esc(b.thumb)}" alt="">` : '<span class="bthumb" aria-hidden="true">✏️</span>'}<span class="bb"><span class="muted sm">${KIND[b.context?.kind] || KIND.free}${b.context?.topic && TOPICS[b.context.topic] ? ` · ${esc(TOPICS[b.context.topic].title)}` : ''}</span><b>${esc(b.title)}</b>
      <span class="muted sm">${rel(b.updated)} · ${b.pages} page${b.pages > 1 ? 's' : ''}${s ? ` · <span class="chip ${s[2]}">${s[0]} ${s[1]}</span>` : ''}</span></span></a>`; }).join('')}</div>`;
}
async function openBoard(root, c, nav, id, { base, parent = false }) {
  const S = boardStorage(); let b;
  try { b = await S.load(id); } catch (e) { root.innerHTML = `${nav}<p class="crumb"><a class="link" href="${base}">← Boards</a></p><div class="card"><p>That board couldn't be opened (${esc(e.message)}).</p></div>`; return; }
  const q = b.context?.question; const r = b.context?.result; const s = r && STATUS[r.status];
  root.innerHTML = `${nav}<p class="crumb"><a class="link" href="${base}">← ${parent ? 'All boards' : 'My boards'}</a></p>
    <section class="hello"><div><p class="eyebrow">${KIND[b.context?.kind] || KIND.free} · ${date(b.created)}</p><h1>${esc(b.title)}</h1>${s ? `<p><span class="chip ${s[2]}">${s[0]} ${s[1]}</span> ${r.attempts ? `<span class="muted sm">${r.attempts} check${r.attempts > 1 ? 's' : ''}</span>` : ''}</p>` : ''}</div>
    ${parent ? '' : `<div class="cta">${q && b.context.topic ? `<a class="btn" href="#/kid/challenge/${b.context.topic}">New challenge</a>` : ''}<button class="btn ghost" data-del>Delete board</button></div>`}</section>
    ${q ? `<section class="card chal-q"><p class="eyebrow">The question</p><div class="prompt">${q.prompt}</div>${qPicture(q)}${r?.misconceptions?.length ? `<p class="misbox">💡 <b>Pip noticed:</b> ${r.misconceptions.map(m => esc(m.label)).join('; ')}</p>` : ''}</section>` : ''}
    <div data-wb></div>`;
  active = mountWhiteboard($('[data-wb]', root), { board: b, storage: S, mode: parent ? 'review' : b.mode === 'assessment' ? 'assessment' : 'practice', role: parent ? 'parent' : 'pupil' });
  const del = $('[data-del]', root); if (del) del.onclick = async () => { if (!(await ask('Delete this board? This can\'t be undone.', { ok: 'Delete', danger: true }))) return; leaveBoard(); try { await S.remove(b.id); toast('Board deleted'); go(base); } catch (e) { toast(e.message, 'bad'); } };
}

/* ---------- parent: read-only ---------- */
export async function parentBoards(T, c) {
  leaveBoard(); const bid = location.hash.split('/')[5];
  const nav = ''; if (bid) return openBoard(T, c, nav, decodeURIComponent(bid), { base: `#/parent/child/${c.id}/boards`, parent: true });
  T.innerHTML = `<section class="card"><h3>✏️ ${esc(c.name)}'s whiteboards</h3><p class="muted">Working from Pip's challenges and anything ${esc(c.name)} has drawn or annotated. You can look and download, but not change them.${st.serverMode() ? '' : ' (In this demo, boards are kept on this device only.)'}</p><div data-list><p class="muted">Loading…</p></div></section>`;
  await renderList($('[data-list]', T), c, `#/parent/child/${c.id}/boards`);
}

/* ---------- Pip's challenge: work it out on the whiteboard, then "Check my working" ---------- */
export async function kidChallenge(root, c, nav, topicId) {
  leaveBoard(); const t = TOPICS[topicId]; if (!t) return go('#/kid');
  const q = takePending(topicId) || challengeQuestion(c, topicId); if (!q) return go(`#/kid/topic/${topicId}`);
  const S = boardStorage(); const t0 = Date.now(); let attempts = 0, recorded = false, hintsSeen = 0, lastOut = null;
  root.innerHTML = `${nav}<p class="crumb"><a class="link" href="#/kid/topic/${topicId}">← ${esc(t.title)}</a></p>
    <section class="card chal-q s-${t.subject}"><p class="eyebrow">✏️ Your turn! ${tutorName(t)}'s challenge · ${esc(t.title)}</p><div class="prompt">${q.prompt}</div>${qPicture(q)}
      <p class="muted sm">Show your working on the whiteboard: draw, split shapes, write each step. Then type your answer and press <b>Check my working</b>. Pip will give you a hint, never the answer.</p></section>
    <div class="chal"><div data-wb><p class="muted">Getting your whiteboard ready…</p></div>
      <aside class="chal-side"><section class="card"><h3>My answer</h3>
        ${q.choices ? `<div class="choices" role="group" aria-label="Choose your answer">${q.choices.map((ch, i) => `<button class="choice" data-ch="${i}">${esc(ch)}</button>`).join('')}</div>` : `<label class="form chal-ans"><span class="sr-only">Your answer</span><input data-ans inputmode="${/^[\d.\s/-]+$/.test(String(q.answer)) ? 'decimal' : 'text'}" autocomplete="off" placeholder="Type your answer${q.unit ? ` (${q.unit})` : ''}"></label>`}
        <div class="cta"><button class="btn primary" data-check>🔍 Check my working</button></div>
        <p class="muted sm">${st.serverMode() ? 'Pip\'s AI helper reads your whiteboard. If it misreads a number, you can fix it.' : 'Practice checker: in this demo Pip checks your typed answer. The handwriting reader needs the KitePrep server.'}</p></section>
        <div data-res aria-live="polite"></div></aside></div>`;
  let choice = null; root.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { root.querySelectorAll('[data-ch]').forEach(x => x.classList.remove('picked')); b.classList.add('picked'); choice = q.choices[+b.dataset.ch]; });
  const answer = () => q.choices ? choice : ($('[data-ans]', root)?.value || '').trim();
  let board, wb;
  try { board = await S.create({ childId: c.id, title: `Challenge: ${t.title}`, mode: 'ai', context: { kind: 'challenge', topic: topicId, question: qRecord(q) }, doc: createDoc(['m-area', 'm-geometry', 'm-algebra'].includes(topicId) ? 'grid' : 'lined') }); }
  catch (e) { $('[data-wb]', root).innerHTML = `<div class="card"><p class="bad">Couldn't start a whiteboard: ${esc(e.message)}</p></div>`; return; }
  wb = active = mountWhiteboard($('[data-wb]', root), { board, storage: S, mode: 'ai', role: 'pupil' });
  const res = $('[data-res]', root), btn = $('[data-check]', root);

  async function check(correction = null) {
    const given = answer(); if (!given && wb.isEmpty() && !correction) return toast('Write your working on the board or type your answer first.', 'bad');
    btn.disabled = true; btn.textContent = '🔍 Pip is reading…'; res.innerHTML = `<section class="card"><p>🔍 Pip is looking at your working…</p></section>`;
    let out;
    const payload = { childId: c.id, boardId: board.id, given, correction, question: { topic: topicId, title: t.title, prompt: strip(q.prompt), answer: q.answer, accept: q.accept || [], method: q.explain.map(strip), mis: q.mis || {} } };
    if (st.serverMode()) {
      try { await wb.flush(); const blob = await wb.pageImage({ maxWidth: 1200 }); payload.image = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }); out = await api.call('POST', 'api/whiteboard/check', payload); }
      catch (e) { out = localCheck(q, given, correction); out.note = e.message; }
    } else out = localCheck(q, given, correction);
    attempts++; lastOut = out; btn.disabled = false; btn.textContent = '🔍 Check again';
    const correct = given ? isCorrect(q, given) : false;
    if (!recorded && given) { // the first answered check counts in the learner model (misconceptions feed the knowledge-gap analysis)
      recorded = true; const ev = st.recordAnswer(c, q, correct, (Date.now() - t0) / 1000, { mode: 'challenge', level: q.level, given, hints: hintsSeen, misLabel: out.misconceptions?.[0]?.label || null });
      if (correct) { st.earn(c, 15, 'Pip\'s challenge solved', 2); st.persist(); }
      ev.filter(x => x.levelUp).forEach(x => toast(`⬆️ ${x.levelUp}`));
    }
    if (out.status !== 'correct') hintsSeen++;
    board.context = { ...board.context, result: { status: correct ? 'correct' : out.status, correct, attempts, misconceptions: out.misconceptions || [], source: out.source, at: Date.now() } };
    wb.save().catch(() => {}); show(out, correct, given);
  }
  function show(out, correct, given) {
    const status = correct ? 'correct' : out.status === 'correct' && !given ? 'partly' : out.status; const s = STATUS[status] || STATUS.unclear;
    res.innerHTML = `<section class="chal-res card" data-s="${status}"><p><span class="chip ${s[2]}">${s[0]} ${s[1]}</span></p>
      ${out.praise ? `<p>${esc(out.praise)}</p>` : ''}
      ${out.source === 'ai' ? `<div><p class="eyebrow">How Pip read your working</p><textarea data-tr aria-label="How Pip read your working. Fix anything Pip misread.">${esc(out.transcription || '')}</textarea>
        <button class="btn sm" data-recheck>✏️ Pip misread something: check my fixed version</button></div>` : `<p class="chal-src">Practice checker${out.note ? ` (AI helper unavailable: ${esc(out.note)})` : ''}: Pip checked your typed answer, not your handwriting.</p>`}
      ${out.misconceptions?.length ? `<p class="misbox">💡 <b>Watch out:</b> ${out.misconceptions.map(m => `${esc(m.label)}${m.evidence ? ` <span class="muted sm">(${esc(m.evidence)})</span>` : ''}`).join('<br>')}</p>` : ''}
      ${!correct ? `<p>💭 <b>Hint:</b> ${esc(out.hint)}</p><p>👉 <b>Try this:</b> ${esc(out.nextStep)}</p>` : ''}
      <div class="cta">${correct ? `<button class="btn primary" data-again>Another challenge →</button><a class="btn" href="#/kid/topic/${topicId}">Back to ${esc(t.title)}</a>` : `<button class="btn ghost" data-method>${attempts >= 2 ? '📖 Show me Pip\'s method' : '📖 I\'m stuck: show the method'}</button>`}</div>
      ${correct ? `<details><summary>See Pip's method</summary>${methodHTML(q)}</details>` : ''}
      ${out.source === 'ai' ? '<p class="chal-src">Checked by Pip\'s AI helper. It can misread handwriting, so fix its reading above if needed.</p>' : ''}</section>`;
    if (correct) confetti(res.querySelector('.chal-res'), 50);
    const rc = $('[data-recheck]', res); if (rc) rc.onclick = () => check($('[data-tr]', res).value.trim() || null);
    const ag = $('[data-again]', res); if (ag) ag.onclick = () => { leaveBoard(); setPendingChallenge(topicId, challengeQuestion(c, topicId)); kidChallenge(root, c, nav, topicId); };
    const me = $('[data-method]', res); if (me) me.onclick = () => { me.parentElement.outerHTML = `<div>${methodHTML(q)}<div class="cta"><button class="btn video sm" data-fixvid>▶ Watch ${tutorName(t)} explain it</button></div></div>`; const fv = $('[data-fixvid]', res); if (fv) fv.onclick = () => playVideo(fixVideo(t, q, answer() || null, lastOut?.misconceptions?.[0]?.label || null), { title: `${tutorName(t)} explains: ${t.title}` }); };
  }
  btn.onclick = () => check();
}

/** Same shape as the server's analyser, for when there is no server (or the AI helper is unavailable). It cannot read handwriting. */
function localCheck(q, given, correction) {
  const g = String(given || '').trim(); const right = !!g && isCorrect(q, g); const mis = !right && g && q.mis && q.mis[g] ? [{ label: q.mis[g], evidence: `Your answer ${g}` }] : [];
  const hs = hintsFor(q).filter(h => h !== '__eliminate__').map(strip);
  return { source: 'mock', transcription: correction || '', interpreted: g, status: !g ? 'unclear' : right ? 'correct' : mis.length ? 'incorrect' : 'partly', misconceptions: mis, foundationsOk: right,
    hint: right ? '' : hs[0] || 'Look back at each line of your working. Which step would you check first?', nextStep: right ? '' : hs[1] || 'Re-read the question, then check each calculation line by line.',
    praise: !g ? 'Type your answer in the box, then check again.' : right ? 'Brilliant! You worked that out yourself.' : 'Good try. Every mistake helps your brain grow!' };
}
