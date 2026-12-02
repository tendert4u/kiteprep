// Question library: questions written by Studywise staff (in the admin dashboard), alongside the built-in generators.
// Used by the browser (to show and serve questions) and by the server (to check them before saving).
//
// A library question is tagged with a topic, a subtopic and a level (1 = Years 3–4, 2 = Year 5, 3 = Year 6 / stretch),
// so the learner model treats it exactly like a generated one: it counts towards mastery, gaps, readiness and reports.
// Text is plain text with three bits of formatting: **bold**, ____ (a gap, 4+ underscores) and line breaks.

export const STATUSES = { live: 'Live (pupils see it)', draft: 'Draft (only you see it)', retired: 'Retired (hidden)' };
export const LEVELS = { 1: 'Years 3–4', 2: 'Year 5', 3: 'Year 6 / stretch' };
export const LIMITS = { prompt: 2000, answer: 200, option: 200, why: 200, step: 600, steps: 8, wrong: 6, accept: 8, title: 120, passage: 15000 };

const escHTML = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Plain text → safe HTML: escapes everything, then allows **bold**, ____ gaps and line breaks. */
export function fmt(text) {
  return escHTML(String(text ?? '').trim()).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/_{4,}/g, '<u>____</u>').replace(/\r?\n/g, '<br>');
}
const paras = text => String(text ?? '').trim().split(/\r?\n\s*\r?\n/).map(p => `<p>${fmt(p)}</p>`).join('');
const clean = (s, max) => String(s ?? '').replace(/\r/g, '').trim().slice(0, max);
const list = (a, max, n) => (Array.isArray(a) ? a : String(a ?? '').split('\n')).map(x => clean(typeof x === 'object' && x ? x.text : x, max)).filter(Boolean).slice(0, n);

/**
 * Check and tidy a library question. `topics` is the syllabus topic map and `subtopics` the subtopic map.
 * Returns the cleaned question, or throws an Error whose message is shown to the author.
 */
export function validateQuestion(input, { topics, subtopics }) {
  const q = input && typeof input === 'object' ? input : {}; const bad = m => { throw new Error(m); };
  const topic = String(q.topic || ''); if (!topics[topic]) bad('Choose a topic.'); if (topics[topic].writing) bad('Writing is marked by a person, so it has no library questions.');
  const subs = subtopics[topic] || {}; const sub = subs[q.sub] ? String(q.sub) : 'core';
  const level = [1, 2, 3].includes(+q.level) ? +q.level : bad('Choose a level: 1, 2 or 3.');
  const type = q.type === 'input' ? 'input' : 'mc';
  const prompt = clean(q.prompt, LIMITS.prompt) || bad('Write the question.');
  const answer = clean(q.answer, LIMITS.answer) || bad('Give the correct answer.');
  const wrongIn = Array.isArray(q.wrong) ? q.wrong : String(q.wrong ?? '').split('\n').map(l => { const [text, why] = l.split('||'); return { text, why }; });
  const wrong = wrongIn.map(w => ({ text: clean(typeof w === 'object' && w ? w.text : w, LIMITS.option), why: clean(typeof w === 'object' && w ? w.why : '', LIMITS.why) })).filter(w => w.text).slice(0, LIMITS.wrong);
  const key = s => s.toLowerCase().replace(/\s+/g, ' ');
  if (type === 'mc') {
    if (wrong.length < 2) bad('A multiple-choice question needs at least 2 wrong answers (3 or 4 is best).');
    if (wrong.some(w => key(w.text) === key(answer))) bad('A wrong answer is the same as the correct answer.');
    if (new Set(wrong.map(w => key(w.text))).size !== wrong.length) bad('Two of the wrong answers are the same.');
  }
  const accept = type === 'input' ? list(q.accept, LIMITS.answer, LIMITS.accept).filter(a => key(a) !== key(answer)) : [];
  const explain = list(q.explain, LIMITS.step, LIMITS.steps); if (!explain.length) bad('Add at least one step to the solution.');
  const title = clean(q.passage?.title ?? q.passageTitle, LIMITS.title), ptext = clean(q.passage?.text ?? q.passageText, LIMITS.passage);
  if (ptext && !title) bad('Give the passage a title.');
  const status = STATUSES[q.status] ? q.status : 'draft';
  return { topic, sub, level, type, prompt, answer, wrong: type === 'mc' ? wrong : [], accept, explain, passage: ptext ? { title, text: ptext } : null, status };
}

/** A library question in the shape the lesson player uses (choices shuffled each time). */
export function toQuestion(c, { shuffle = a => a.slice().sort(() => Math.random() - 0.5) } = {}) {
  const q = { custom: c.id, topic: c.topic, sub: c.sub || 'core', level: c.level, prompt: fmt(c.prompt), answer: c.answer, explain: c.explain.map(fmt), target: c.passage ? 60 : 45 };
  if (c.type === 'mc') { q.choices = shuffle([c.answer, ...c.wrong.map(w => w.text)]); const mis = Object.fromEntries(c.wrong.filter(w => w.why).map(w => [w.text, w.why])); if (Object.keys(mis).length) q.mis = mis; }
  else { q.type = 'input'; q.accept = c.accept || []; }
  if (c.passage) q.passage = { title: c.passage.title, text: paras(c.passage.text) };
  return q;
}

/* ---------- serving: mix live library questions into practice ---------- */
let POOL = [];
export function setLibrary(list) { POOL = (list || []).filter(c => c.status === 'live'); }
export const libraryCount = () => POOL.length;
/**
 * A library question for this topic, or null. Questions within one level of the child's level (and the subtopic, if one
 * is asked for) are eligible. The more questions a topic has, the more often they appear, up to half of the topic's questions.
 */
export function libraryQuestion(topic, level = 2, sub = null, rnd = Math.random) {
  const pool = POOL.filter(c => c.topic === topic && Math.abs(c.level - level) <= 1 && (!sub || c.sub === sub)); if (!pool.length) return null;
  if (rnd() >= Math.min(0.5, 0.1 + pool.length / 40)) return null;
  return toQuestion(pool[Math.floor(rnd() * pool.length)]);
}

/* ---------- spreadsheet import / export (CSV) ---------- */
export const CSV_COLUMNS = ['topic', 'subtopic', 'level', 'type', 'question', 'answer', 'wrong 1', 'wrong 2', 'wrong 3', 'wrong 4', 'other accepted answers', 'solution steps', 'passage title', 'passage text', 'status', 'id'];
const csvCell = v => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCSV(rows) {
  const line = c => [c.topic, c.sub, c.level, c.type === 'input' ? 'typed' : 'choice', c.prompt, c.answer, ...[0, 1, 2, 3].map(i => c.wrong[i] ? c.wrong[i].text + (c.wrong[i].why ? ` || ${c.wrong[i].why}` : '') : ''), (c.accept || []).join(' ; '), c.explain.join('\n'), c.passage?.title || '', c.passage?.text || '', c.status, c.id || ''];
  return '﻿' + [CSV_COLUMNS, ...rows.map(line)].map(r => r.map(csvCell).join(',')).join('\r\n');
}
/** RFC 4180 CSV → array of rows (handles quotes, doubled quotes and line breaks inside quotes). */
export function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false; const s = String(text).replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) { const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch; }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}
/** CSV text → { questions: [...unvalidated], errors } using the header row to find each column. */
export function fromCSV(text) {
  const rows = parseCSV(text); if (!rows.length) return { questions: [], errors: ['The file is empty.'] };
  const head = rows[0].map(h => h.trim().toLowerCase()); const col = name => head.indexOf(name);
  if (col('topic') < 0 || col('question') < 0 || col('answer') < 0) return { questions: [], errors: ['The first row must be the column headings from the template (topic, subtopic, level, type, question, answer, …).'] };
  const get = (r, name) => { const i = col(name); return i < 0 ? '' : (r[i] ?? '').trim(); };
  const questions = rows.slice(1).map((r, n) => ({ row: n + 2, id: get(r, 'id') || undefined, topic: get(r, 'topic'), sub: get(r, 'subtopic'), level: +get(r, 'level') || 2, type: /^typ/i.test(get(r, 'type')) ? 'input' : 'mc',
    prompt: get(r, 'question'), answer: get(r, 'answer'), wrong: ['wrong 1', 'wrong 2', 'wrong 3', 'wrong 4'].map(k => { const [text, why] = get(r, k).split('||'); return { text: (text || '').trim(), why: (why || '').trim() }; }).filter(w => w.text),
    accept: get(r, 'other accepted answers').split(/\s*;\s*/).filter(Boolean), explain: get(r, 'solution steps').split(/\r?\n/).filter(Boolean), passage: get(r, 'passage text') ? { title: get(r, 'passage title'), text: get(r, 'passage text') } : null,
    status: (get(r, 'status') || 'draft').toLowerCase() }));
  return { questions, errors: [] };
}
/** A filled-in example for the CSV template. */
export const CSV_EXAMPLES = [
  { topic: 'm-fractions', sub: 'of', level: 2, type: 'mc', prompt: 'What is **3/4** of 36?', answer: '27', wrong: [{ text: '9', why: 'Finds 1/4 but forgets to multiply by 3' }, { text: '12', why: '' }, { text: '48', why: '' }], accept: [], explain: ['Divide by the bottom number: 36 ÷ 4 = 9.', 'Multiply by the top number: 9 × 3 = 27.'], passage: null, status: 'draft' },
  { topic: 'v-analogies', sub: 'core', level: 1, type: 'input', prompt: 'Hand is to glove as foot is to ____', answer: 'sock', wrong: [], accept: ['a sock', 'shoe'], explain: ['A glove is worn on a hand.', 'Something worn on a foot: sock (or shoe).'], passage: null, status: 'draft' }
];
