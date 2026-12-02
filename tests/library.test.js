// Question library: checking, safe formatting, spreadsheet import/export, and mixing into practice.
import assert from 'node:assert/strict';
import * as LIB from '../assets/js/library.js';
import { TOPICS, question } from '../assets/js/data/syllabus.js';
import { SUBTOPICS } from '../assets/js/data/skills.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const throws = (fn, re, m) => { try { fn(); } catch (e) { ok(re.test(e.message), `${m} ("${e.message}")`); return; } assert.fail(m + ': did not throw'); };
const ctx = { topics: TOPICS, subtopics: SUBTOPICS };
const base = { topic: 'm-fractions', sub: 'of', level: 2, type: 'mc', prompt: 'What is **3/4** of 36?', answer: '27', wrong: '9 || Finds 1/4 only\n12\n48', explain: 'Divide by 4: 9.\nMultiply by 3: **27**.', status: 'live' };

// checking
const v = LIB.validateQuestion(base, ctx);
ok(v.wrong.length === 3 && v.wrong[0].why === 'Finds 1/4 only' && v.explain.length === 2 && v.status === 'live', 'a well-formed question is accepted; wrong answers and steps are parsed from lines');
throws(() => LIB.validateQuestion({ ...base, topic: 'nope' }, ctx), /topic/i, 'unknown topic rejected');
throws(() => LIB.validateQuestion({ ...base, topic: 'e-writing' }, ctx), /Writing/, 'no library questions for writing');
throws(() => LIB.validateQuestion({ ...base, wrong: '9' }, ctx), /at least 2 wrong/, 'multiple choice needs 2+ wrong answers');
throws(() => LIB.validateQuestion({ ...base, wrong: '27\n9' }, ctx), /same as the correct/, 'a wrong answer equal to the right one is rejected');
throws(() => LIB.validateQuestion({ ...base, wrong: '9\n 9 ' }, ctx), /Two of the wrong/, 'duplicate wrong answers rejected');
throws(() => LIB.validateQuestion({ ...base, explain: '' }, ctx), /solution/, 'a worked solution is required');
throws(() => LIB.validateQuestion({ ...base, level: 7 }, ctx), /level/, 'level must be 1, 2 or 3');
throws(() => LIB.validateQuestion({ ...base, passage: { title: '', text: 'Once upon a time' } }, ctx), /title/, 'a passage needs a title');
ok(LIB.validateQuestion({ ...base, sub: 'made-up' }, ctx).sub === 'core' && LIB.validateQuestion({ ...base, status: 'weird' }, ctx).status === 'draft', 'unknown subtopic → General; unknown status → draft');
const typed = LIB.validateQuestion({ ...base, type: 'input', wrong: '', accept: '27.0\n27' }, ctx); ok(typed.type === 'input' && typed.wrong.length === 0 && typed.accept.join() === '27.0', 'typed answers: extra accepted answers kept, the answer itself not repeated');

// safe formatting: nothing an author types can run as code
const evil = LIB.toQuestion({ ...v, prompt: '<img src=x onerror=alert(1)> **bold** ____', explain: ['<script>x</script>'] });
ok(!/<img|<script/.test(evil.prompt + evil.explain.join('')) && evil.prompt.includes('<b>bold</b>') && evil.prompt.includes('<u>____</u>'), 'HTML is escaped; only **bold**, gaps and line breaks are formatted');
const q = LIB.toQuestion({ ...v, id: 'lq_1' }); ok(q.choices.length === 4 && q.choices.includes('27') && q.mis['9'] === 'Finds 1/4 only' && q.custom === 'lq_1', 'becomes a lesson-player question with shuffled choices and mix-up notes');
ok(LIB.toQuestion({ ...v, passage: { title: 'T', text: 'One.\n\nTwo.' } }).passage.text === '<p>One.</p><p>Two.</p>', 'passages split into paragraphs');

// spreadsheet round trip
const rows = [{ ...v, id: 'lq_abc123', passage: { title: 'A "quoted", title', text: 'Line one,\nline two' } }, LIB.validateQuestion({ ...base, type: 'input', wrong: '', accept: 'x;y' }, ctx)];
const csv = LIB.toCSV(rows); const back = LIB.fromCSV(csv);
ok(back.errors.length === 0 && back.questions.length === 2, 'CSV export → import gives the same number of questions');
const r0 = LIB.validateQuestion(back.questions[0], ctx); ok(back.questions[0].id === 'lq_abc123' && r0.passage.title === 'A "quoted", title' && r0.passage.text === 'Line one,\nline two' && r0.wrong[0].why === 'Finds 1/4 only' && r0.explain.length === 2, 'quotes, commas, line breaks and mix-up notes survive the round trip');
ok(back.questions[1].type === 'input', 'typed questions survive the round trip');
ok(LIB.fromCSV('foo,bar\n1,2').errors.length === 1, 'a file without the template headings is rejected with a clear message');
ok(LIB.CSV_EXAMPLES.every(x => LIB.validateQuestion(x, ctx)), 'the template examples are themselves valid');

// mixing into practice
LIB.setLibrary([{ ...v, id: 'lq_live', status: 'live' }, { ...v, id: 'lq_draft', status: 'draft' }]);
ok(LIB.libraryCount() === 1, 'only live questions are served');
let hits = 0; for (let i = 0; i < 2000; i++) { const x = question('m-fractions', 2); if (x.custom) { hits++; assert.equal(x.custom, 'lq_live'); } }
ok(hits > 50 && hits < 600, `a live question is mixed into that topic's practice (${hits}/2000, not all of it)`);
ok(Array.from({ length: 300 }, () => question('m-area', 2)).every(x => !x.custom), 'other topics are unaffected');
ok(Array.from({ length: 300 }, () => LIB.libraryQuestion('m-fractions', 3, null)).some(Boolean) && !Array.from({ length: 300 }, () => LIB.libraryQuestion('m-fractions', 2, 'add')).some(Boolean), 'level within one either way; focused practice keeps to the subtopic');
LIB.setLibrary([]);
console.log(`\n${passed} library checks passed`);
