// Key dates and reminders, the times tables check, and the reading lists.
import assert from 'node:assert/strict';
import * as KD from '../assets/js/dates.js';
import * as B from '../assets/js/data/books.js';
import { checkQuestions, trainerQuestions, tableStats, factKey } from '../assets/js/mtc.js';
import { routeText, helpFor, helpers, logHelp, NEEDS } from '../assets/js/askhelp.js';
import { PLAYLISTS, VIDEOS, YT_CHANNEL, validYt } from '../assets/js/data/videos.js';
import { PARENT_GUIDES, guideBySlug } from '../assets/js/data/parent-guides.js';
import { forSpeech } from '../assets/js/pronounce.js';
import { SAY_AS } from '../assets/js/data/pronunciations.js';

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✓ ' + m); };
const DAY = 864e5; const kid = (year, exams, extra = {}) => ({ name: 'Ava', year, exams, ...extra });
const on = (y, m, d, h = 10) => new Date(y, m, d, h).getTime();

// --- key dates
const nov = on(2026, 10, 30); // 30 Nov 2026 (Year 5 in 2026/27)
let k = KD.keyDates(kid(5, ['kent']), nov); const id = x => k.find(e => e.id === x);
ok(id('kent-reg-close') && new Date(id('kent-reg-close').date).getFullYear() === 2027 && new Date(id('kent-reg-close').date).getMonth() === 6, 'Kent registration closes in July of Year 5 (2027 for this child)');
ok(new Date(id('kent-test').date).getMonth() === 8 && new Date(id('kent-test').date).getDay() === 4, 'Kent Test: a Thursday in September of Year 6');
ok(id('apply') && new Date(id('apply').date).getDate() === 31 && new Date(id('apply').date).getMonth() === 9, 'secondary application deadline: 31 October of Year 6');
ok(!k.some(e => e.id.startsWith('bucks')) && !k.some(e => e.id === 'mtc'), 'only this child\'s exams (no Bucks dates, no times tables check for Year 5)');
ok(k.every((e, i) => !i || e.date >= k[i - 1].date), 'dates are in order');
ok(KD.keyDates(kid(4, ['bucks']), nov).some(e => e.id === 'mtc' && new Date(e.date).getMonth() === 5 && new Date(e.date).getDay() === 1), 'Year 4: times tables check in June (a Monday)');
const y6 = KD.keyDates(kid(6, ['sats']), nov); ok(y6.find(e => e.id === 'apply').past && y6.find(e => e.id === 'sats') && !y6.some(e => e.id.startsWith('kent')), 'Year 6 SATs child: application deadline just passed, SATs week ahead');
ok(KD.keyDates(kid(5, ['iseb', 'independent']), nov).some(e => e.id === 'indep-reg'), 'independent school registration deadlines');
k = KD.keyDates(kid(5, ['kent'], { dates: { 'kent-reg-close': { date: '2027-06-28', done: false } } }), nov);
ok(id('kent-reg-close').confirmed && new Date(id('kent-reg-close').date).getDate() === 28, 'a confirmed date replaces the estimate');
// reminders: 21 and 3 days before deadlines
const close = new Date(KD.keyDates(kid(5, ['kent']), nov).find(e => e.id === 'kent-reg-close').date);
const before = d => KD.dueReminders(kid(5, ['kent']), close.getTime() - d * DAY + 3600e3).filter(r => r.event.id === 'kent-reg-close');
ok(before(25).length === 0 && before(20)[0]?.stage === 21 && before(2)[0]?.stage === 3, 'deadline reminders 3 weeks and 3 days before');
ok(KD.dueReminders(kid(5, ['kent'], { dates: { 'kent-reg-close': { done: true } } }), close.getTime() - 2 * DAY).every(r => r.event.id !== 'kent-reg-close'), 'no reminders once it\'s ticked off');
const ics = KD.icsFor(KD.keyDates(kid(5, ['kent']), nov)[0], 'Ava'); ok(ics.startsWith('BEGIN:VCALENDAR') && ics.includes('DTSTART;VALUE=DATE:') && ics.includes('SUMMARY:Ava: ') && ics.includes('BEGIN:VALARM'), 'add-to-calendar (.ics) file with a 3-day alarm');

// --- times tables check
const q = checkQuestions(); ok(q.length === 25 && new Set(q.map(x => x.join('x'))).size === 25 && q.every(([a, b]) => a >= 2 && a <= 12 && b >= 2 && b <= 12), '25 different questions from the 2–12 tables');
let hard = 0; for (let i = 0; i < 40; i++) hard += checkQuestions().filter(([a, b]) => [6, 7, 8, 9, 12].includes(a) || [6, 7, 8, 9, 12].includes(b)).length; ok(hard / 40 > 15, `harder tables come up more (${(hard / 40).toFixed(1)} of 25 involve 6, 7, 8, 9 or 12)`);
const c = { mtc: { attempts: [], facts: { [factKey(7, 8)]: { n: 5, k: 1, ms: 25000 }, [factKey(2, 3)]: { n: 5, k: 5, ms: 6000 } } } };
const tq = trainerQuestions(c, 10); ok(tq.some(([a, b]) => factKey(a, b) === '7x8'), 'trainer picks the weakest facts');
const ts = tableStats(c); ok(ts[7].acc === 20 && ts[8].acc === 20 && ts[2].acc === 100 && ts[5] === null, 'accuracy for each table');

// --- reading lists
for (const band of Object.keys(B.BANDS)) ok(B.BOOKS[band].length >= 12 && B.BOOKS[band].every(b => b.title && b.author && b.why), `${B.BANDS[band]}: ${B.BOOKS[band].length} recommended books with authors and reasons`);
const months = Array.from({ length: 12 }, (_, m) => B.booksOfMonth('y45', new Date(2027, m, 5)));
ok(months.every(m => m.picks.length === 2 && m.news && m.words.examples.length === 5), 'two books of the month, a news pick and a word challenge every month');
ok(new Set(months.flatMap(m => m.picks.map(p => p.title))).size >= 12, 'books of the month rotate through the list');
ok(B.booksOfMonth('y6', new Date(2026, 11, 1)).picks.some(p => p.title === 'A Christmas Carol'), 'December special for Year 6');
ok(B.bandOf(2) === 'y23' && B.bandOf(5) === 'y45' && B.bandOf(6) === 'y6', 'year groups map to reading bands');
// --- honest predictions: always a range, wider when there is little evidence
{ const L = await import('../assets/js/learner.js'); const S = L.SCALES.elevenplus;
  const [a, b] = L.scoreRange(110, S, 'low'), [c, d] = L.scoreRange(110, S, 'good');
  ok(a < 110 && b > 110 && (b - a) > (d - c), 'estimated scores are ranges, wider with little evidence');
  ok(L.scoreRange(140, S, 'low')[1] === 141 && L.scoreRange(70, S, 'low')[0] === 69, 'ranges stay inside the scale');
  ok(L.evidenceOf({ model: { topics: { a: { n: 40 } } } }).level === 'low' && L.evidenceOf({ model: { topics: { a: { n: 500 } } }, mocks: [{}, {}, {}, {}, {}] }).level === 'good', 'confidence grows with answers and mocks');
  ok(L.rangeText([104, 118]) === '104–118', 'range text'); }
// --- Ask a tutor
{
  const cases = [["I don't understand what a synonym is", 'idea'], ['I get stuck on how to start', 'steps'], ['I keep getting them wrong', 'mistakes'], ['I am too slow and run out of time', 'time'], ['banana', null], ['', null]];
  ok(cases.every(([t, n]) => routeText(t) === n), 'Ask a tutor: what a pupil types is matched to the right kind of help');
  ok(helpFor('idea').kind === 'learn' && helpFor('steps').kind === 'worked' && helpFor('mistakes', { mistake: { label: 'x' } }).kind === 'fix' && helpFor('mistakes').kind === 'guided', 'Ask a tutor: a known mix-up gets a fix; otherwise checking tips and practice with hints');
  ok(helpFor('time', { p: 0.3 }).kind === 'guided' && helpFor('time', { p: 0.8 }).kind === 'timed', 'Ask a tutor: "too slow" on a shaky topic builds confidence first, timed practice once it is secure');
  const hs = helpers(); ok(hs.length === 5 && ['maths', 'english', 'vr', 'nvr'].every(s => hs.some(h => h.subject === s)) && hs.some(h => !h.subject), 'Ask a tutor: a tutor for every subject, plus Pip for anything');
  ok(Object.keys(NEEDS).length === 4, 'Ask a tutor: four kinds of difficulty to choose from');
  const k = {}; for (let i = 0; i < 60; i++) logHelp(k, { topic: 'x', need: 'idea' }); ok(k.helpLog.length === 50, 'Ask a tutor: the help log keeps the latest 50 requests');
}
// --- Kite Club videos (members' area)
{
  ok(VIDEOS.every(v => PLAYLISTS.some(p => p.id === v.playlist)), 'videos: every video is in a known playlist');
  ok(VIDEOS.every(v => v.yt === null || validYt(v.yt)), 'videos: each id is a real-looking YouTube id or null (a placeholder)');
  ok(validYt('dQw4w9WgXcQ') && !validYt('https://youtu.be/x') && !validYt('abc') && !validYt('<script>abc'), 'videos: only 11-character ids are accepted');
  ok(VIDEOS.every(v => v.title && (v.minutes === undefined || v.minutes > 0) && (v.length === undefined || /^\d{1,2}:\d\d$/.test(v.length)) && v.years.length && v.years.every(y => y >= 2 && y <= 6)), 'videos: titles, lengths and school years are set');
  ok(PLAYLISTS.some(p => p.for === 'parents') && PLAYLISTS.filter(p => p.for === 'kids').length >= 4, 'videos: playlists for children and a separate one for parents');
  ok(new Set(VIDEOS.filter(v => v.yt).map(v => v.yt)).size === VIDEOS.filter(v => v.yt).length, 'videos: no video listed twice');
  ok(YT_CHANNEL.url === null || /^https:\/\/www\.youtube\.com\//.test(YT_CHANNEL.url), 'videos: the channel link, once set, is a youtube.com address');
}
// --- Guides for parents
{
  ok(PARENT_GUIDES.length === 3 && new Set(PARENT_GUIDES.map(g => g.slug)).size === 3, 'guides: three guides with distinct addresses');
  ok(VIDEOS.filter(v => v.guide).every(v => guideBySlug(v.guide)), 'guides: every video that links a guide points to a real one');
  ok(PARENT_GUIDES.every(g => g.sections.length >= 8 && g.sections.every(([h, html]) => h && html.length > 150)), 'guides: each is detailed (8+ sections, none empty)');
  ok(PARENT_GUIDES.flatMap(g => g.sources).every(([l, u]) => l && (u === '' || u.startsWith('https://'))), 'guides: sources are labelled https links');
  const tags = html => { const open = (html.match(/<(table|ul|ol|p|b|i)\b/g) || []).length, close = (html.match(/<\/(table|ul|ol|p|b|i)>/g) || []).length; return open === close; };
  ok(PARENT_GUIDES.every(g => g.sections.every(([, html]) => tags(html))), 'guides: every section\'s HTML is balanced');
  const sats = guideBySlug('ks2-sats-scaled-scores').sections.map(s => s[1]).join(' ');
  ok(['Monday 10 to Thursday 13 May', '<b>25</b>', '<b>34</b>', '<b>56</b>', '63%', 'Tuesday 6 July 2027'].every(x => sats.includes(x)), 'guides: SATs guide carries the checked 2026/2027 figures');
}
// --- How the tutors pronounce things (audio only)
{
  ok(forSpeech('Metaphor: says one thing IS another.') === 'Metaphor: says one thing is another.', 'voice: a word in capitals for emphasis is said as a word, not letters');
  ok(forSpeech('If CAT is DBU, what is DOG?') === 'If CAT is DBU, what is DOG?', 'voice: verbal reasoning letter codes are left as letters');
  ok(forSpeech('Ready for the 11+ and KS2 SATs?') === 'Ready for the eleven plus and key stage two sats?', 'voice: 11+, KS2 and SATs are said properly');
  ok(forSpeech('It is 5 km and 30cm, not 2½.') === 'It is 5 kilometres and 30 centimetres, not 2 and a half.', 'voice: units and fractions after numbers are said in full');
  ok(forSpeech('The cm is small. This 11+ guide') === 'The cm is small. This eleven plus guide' && forSpeech('ISLAND and THIS') === 'ISLAND and this', 'voice: only whole words and units after a number change');
  ok(forSpeech("Hi, I'm Aisha! Aisha's tip") === "Hi, I'm Ayeesha! Ayeesha's tip", 'voice: Aisha\'s name is said properly');
  ok(SAY_AS.every(([w, s]) => typeof w === 'string' && w && typeof s === 'string' && s), 'voice: every pronunciation fix has a written form and a spoken form');
}
console.log(`\n${passed} feature checks passed`);
