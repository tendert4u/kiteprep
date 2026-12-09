// Builds the public pages that share the site's header and footer: the free readiness check, free practice, and the
// 11+ guides. Exam formats, key dates and schools come from the same data the app uses, so the guides never disagree
// with it.   Run: npm run pages   (the output is committed so the site works as static files)
import { writeFileSync, mkdirSync } from 'node:fs';
import { PAPER_SUBJECTS, paperUrl } from '../assets/js/papers.js';
import { EXAMS, SUBJECTS, SCHOOLS, SCHOOL_NOTES, SCHOOLS_CHECKED } from '../assets/js/data/exams.js';
import { KEY_DATES } from '../assets/js/dates.js';
import { INDEPENDENCE } from '../assets/js/brand.js';

const ROOT = new URL('..', import.meta.url).pathname;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const UPDATED = 'December 2026';
const LOGO = '<svg viewBox="0 0 40 40" class="logo" aria-hidden="true"><g transform="rotate(12 21 15)"><path d="M8.84 11Q8.94 10.37 9.6 9.8Q19.7 1.2 21 1.2V11Z" class="k1"/><path d="M21 1.2Q22.3 1.2 32.4 9.8Q33.06 10.37 33.16 11L21 11Z" class="k2"/><path d="M21 29.3Q20.3 29.3 19.6 28.3L9.3 12.5Q8.72 11.71 8.84 11H21Z" class="k3"/><path d="M33.16 11Q33.28 11.71 32.7 12.5L22.4 28.3Q21.7 29.3 21 29.3V11Z" class="k4"/><path d="M21 2V28.6M9 11H33" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><path d="M15.6 7.6h3.4M17.3 5.9v3.4" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.1"/><path d="M25.3 5.4l2 3.4h-4z" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1"/><path d="M13.4 20.6l2.4-6.4 2.4 6.4M14.3 18.4h3" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.2"/><path d="M23.6 15.4a1.9 1.9 0 1 1 2.6 1.8c-.7.3-.9.7-.9 1.4" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.2"/><circle cx="25.3" cy="20.4" r=".75" fill="#fff"/><path d="M21 30C20 33 17 33.2 16.4 35.8S13.6 38.8 11.8 39.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" class="kt"/><path d="M19.1 32.9l-1.9-1.4v2.6zM19.1 32.9l1.6 1.6.7-2.5z" class="k1"/><path d="M15.4 37.3l-1.9-1.4v2.6zM15.4 37.3l1.6 1.6.7-2.5z" class="k3"/></g></svg>';

export const GUIDES = [
  ['what-is-the-11-plus', 'What is the 11+?', 'How the 11+ works, who sits it, what it tests and how scores are used.'],
  ['11-plus-by-year', 'The 11+ year by year', 'What to do in Years 3, 4, 5 and 6, and how much time it really takes.'],
  ['exams', '11+ exams explained', 'Kent, Bucks, GL, CSSE, Sutton SET, FSCE, ISEB and independent school tests.'],
  ['key-dates', '11+ key dates', 'When registration closes, when the tests are sat and when results arrive.'],
  ['schools', 'Grammar schools by area', 'Selected grammar schools, the test each one uses and how to contact them.'],
  ['sats', 'Year 6 SATs guide', 'The KS2 SATs papers, scaled scores and how to prepare calmly.'],
  ['help-at-home', 'Helping your child at home', 'Practical, low-stress ways to support 11+ and SATs preparation.']
];

function page({ title, desc, body, depth = 0, active = '', scripts = [], styles = [], bodyClass = 'landing site' }) {
  const p = depth ? '../' : '';
  const nav = [['index.html#school', 'How it works', ''], ['skills.html', 'Kite Club Studio', 'skills'], ['try.html', 'Try it free', 'try'], ['guides/index.html', '11+ guides', 'guides'], ['index.html#pricing', 'Pricing', '']];
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#3B5BDB">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">
<link rel="icon" href="${p}assets/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${p}assets/icons/icon-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700;800&display=swap">
<link rel="stylesheet" href="${p}assets/css/styles.css">
<link rel="stylesheet" href="${p}assets/css/landing.css">${styles.map(c => `\n<link rel="stylesheet" href="${p}${c}">`).join('')}
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="top-in"><a class="brand" href="${p}index.html">${LOGO}<span>KitePrep</span><small class="slogan">11+ ready. SATs ready. Secondary school ready.</small></a>
<nav class="lnav" aria-label="Site">${nav.map(([h, l, k]) => `<a href="${p}${h}"${k === active ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
<div class="top-r"><a class="btn sm ghost" href="${p}app.html#/login">Log in</a><a class="btn sm primary" href="${p}app.html#/welcome" target="_blank" rel="noopener">Free trial</a>
<details class="mnav"><summary aria-label="Menu">☰</summary><nav aria-label="Site menu">${nav.map(([h, l]) => `<a href="${p}${h}">${l}</a>`).join('')}<a href="${p}app.html#/login">Log in</a></nav></details></div></div></header>
<main id="main">
${body}
</main>
<footer class="sitefoot"><div class="wrap sf-grid">
  <div><a class="brand" href="${p}index.html">${LOGO}<span>KitePrep</span></a><p class="slogan-f">11+ ready. SATs ready. Secondary school ready.</p><p class="muted sm">The online 11+ and SATs school for Years 3–6. Short lessons, adaptive practice and clear reports for parents.</p></div>
  <div><h4>Free tools</h4><a href="${p}check.html">Readiness check</a><a href="${p}try.html">Practice questions</a><a href="${p}try.html#words">Word games</a><a href="${p}try.html#fractions">Fraction Arcade</a><a href="${p}try.html#papers">Free practice papers</a><a href="${p}skills.html">11+ Foundation Assessment Check</a><a href="${p}app.html#/login">Demo family</a></div>
  <div><h4>11+ guides</h4>${GUIDES.slice(0, 6).map(([s, t]) => `<a href="${p}guides/${s}.html">${t}</a>`).join('')}</div>
  <div><h4>KitePrep</h4><a href="${p}index.html#pricing">Pricing</a><a href="${p}privacy.html">Privacy policy</a><a href="${p}terms.html">Terms and refunds</a><a href="mailto:hello@kiteprep.com">Contact us</a></div>
</div><p class="wrap muted sm sf-legal">© ${new Date().getFullYear()} KitePrep. Exam information is checked regularly, but formats and dates change: always confirm with the school or local authority.</p><p class="wrap muted sm sf-indep">${esc(INDEPENDENCE)}</p></footer>
${scripts.map(s => `<script type="module" src="${p}${s}"></script>`).join('\n')}
</body>
</html>
`;
}

/* ---------- guides ---------- */
const guideShell = (slug, title, lede, sections, { faq = [] } = {}) => {
  const toc = sections.map(([h]) => h);
  const id = h => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const others = GUIDES.filter(g => g[0] !== slug);
  return `<div class="wrap guide">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a> › <a href="index.html">11+ guides</a> › <span>${esc(title)}</span></nav>
  <div class="g-grid"><article class="g-body">
    <p class="eyebrow">11+ guide · updated ${UPDATED}</p><h1>${esc(title)}</h1><p class="lede">${lede}</p>
    ${sections.map(([h, html]) => `<section id="${id(h)}"><h2>${esc(h)}</h2>${html}</section>`).join('\n    ')}
    ${faq.length ? `<section id="questions"><h2>Common questions</h2>${faq.map(([q, a]) => `<details class="g-faq"><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</section>` : ''}
    <p class="g-note g-indep"><b>About this guide:</b> ${esc(INDEPENDENCE)}</p>
    <div class="g-cta"><div><h3>Find your starting point</h3><p>The 11+ Foundation Assessment Check in the Kite Club Studio: timed maths and English checks for children starting Year 3, 4 or 5, with a parent report and a two-week plan.</p></div><a class="btn primary" href="../skills.html">Start the check</a></div>
  </article>
  <aside class="g-side"><div class="g-toc"><h4>On this page</h4>${toc.map(h => `<a href="#${id(h)}">${esc(h)}</a>`).join('')}${faq.length ? '<a href="#questions">Common questions</a>' : ''}</div>
    <div class="g-toc"><h4>More guides</h4>${others.map(([s, t]) => `<a href="${s}.html">${esc(t)}</a>`).join('')}</div></aside></div></div>
  ${faq.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) })}</script>` : ''}`;
};
const ul = items => `<ul class="g-list">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const table = (head, rows) => `<div class="scrollx"><table class="g-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const note = t => `<p class="g-note">${t}</p>`;

const G = {};
G['what-is-the-11-plus'] = guideShell('what-is-the-11-plus', 'What is the 11+?', 'The 11+ is the entrance test for grammar schools in England and Northern Ireland, and many independent schools use similar papers. It is sat in the autumn of Year 6, when most children are 10 or 11.', [
  ['Who sits the 11+', `<p>Only some areas of England still have grammar schools, so only some children sit the test. Kent, Buckinghamshire, Lincolnshire, Trafford and parts of London, Essex, Birmingham and the West Midlands have the most. Elsewhere, grammar schools are scattered, and children may travel some distance to them.</p><p>Sitting the test is optional, and your child needs to be registered for it, usually by the summer of Year 5. Each area runs its own test, so the format depends on which schools you are aiming for.</p>`],
  ['What it tests', `${table(['Subject', 'What it covers'], [
    ['English', 'Reading comprehension, vocabulary, spelling, punctuation and grammar. Some tests include a short piece of writing.'],
    ['Maths', 'The Key Stage 2 curriculum up to the end of Year 5 (and some of Year 6), with an emphasis on problem solving.'],
    ['Verbal reasoning', 'Puzzles with words and letters: codes, hidden words, analogies, letter and number sequences.'],
    ['Non-verbal reasoning', 'Puzzles with shapes and patterns: sequences, odd one out, reflections, rotations and matrices.']])}<p>Not every test includes all four. The Essex (CSSE) and Sutton tests, for example, are English and maths only. See <a href="exams.html">11+ exams explained</a> for each format.</p>`],
  ['How scores work', `<p>Most 11+ tests report a <b>standardised score</b> rather than a raw mark. The raw mark is adjusted for the child's age in months, so that a child born in August is not disadvantaged against one born in September. On most tests the average score is 100, and scores typically range from about 70 to 140.</p><p>Each area or school then sets its own qualifying score, and in many areas the highest scorers are offered places first. A child can "pass" (reach the qualifying score) and still not be offered a place at an oversubscribed school, so it is worth reading each school's admission criteria carefully.</p>`],
  ['Grammar and independent schools', `<p>Grammar schools are state schools, so there are no fees. Independent schools set their own entrance tests, often in December or January of Year 6. Many now use the online ISEB Common Pre-Test, followed by their own papers and an interview. Scholarships usually involve harder papers.</p>`],
  ['Applying for a place', `<p>Sitting the test is not the same as applying. You still apply for all state secondary schools, grammar schools included, through your local authority by <b>31 October of Year 6</b>. Offers are made on National Offer Day, 1 March.</p>`]
], { faq: [
  ['Can my child sit the 11+ if we live outside the area?', 'Often yes, but rules vary. Some areas test out-of-area children at a test centre, and some schools give priority to local children. Check each school\'s admission policy.'],
  ['Does my child need a tutor?', 'No. Many children prepare successfully with regular, structured practice at home. What matters most is familiarity with the question types, a strong reading habit and confident arithmetic.'],
  ['When should we start preparing?', 'Most families begin focused preparation in Year 5. Before that, reading widely and secure times tables are the best foundations. See <a href="11-plus-by-year.html">the 11+ year by year</a>.']] });

G['11-plus-by-year'] = guideShell('11-plus-by-year', 'The 11+ year by year', 'A calm, realistic plan from Year 3 to the test. The right amount of practice depends on the child, but these are sensible starting points.', [
  ['Year 3: build the foundations', `${ul(['<b>Read every day</b>, including books slightly above your child\'s comfort level. Talk about new words.', '<b>Times tables</b>: aim for quick recall of 2, 3, 4, 5, 8 and 10.', '<b>Puzzles for fun</b>: word games, codes, spot-the-pattern and simple logic puzzles.', 'No formal 11+ practice is needed yet.'])}<p class="g-time">About 10 minutes a day, mostly reading.</p>`],
  ['Year 4: widen the skills', `${ul(['All times tables to 12 × 12 (every Year 4 child sits the national <a href="sats.html">times tables check</a> in June).', 'Start meeting verbal and non-verbal reasoning question types in short, relaxed sessions.', 'Keep a "new words" notebook from reading.', 'Spelling and punctuation: apostrophes, speech marks, commas in lists.'])}<p class="g-time">About 15 minutes on most days.</p>`],
  ['Year 5: the main preparation year', `${ul(['<b>Find out which test your target schools use</b>, and its format.', '<b>Register for the test</b>: most areas close registration in the summer term of Year 5.', 'Work through every topic in the syllabus, then focus on weaker areas.', 'From spring, add short timed practice so the pace of the real test feels normal.', 'Try one or two full practice papers in the summer holidays, but avoid drilling paper after paper.'])}<p class="g-time">Around 20–30 minutes on most days, with breaks in the holidays.</p>`],
  ['Year 6: the test and beyond', `${ul(['September: the test itself in most areas. Keep the last weeks light: confidence matters more than cramming.', 'October: results arrive in most areas, and the secondary school application closes on <b>31 October</b>.', 'December–January: independent school entrance exams.', 'May: the KS2 SATs for every Year 6 pupil.'])}`],
  ['Keeping it healthy', `<p>The children who do best are usually the ones who stay curious and rested. Keep sessions short, praise effort more than scores, and protect time for sport, friends and play. If preparation is causing worry or tears, ease off: a steady run-up beats a stressful one.</p>`]
], { faq: [
  ['Is it too late to start in Year 6?', 'Not if your child is secure in the Year 5 curriculum. Focus on the question types in your test\'s format and on timed practice. A few months of focused work can make a real difference.'],
  ['How many practice papers should my child do?', 'Fewer than most people think. A full paper every week or two in the final months is plenty; the rest of the time, targeted practice on weaker topics is more useful.']] });

const subjectNames = s => s.map(x => SUBJECTS[x].name).join(', ');
G['exams'] = guideShell('exams', '11+ exams explained', 'Each area and school chooses its own test. These are the main formats, what each one covers, and how the questions are answered.', [
  ...Object.entries(EXAMS).filter(([k]) => k !== 'universal' && k !== 'sats').map(([k, e]) => [e.name, `<p class="muted sm">${esc(e.board)} · ${esc(e.type)}</p><p>${esc(e.summary)}</p>${table(['Subjects', 'How answers are given'], [[esc(subjectNames(e.subjects)), esc(e.answerFormat || 'Varies by school')]])}${SCHOOL_NOTES[k] ? `<p class="muted sm">${esc(SCHOOL_NOTES[k])}</p>` : ''}`]),
  ['Not sure yet?', `<p>If you haven't chosen schools, prepare broadly: all four subjects, a mix of multiple-choice and written answers, and timed practice. KitePrep's All-Rounder plan does exactly this, and you can switch to a specific test later without losing progress.</p>`]
], { faq: [['Which test does my local grammar school use?', 'Check the school\'s admissions page or your local authority\'s 11+ page; the test provider can change between years. Our <a href="schools.html">schools guide</a> lists the test used by a selection of schools.'], ['Are CEM tests still used?', 'Some schools that used CEM-style tests have moved to other providers. If a school\'s page mentions CEM, check that it is current for your child\'s year of entry.']] });

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const groups = [['Kent', ['kent']], ['Buckinghamshire', ['bucks']], ['Essex (CSSE)', ['csse']], ['Sutton', ['sutton']], ['Most other grammar school areas', ['gl']], ['Independent schools', ['independent', 'iseb']]];
const dateRows = ex => KEY_DATES.filter(d => d.exams !== '*' && ex.some(e => d.exams.includes(e))).map(d => [esc(d.title), `Year ${d.year}`, esc(d.usual || `${MONTHS[d.month]} of Year ${d.year}`)]);
G['key-dates'] = guideShell('key-dates', '11+ key dates', 'The usual pattern of registration, test and results dates. Exact dates are published by each local authority or school, usually in the spring, so always check the official date.', [
  ['For every child', table(['What', 'When', 'Usually'], KEY_DATES.filter(d => d.exams === '*').map(d => [esc(d.title), `Year ${d.year}`, esc(d.usual || MONTHS[d.month])]))],
  ...groups.map(([name, ex]) => [name, table(['What', 'When', 'Usually'], dateRows(ex))]),
  ['Never miss a deadline', `<p>KitePrep families get these dates for their child's target test, with email reminders three weeks and three days before each deadline. You can enter the confirmed date once it's published, and add any date to your calendar.</p>`]
], { faq: [['What happens if we miss the registration deadline?', 'Late registrations are sometimes accepted for a good reason, but often not. Contact the local authority or school straight away. Missing registration usually means the child can\'t sit the main test with their year group.']] });

const byExam = Object.keys(EXAMS).map(k => [k, SCHOOLS.filter(s => s.exam === k && s.phone)]).filter(([, l]) => l.length);
G['schools'] = guideShell('schools', 'Grammar schools by area', `A selection of grammar schools, the test each one uses, and how to contact them. Contact details were checked against the Department for Education's school register and each school's website in ${esc(SCHOOLS_CHECKED)}.`, [
  ...byExam.map(([k, list]) => [EXAMS[k].name, `<div class="g-schools">${list.map(s => `<div class="g-school"><h3>${esc(s.name)}</h3><p class="muted sm">${esc(s.intake || '')}${s.intake ? ' school · ' : ''}${esc(s.area)}</p><p>${esc(s.address)}</p><p class="sm"><a href="tel:${esc(s.phone.replace(/\s/g, ''))}">${esc(s.phone)}</a> · <a href="${esc(s.web)}" rel="noopener" target="_blank">Website</a>${s.email ? ` · <a href="mailto:${esc(s.email)}">Email</a>` : ''}</p></div>`).join('')}</div>`]),
  ['Finding other schools', `<p>For a full list near you, use the government's <a href="https://www.get-information-schools.service.gov.uk/" rel="noopener" target="_blank">Get Information about Schools</a> service and filter by "selective" admissions, or see your local authority's secondary admissions pages.</p>`]
]);

G['sats'] = guideShell('sats', 'Year 6 SATs guide', 'Every Year 6 pupil in England sits the Key Stage 2 national tests (the SATs) in May. They are not pass-or-fail tests for children, but they help secondary schools understand where each child is.', [
  ['The papers', `${table(['Paper', 'Time', 'What it covers'], [
    ['English reading', '1 hour', 'Three texts of increasing difficulty, with questions on retrieval, inference, vocabulary and the writer\'s choices.'],
    ['Grammar, punctuation and spelling: paper 1', '45 minutes', 'Grammar terms and punctuation (active and passive, tenses, relative clauses, the subjunctive…).'],
    ['Spelling: paper 2', 'About 15 minutes', '20 words read aloud in sentences.'],
    ['Maths paper 1: arithmetic', '30 minutes', 'Written methods: long multiplication and division, fractions, decimals and percentages.'],
    ['Maths papers 2 and 3: reasoning', '40 minutes each', 'Problem solving and applying maths in context.']])}<p>Writing is assessed by teachers through the year rather than in a test.</p>`],
  ['Scaled scores', `<p>Raw marks are converted into <b>scaled scores from 80 to 120</b>. A score of <b>100 or more</b> means the child has met the expected standard. The Department for Education uses 110 or more as its “higher standard” in school statistics. The conversion is published each summer, after the tests.</p>`],
  ['When results arrive', `<p>Schools receive results in early July, and parents receive them in the end-of-year report.</p>`],
  ['The Year 4 times tables check', `<p>In June of Year 4, every child sits the multiplication tables check: 25 questions on an on-screen keypad, with 6 seconds per question. There is no pass mark, but it shows how quickly a child recalls facts to 12 × 12.</p>`],
  ['Preparing well', ul(['Short daily arithmetic practice, using written methods.', 'Learn the grammar terms (they\'re only a short list, and they come up every year).', 'Read every day, and talk about why the writer chose particular words.', 'In the spring, try past papers under timed conditions; they are free on GOV.UK.'])]
], { faq: [['Can my child fail the SATs?', 'No. Children receive a scaled score; 100 means they met the expected standard. Secondary schools use the results alongside their own assessments.']] });

G['help-at-home'] = guideShell('help-at-home', 'Helping your child at home', 'You don\'t need to be a teacher to make a real difference. These habits help with the 11+, the SATs and school in general.', [
  ['Reading is the biggest lever', `<p>Vocabulary and comprehension are tested directly in English and verbal reasoning, and reading widely improves both more than any worksheet. Mix fiction, non-fiction, poetry and news, and include some books a little above your child's current level. Ask about the story, and about the words: "What do you think <i>reluctant</i> means here?"</p>`],
  ['Make arithmetic automatic', `<p>Quick recall of times tables and number bonds frees your child's working memory for the harder parts of a problem. Five minutes a day of quick-fire questions works better than an hour once a week.</p>`],
  ['Get familiar with reasoning', `<p>Verbal and non-verbal reasoning are rarely taught in school, so the question types can feel strange at first. Once a child has seen each type a few times, most find them fun. Little and often is the rule.</p>`],
  ['Practise in the real format', `<p>In the final months, practise in the format of your child's actual test: multiple choice or written answers, and the real timings. It makes the day itself feel familiar.</p>`],
  ['Look after wellbeing', ul(['Keep sessions short and end on a success.', 'Praise effort and strategies, not just scores.', 'Explain that the test is one way into one kind of school, and that there are good futures down every path.', 'Protect sleep, play and time with friends, especially in the final weeks.'])]
]);

G['index'] = `<div class="wrap guide"><nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a> › <span>11+ guides</span></nav>
  <p class="eyebrow">Free guides for parents · updated ${UPDATED}</p><h1>11+ and SATs guides</h1><p class="lede">Clear, practical information on how the 11+ works, what each test involves, the key dates and how to help at home. Written for parents, and checked regularly.</p>
  <div class="g-cards">${GUIDES.map(([s, t, d]) => `<a class="g-card" href="${s}.html"><h2>${esc(t)}</h2><p>${esc(d)}</p><span>Read the guide →</span></a>`).join('')}</div>
  <p class="g-note g-indep"><b>About these guides:</b> ${esc(INDEPENDENCE)}</p>
  <div class="g-cta"><div><h3>Find your starting point</h3><p>The 11+ Foundation Assessment Check in the Kite Club Studio: timed maths and English checks for children starting Year 3, 4 or 5, with a parent report and a two-week plan.</p></div><a class="btn primary" href="../skills.html">Start the check</a></div></div>`;

/* ---------- write ---------- */
mkdirSync(ROOT + 'guides', { recursive: true });
for (const [slug, title, desc] of GUIDES) writeFileSync(`${ROOT}guides/${slug}.html`, page({ title: `${title} | KitePrep`, desc, body: G[slug], depth: 1, active: 'guides' }));
writeFileSync(`${ROOT}guides/index.html`, page({ title: '11+ and SATs guides for parents | KitePrep', desc: 'Free, practical guides to the 11+ and KS2 SATs: how the tests work, exam formats, key dates, grammar schools and helping at home.', body: G.index, depth: 1, active: 'guides' }));

writeFileSync(`${ROOT}check.html`, page({ title: 'Free 11+ readiness check | KitePrep', desc: 'A free 8-minute 11+ readiness check matched to your child\'s year group, with a clear summary and next steps. No account needed.', active: 'check', scripts: ['assets/js/check-page.js'], body: `<div class="wrap tool" id="check-app">
  <section class="tool-intro"><p class="eyebrow">Free · no account needed</p><h1>11+ readiness check</h1><p class="lede">Twelve questions matched to your child's year group and target test. Each one adapts to how they're doing. At the end you'll see how they're getting on in each subject, with the answers, worked solutions and clear next steps.</p>
    <p class="muted">Want a fuller picture? The <a class="link" href="skills.html">11+ Foundation Assessment Check</a> in the Kite Club Studio is a timed maths and English check with a detailed parent report.</p>
    <ul class="tool-facts"><li><b>About 8 minutes</b><span>Best done in one sitting</span></li><li><b>Year 3 to Year 5</b><span>Judged against their own year</span></li><li><b>Nothing to install</b><span>Phone, tablet or computer</span></li></ul></section>
  <section class="card tool-card" data-setup><noscript><p>The check needs JavaScript switched on.</p></noscript></section>
</div>` }));

writeFileSync(`${ROOT}skills.html`, page({ title: 'Kite Club Studio: 11+ Foundation Assessment Check | KitePrep', desc: 'The 11+ Foundation Assessment Check: a timed maths and English check for children starting Year 3, 4 or 5, with spoken timing cues, new questions every time and a parent report with gaps, strengths and a two-week plan.', active: 'skills', scripts: ['assets/js/skills-page.js'], styles: ['assets/css/skills.css'], body: `<div class="studio" id="studio">
  <aside class="sk-side"><div class="sk-brand">${LOGO}<div><b>Kite Club</b><small>Studio</small></div></div>
    <h4>Workspace</h4><nav aria-label="Kite Club Studio"><a href="#" data-nav="studio"><span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg></span>Learning studio</a><a href="#reports" data-nav="reports"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 17v-3M12 17v-5M15 17v-2"/></svg></span>Parent reports</a><a href="#guide" data-nav="guide"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5C5.5 4.5 8.5 4.5 12 6.5c3.5-2 6.5-2 9-1V19c-2.5-1-5.5-1-9 1-3.5-2-6.5-2-9-1z"/><path d="M12 6.5V20"/></svg></span>Parent guide</a></nav>
    <p class="sk-foot">The Kite Club is KitePrep’s members’ programme</p></aside>
  <div class="sk-main"><div class="sk-top"><h2 data-title>Learning studio</h2><button class="sk-sound" data-sound aria-pressed="true"><span>Sound on</span></button></div>
    <div data-view tabindex="-1"><noscript><p>The Kite Club Studio needs JavaScript switched on.</p></noscript></div></div>
</div>` }));

writeFileSync(`${ROOT}try.html`, page({ title: 'Try KitePrep free: 11+ practice, lessons and word games', desc: 'Try KitePrep without signing up: 11+ practice questions with worked solutions, a lesson from Pip and vocabulary games, all matched to your child\'s year group.', active: 'try', scripts: ['assets/js/try-page.js'], body: `<div class="wrap tool" id="try-app">
  <section class="tool-intro"><p class="eyebrow">Free · no account needed</p><h1>Try KitePrep</h1><p class="lede">Everything here is the real thing, taken from inside KitePrep. Choose your child's year group, and the questions, lessons and words are pitched at the right level.</p>
    <div class="yr-pick" role="radiogroup" aria-label="Year group" data-years></div></section>
  <section class="card tool-card" id="practise"><div class="tc-h"><div><h2>Practice questions</h2><p class="muted">Five questions with instant marking and a worked solution after each one.</p></div></div><div data-practice></div></section>
  <section class="card tool-card" id="lesson"><div class="tc-h"><div><h2>A lesson from Pip</h2><p class="muted">Short animated lessons teach each topic before practice. Pip reads them aloud (turn your sound on).</p></div></div><div data-lesson></div></section>
  <section class="card tool-card" id="words"><div class="tc-h"><div><h2>Word games</h2><p class="muted">Vocabulary is tested in English and verbal reasoning. These games use words chosen for each year group.</p></div></div><div data-words></div></section>
  <section class="card tool-card" id="fractions"><div class="tc-h"><div><h2>Fraction Arcade</h2><p class="muted">Fractions come up in every 11+ maths paper. Shade, compare, match, add and place them on a number line, at three levels, or race the 60-second blitz.</p></div></div><div data-fractions></div></section>
  <section class="card tool-card" id="studio"><div class="tc-h"><div><h2>11+ Foundation Assessment Check</h2><p class="muted">Find your starting point. For children starting Year 3, 4 or 5: timed maths and English checks with a friendly tutor who reads out the timings. New questions every time, and a parent report with gaps, strengths and a two-week plan, saved to your account.</p></div><a class="btn primary" href="skills.html">Open the Kite Club Studio</a></div></section>
  <section class="card tool-card" id="papers"><div class="tc-h"><div><h2>Free 11+ practice papers</h2><p class="muted">A full timed paper in each subject to download and print, with a separate answer booklet. Papers 2 to 10 for every subject come with a KitePrep plan or free trial.</p></div></div>
    <div class="scrollx"><table class="ptable"><tbody>${PAPER_SUBJECTS.map(s => `<tr><td><b>${s.icon} ${s.name}: Paper 1</b><br><small class="muted">${s.time} · ${s.format}</small></td><td style="text-align:right;white-space:nowrap"><a class="btn sm" href="${paperUrl(s.key, 1)}" target="_blank" rel="noopener">Questions (PDF)</a> <a class="btn sm ghost" href="${paperUrl(s.key, 1, true)}" target="_blank" rel="noopener">Answers (PDF)</a></td></tr>`).join('')}</tbody></table></div>
    <p class="muted small">${esc(INDEPENDENCE)}</p></section>
  <section class="card tool-card" id="parents"><div class="tc-h"><div><h2>The parent dashboard</h2><p class="muted">See a demo family's dashboard: progress by topic, gaps, homework, reports and readiness.</p></div><a class="btn" href="app.html" data-try-demo>Open the demo family</a></div></section>
</div>` }));
console.log('Built check.html, try.html, skills.html and', GUIDES.length + 1, 'guide pages');
