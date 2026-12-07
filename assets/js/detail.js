// Full-page breakdowns behind every explained figure (the hover gives the summary; a click opens this).
// Routes: #/kid/explain/<kind>/<arg>/<section>  ·  #/parent/child/<id>/explain/<kind>/<arg>/<section>
import { esc } from './util.js';
import { TOPICS, SYLLABUS } from './data/syllabus.js';
import { SUBJECTS } from './data/exams.js';
import { subName } from './data/skills.js';
import * as st from './store.js';
import { ring, bar, tick, date, rel, tip, activityChart, go, $ } from './ui.js';
import * as X from './explain.js';
import { trajectoryChart } from './parent.js';

const L = st.L; const DAY = 864e5;
const fmtDay = d => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const pc = x => x == null ? '—' : Math.round(x) + '%';
const KINDS = { readiness: 'Exam readiness', streak: 'Learning streak', rewards: 'Coins & house points', year: 'Year group & level', topic: 'Topic breakdown', subject: 'Subject breakdown', activity: 'Activity', percentile: 'How they compare', profile: 'Learning profile' };

export function renderDetail(root, c, parts, { base, parent = false }) {
  const [kind, arg, section] = parts; if (!c) return go(base || '#/');
  if (kind === 'homework') return go(parent ? `${base}/homework` : '#/kid/homework');
  if (kind === 'plan') return go(`${base}/plan`);
  if (kind === 'house') return go(parent ? `${base}/rewards` : '#/kid/house');
  const body = ({ readiness, streak, rewards, year, topic, subject, activity, percentile, profile })[kind];
  if (!body) return go(base);
  const who = parent ? esc(c.name) : 'you';
  root.innerHTML = `<p class="crumb"><a class="link" href="${base}" data-back>← Back</a></p>
    <div class="page-h"><p class="eyebrow">Full breakdown · ${parent ? esc(c.name) + ' · ' : ''}Year ${c.year}</p><h1>${esc(kind === 'topic' && TOPICS[arg] ? TOPICS[arg].title : kind === 'subject' && SUBJECTS[arg] ? SUBJECTS[arg].name : KINDS[kind])}</h1></div>
    <div class="detail">${body(c, arg, { who, parent, base })}</div>`;
  const back = $('[data-back]', root); back.onclick = e => { if (history.length > 1) { e.preventDefault(); history.back(); } };
  if (section) { const el = document.getElementById('sec-' + section); if (el) { el.classList.add('flash'); setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); } }
}
const sec = (id, title, html, intro = '') => `<section class="card" id="sec-${id}"><h3>${title}</h3>${intro ? `<p class="muted">${intro}</p>` : ''}${html}</section>`;
const table = (head, rows, cls = '') => `<div class="scrollx"><table class="ptable ${cls}"><thead><tr>${head.map(h => `<th${/^#/.test(h) ? ' class="num"' : ''}>${h.replace(/^#/, '')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const kpis = items => `<div class="kpis">${items.map(([v, l, t]) => `<div${t ? tip(t) : ''}><b>${v}</b><small>${l}</small></div>`).join('')}</div>`;
const tlink = (c, id, ctx) => `<a class="link" href="${ctx.parent ? ctx.base : '#/kid'}/explain/topic/${id}">${TOPICS[id].title}</a>`;

/* ---------- exam readiness, predicted score, trend ---------- */
function readiness(c, _, ctx) {
  const r = L.readinessModel(c); const tot = r.subjects.reduce((a, s) => a + (r.weights[s] || 25), 0);
  const weekly = []; const h = c.model?.history || []; for (let w = 7; w >= 0; w--) { const from = Date.now() - (w + 1) * 7 * DAY, to = Date.now() - w * 7 * DAY; const xs = h.filter(x => { const t = new Date(x.d).getTime(); return t > from && t <= to; }); if (xs.length) weekly.push({ to, r: Math.round(xs.reduce((a, x) => a + x.r, 0) / xs.length) }); }
  return kpis([[r.readiness + '%', 'Exam ready'], [r.rangeText, 'Estimated score range'], [r.target, 'Target score'], [r.daysLeft > 0 ? r.daysLeft : '—', r.goalLabel === 'end of Year 5' ? 'Days to 11+ ready' : 'Days to exam']]) +
  sec('calc', '1. How exam readiness is calculated', table(['Subject', '#Subject mastery', '#Exam weight', '#Contribution'], r.subjects.map(s => `<tr><td><a class="link" href="${ctx.parent ? ctx.base : '#/kid'}/explain/subject/${s}">${SUBJECTS[s].name}</a></td><td class="num">${r.bySubject[s]}%</td><td class="num">${Math.round((r.weights[s] || 25) / tot * 100)}%</td><td class="num">${(r.bySubject[s] * (r.weights[s] || 25) / tot).toFixed(1)}</td></tr>`).concat(`<tr><td><b>Exam readiness</b></td><td></td><td class="num">100%</td><td class="num"><b>${r.readiness}%</b></td></tr>`)),
    `Readiness is a weighted average: each subject's mastery multiplied by how much that subject counts in ${esc(st.profile(c).name)}, then added up.`) +
  r.subjects.map(s => { const ts = SYLLABUS[s].filter(t => !t.writing); return sec('sub-' + s, `${SUBJECTS[s].icon} ${SUBJECTS[s].name}: ${r.bySubject[s]}%`, table(['Topic', 'Stage', '#Mastery', '#Answers', '#Share of subject'], ts.map(t => { const m = c.model?.topics?.[t.id]; const p = m?.n ? m.p * 100 : (c.progress?.[t.id]?.done ? 85 : 5); return `<tr><td>${tlink(c, t.id, ctx)}</td><td><span class="chip ${L.stage(c, t.id).chip}">${L.stage(c, t.id).label}</span></td><td class="num">${Math.round(p)}%${m?.n ? '' : ' <small class="muted">(not started)</small>'}</td><td class="num">${m?.n || 0}</td><td class="num">${(p / ts.length).toFixed(1)}</td></tr>`; })), `Subject mastery is the average of its ${ts.length} topics. Topics not started yet count as 5%.`); }).join('') +
  sec('predicted', '2. Predicted score', `<ol class="steps"><li>Start from readiness: <b>${r.readiness}%</b>.</li><li>Convert it to the ${r.scale.name} scale (${r.scale.min} to ${r.scale.max}): ${r.scale.min} + ${r.readiness} × ${r.scale.k} = <b>${r.baseStd}</b>.</li>${r.mockStd ? `<li>A mock was taken in the last 45 days (estimated score ${r.mockStd}), so the two are averaged: (${r.baseStd} + ${r.mockStd}) ÷ 2 = <b>${r.predictedStd}</b>.</li>` : '<li>No mock in the last 45 days, so no mock adjustment.</li>'}<li>Compare with the target (${r.target}): ${r.predictedStd >= r.target ? `<b>${r.predictedStd - r.target} above</b>` : `<b>${r.target - r.predictedStd} below</b>`}.</li></ol><p class="muted sm">This is an estimate to guide revision. Each school sets its own pass mark and the real test's standardisation can differ.</p>`) +
  sec('trend', '3. Progress over time & projection', `${trajectoryChart(c, r)}${weekly.length ? table(['Week ending', '#Average readiness'], weekly.map(w => `<tr><td>${date(w.to)}</td><td class="num">${w.r}%</td></tr>`)) : ''}
    <ol class="steps"><li>A readiness snapshot is saved each day ${ctx.who} practise${ctx.parent ? 's' : ''} (${r.points} in the last 6 weeks).</li><li>A straight line is fitted through them: <b>${r.slopePerWeek == null ? 'not enough data yet' : (r.slopePerWeek >= 0 ? '+' : '') + r.slopePerWeek + ' points a week'}</b>.</li>${r.projected != null ? `<li>Projection to the exam: ${r.readiness}% + trend × ${r.daysLeft} days × 0.75 = <b>${r.projected}%</b>, a score of about <b>${r.projectedStd}</b>. (The 0.75 allows for progress slowing as topics are mastered.)</li><li>${r.onTrack ? `On track: the projected score reaches the target of ${r.target}.` : `Needs a push: about <b>+${r.neededPerWeek} points a week</b> is needed to reach ${r.target}.`}</li>` : '<li>Add an exam date in the Study plan to see a projection.</li>'}</ol>`);
}

/* ---------- streak calendar ---------- */
function streak(c) {
  const days = st.activity(c, 56); const max = Math.max(1, ...days.map(d => d.n)); const pad = (days[0].day.getDay() + 6) % 7;
  const cells = Array(pad).fill('<i class="cal-pad"></i>').concat(days.map(d => `<i class="cal-d" style="--a:${d.n ? 0.25 + 0.75 * d.n / max : 0}"${tip(`<b>${fmtDay(d.day)}</b><br>${d.n} questions, ${d.ok} correct, ${d.mins} min`)}></i>`));
  const active = days.filter(d => d.n).length;
  return kpis([[c.streak, 'Current streak (days)'], [Math.max(c.bestStreak || 0, c.streak), 'Best streak'], [active, 'Active days (8 weeks)'], [Math.round(days.reduce((a, d) => a + d.n, 0) / Math.max(1, active)), 'Questions per active day']]) +
  sec('cal', 'Last 8 weeks', `<div class="cal"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>${cells.join('')}</div><p class="muted sm">Darker squares mean more questions answered that day. Hover over a square for the details.</p>`) +
  sec('rules', 'How the streak works', `<ul class="ticks"><li>A day counts when you open your school and learn on it.</li><li>Learning on consecutive days adds 1 each day.</li><li>Missing a day starts the streak again at 1, but the best streak is kept.</li><li>Badges at 3 and 7 days in a row.</li></ul>`);
}

/* ---------- coins & house points ledger ---------- */
function rewards(c) {
  const led = (c.ledger || []).slice().reverse(); const by = {};
  for (const x of c.ledger || []) { const k = x.r.replace(/:.*$/, ''); (by[k] ||= { c: 0, h: 0, n: 0 }); by[k].c += x.c; by[k].h += x.h; by[k].n += x.n; }
  const h = st.HOUSES.find(x => x.id === c.house);
  return kpis([[c.coins, 'Coins now'], [c.housePoints, `House points (${h.name})`], [(c.ledger || []).filter(x => x.c > 0).reduce((a, x) => a + x.c, 0), 'Coins earned (recorded)'], [-(c.ledger || []).filter(x => x.c < 0).reduce((a, x) => a + x.c, 0), 'Coins spent']]) +
  sec('summary', 'Where they came from', table(['Reason', '#Times', '#Coins', '#House points'], Object.entries(by).sort((a, b) => b[1].c - a[1].c).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${v.n}</td><td class="num">${v.c > 0 ? '+' : ''}${v.c}</td><td class="num">${v.h ? '+' + v.h : '—'}</td></tr>`))) +
  sec('house', 'House points', `<p>${h.name} house. You add <b>+1</b> per correct answer, <b>+5</b> per on-time homework, <b>+10</b> per mastered topic and <b>+15</b> per mock. Every pupil in ${h.name} adds to the monthly House Cup.</p>`) +
  sec('ledger', 'Day by day', led.length ? table(['Date', 'Reason', '#Coins', '#House pts'], led.slice(0, 120).map(x => `<tr><td>${fmtDay(x.d)}</td><td>${esc(x.r)}${x.n > 1 ? ` <small class="muted">×${x.n}</small>` : ''}</td><td class="num ${x.c < 0 ? 'bad' : ''}">${x.c > 0 ? '+' : ''}${x.c}</td><td class="num">${x.h ? '+' + x.h : ''}</td></tr>`)) : '<p class="muted">Nothing recorded yet.</p>') +
  sec('rules', 'How to earn coins', `<ul class="ticks"><li>Correct answer: +10 (+5 with a hint), plus a +5 speed bonus under 80% of the target time with no hint.</li><li>Mastering a topic: +100. Passing a review: +20. Fixing a mix-up: +15.</li><li>Homework on time: +30. Mock exam: +150. Check-up part: +50. Timetable lesson: +15. Writing: +40.</li><li>Badges: +25 each. Finishing a whole subject: +500.</li></ul>`);
}

/* ---------- year group & working levels ---------- */
function year(c, _, ctx) {
  const E = L.expectedLevel(c); const age = st.ageOf(c.dob); const ts = st.profile(c).subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing));
  return kpis([[`Year ${c.year}`, 'Year group'], [age ?? '—', 'Age'], [L.LEVELS[E].short, 'Expected level'], [L.belowList(c).length, 'Topics catching up']]) +
  sec('levels', 'The three levels', table(['Level', 'Standard', 'Used for'], [1, 2, 3].map(l => `<tr class="${l === E ? 'hl' : ''}"><td>${l}</td><td>${L.levelName(l)}</td><td>${l < E ? 'Catch-up only (topics the check-up found below the year standard)' : l === E ? `<b>Year ${c.year} starting level</b>: practice, check-up and mastery checks` : 'Stretch: reached by answering well'}</td></tr>`)),
    `${c.dob ? `Date of birth ${new Date(c.dob).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}: Year ${c.year} this school year (age on 1 September − 4). It moves up each September.` : `Year ${c.year} was set by a parent. Add a date of birth in Settings and it updates automatically each September.`}`) +
  sec('topics', 'Level by topic', table(['Topic', 'Check-up placement', 'Practising at', 'Reliable at', 'Status'], ts.map(t => { const pl = L.placement(c, t.id); const mn = L.minLevel(c, t.id); const wl = L.workingLevel(c, t.id); const below = mn < E;
    return `<tr><td>${tlink(c, t.id, ctx)}</td><td>${pl ? ({ above: 'Above', at: 'At', below: 'Below', 'well-below': 'Well below' })[pl.status] : '<span class="muted">not checked</span>'}</td><td>${L.LEVELS[mn].short}</td><td>${wl ? L.LEVELS[wl].short : '—'}</td><td>${below ? '<span class="chip c-warn">Catching up</span>' : '<span class="chip c-good">Year standard+</span>'}</td></tr>`; })),
    '"Reliable at" means 70%+ correct over the last 6 questions at that level. When a catching-up topic is reliable at the year level, it steps up automatically.');
}

/* ---------- one topic, every number ---------- */
function topic(c, id, ctx) {
  const t = TOPICS[id]; if (!t) return '<p>Unknown topic.</p>'; const x = st.topicStats(c, id); const m = c.model?.topics?.[id]; const p = c.progress?.[id]; const co = st.cohort(c, id); const k = L.confidence(c, id);
  const recent = (m?.recent || []).slice().reverse(); const acc15 = (p?.a || []).slice(-15);
  let w = 0, sc = 0; const accRows = acc15.map((a, i) => { const wt = 1 + i / 15; w += wt; sc += a.c ? wt : 0; return `<tr><td>${acc15.length - i}</td><td>${fmtDay(a.d)}</td><td>${a.c ? '✓' : '✗'}</td><td class="num">${wt.toFixed(2)}</td></tr>`; }).reverse();
  const mis = L.misconceptions(c, { days: 365 }).filter(z => z.topic === id);
  return kpis([[x.answered ? x.mastery + '%' : '—', 'Mastery', X.mastery(c, id)], [x.answered ? x.acc + '%' : '—', 'Recent accuracy', X.accuracy(c, id)], [x.answered ? x.avgTime + 's' : '—', `Avg speed (target ${x.target}s)`, X.speed(c, id)], [x.answered ? k.label : '—', 'Confidence', X.confidence(c, id)]]) +
  sec('stage', `Stage: ${x.stage.label}`, `<ol class="journey">${['Learn with Pip', 'Guided practice', 'Practice', 'Mastery check', 'Mastered ✓'].map((l, i) => `<li class="${i < x.stage.step || (i === 4 && x.stage.step === 4) ? 'done' : i === x.stage.step ? 'cur' : ''}">${l}</li>`).join('')}</ol>
    <ul class="ticks"><li>Knowledge gap: under 40% mastery. Improving: 40–69%. Confident: 70%+.</li><li>Mastered: passed a 5-question mastery check, 4/5 with no hints, at the ${L.levelName(L.expectedLevel(c))} and above.${m?.lastCheck ? ` Last check: ${m.lastCheck.correct}/${m.lastCheck.total} on ${fmtDay(m.lastCheck.at)} (${m.lastCheck.passed ? 'passed' : 'not passed'}).` : ''}</li>
    ${m?.review ? `<li>Spaced review: ${m.review.due <= Date.now() ? '<b>due now</b>' : 'next ' + rel(m.review.due)} (every ${m.review.interval} days, lengthening after each successful review).</li>` : ''}
    <li>Level: practising at ${L.levelName(L.minLevel(c, id))}${L.placement(c, id) ? `. Check-up placement: ${L.placement(c, id).status}` : ''}.</li></ul>`) +
  sec('mastery', `Mastery: ${x.mastery}%, answer by answer`, recent.length ? table(['When', 'Mode', 'Level', 'Skill', 'Result', '#Time', '#Hints', 'Felt', '#Mastery after'], recent.map(a => `<tr><td>${fmtDay(a.d)}</td><td>${a.mo || (a.x ? 'check-up' : 'practice')}</td><td>${L.LEVELS[a.l]?.short || a.l}</td><td>${a.sb && subName(id, a.sb) ? esc(subName(id, a.sb)) : '—'}</td><td>${a.c ? '<span class="good">✓ correct</span>' : '<span class="bad">✗ wrong</span>'}${a.m ? ' <small>(mix-up)</small>' : ''}</td><td class="num">${a.s}s</td><td class="num">${a.h || ''}</td><td>${({ sure: '😎', ok: '🙂', unsure: '😟' })[a.f] || ''}</td><td class="num">${a.p != null ? a.p + '%' : '—'}</td></tr>`)) : '<p class="muted">No answers yet.</p>',
    'Mastery is updated after every answer (Bayesian Knowledge Tracing). A correct answer raises it more at harder levels and less with hints or when very slow. A wrong answer lowers it, but one slip never wipes out progress. The last 30 answers are shown, newest first.') +
  sec('accuracy', `Recent accuracy: ${x.acc}%`, acc15.length ? `${table(['#', 'When', 'Result', '#Weight'], accRows)}<p>Weighted correct ${sc.toFixed(2)} ÷ total weight ${w.toFixed(2)} = <b>${x.acc}%</b>. All-time: ${p.k}/${p.n} (${x.lifetimeAcc}%).</p>` : '<p class="muted">No answers yet.</p>', 'The last 15 answers, with newer answers counting more (the oldest × 1.0 up to the newest × 1.93). This shows current form.') +
  sec('speed', `Speed: ${x.avgTime}s per question`, acc15.length ? `<p>Average of the last ${acc15.length} answer times: (${acc15.map(a => a.s).join(' + ')}) ÷ ${acc15.length} = <b>${x.avgTime}s</b>. Exam-pace target: <b>${x.target}s</b>.</p><div class="scale3"><span${x.speed === 'Fast' ? ' class="on"' : ''}>Fast: under ${Math.round(x.target * .8)}s</span><span${x.speed === 'On pace' ? ' class="on"' : ''}>On pace: up to ${Math.round(x.target * 1.15)}s</span><span${x.speed === 'Needs speed' ? ' class="on"' : ''}>Needs speed: slower</span></div>` : '<p class="muted">No answers yet.</p>') +
  sec('confidence', `Confidence: ${k.label}${k.score ? ` (${k.score}/100)` : ''}`, k.parts ? table(['Part', '#Value', '#Weight', '#Points'], [['Accuracy at year level', k.parts.acc, 45], ['Speed vs target', k.parts.speed, 20], ['Answering without hints', k.parts.indep, 20], [`How sure you felt${k.parts.rated < 3 ? ' (too few ratings: uses accuracy)' : ` (${k.parts.rated} ratings)`}`, k.parts.self, 15]].map(([a, v, wt]) => `<tr><td>${a}</td><td class="num">${v}%</td><td class="num">${wt}%</td><td class="num">${(v * wt / 100).toFixed(1)}</td></tr>`).concat(`<tr><td><b>Confidence score</b></td><td></td><td></td><td class="num"><b>${k.score}</b></td></tr>`)) + '<p class="muted sm">From the last 12 answers. High 80+, Good 60–79, Building 40–59, Low under 40.</p>' : '<p class="muted">Appears after a few answers.</p>') +
  sec('skills', 'Skills in this topic', L.skills(c, id).length ? table(['Skill', '#Mastery', '#Questions', '#Correct'], L.skills(c, id).map(s => `<tr><td>${esc(s.name)}</td><td class="num">${s.p == null ? '—' : bar(s.p * 100) + ' ' + Math.round(s.p * 100) + '%'}</td><td class="num">${s.n}</td><td class="num">${s.acc == null ? '—' : s.acc + '%'}</td></tr>`)) : '<p class="muted">This topic is tracked as one skill.</p>') +
  sec('mixups', 'Mix-ups spotted', mis.length ? `<ul class="prio">${mis.map(z => `<li><span class="sdot"></span><div><b>${esc(z.label)}</b><p>${z.count} time${z.count > 1 ? 's' : ''}, last ${rel(z.last)} · ${z.fixed ? 'fix lesson done' : 'fix lesson on the learning path'}</p></div></li>`).join('')}</ul>` : '<p class="muted">None spotted. 🎉</p>') +
  sec('percentile', `Compared with others: ${co.pct == null ? '—' : co.pct + 'th percentile'}`, co.pct == null ? '<p class="muted">Appears after a few answers.</p>' : `<ol class="steps"><li>Recent accuracy: <b>${x.acc}%</b>.</li><li>Year ${c.year} pupils preparing for the same exam average <b>${co.mean}%</b>, spread ±${co.sd}% (${co.size.toLocaleString()} pupils, ${co.live ? 'live data' : 'estimated until 20+ pupils have done this topic'}).</li><li>${x.acc}% is ${Math.abs(x.acc - co.mean)} points ${x.acc >= co.mean ? 'above' : 'below'} average, which is better than about <b>${co.pct}%</b> of pupils: <b>${co.band}</b>.</li><li>Cohort speed: ${co.time}s per question vs your ${x.avgTime}s.</li></ol>`);
}

/* ---------- subject ---------- */
function subject(c, s, ctx) {
  const ts = SYLLABUS[s].filter(t => !t.writing); const sm = st.subjectSummary(c, s); const mm = Math.round(L.subjectMastery(c, s) * 100);
  return kpis([[mm + '%', 'Subject mastery', X.subjectMastery(c, s)], [`${sm.complete}/${sm.total}`, 'Topics mastered'], [sm.answered, 'Questions answered'], [sm.acc + '%', 'Average accuracy']]) +
  sec('topics', 'Every topic', table(['', 'Topic', 'Stage', '#Mastery', '#Accuracy', '#Speed', 'Confidence', 'Level'], ts.map(t => { const x = st.topicStats(c, t.id); return `<tr><td>${tick(x.complete)}</td><td>${tlink(c, t.id, ctx)}</td><td><span class="chip ${x.stage.chip}">${x.stage.label}</span></td><td class="num">${x.answered ? x.mastery + '%' : '—'}</td><td class="num">${x.answered ? x.acc + '%' : '—'}</td><td class="num">${x.answered ? x.avgTime + 's' : '—'}</td><td>${x.answered ? x.confidence.label : '—'}</td><td>${L.LEVELS[L.minLevel(c, t.id)].short}</td></tr>`; })),
    `Subject mastery = average topic mastery (${ts.map(t => { const m = c.model?.topics?.[t.id]; return Math.round(m?.n ? m.p * 100 : (c.progress?.[t.id]?.done ? 85 : 5)); }).join(' + ')}) ÷ ${ts.length} = <b>${mm}%</b>. Topics not started count as 5%. Tap a topic for its own breakdown.`);
}

/* ---------- activity ---------- */
function activity(c) {
  const days = st.activity(c, 28); const recent = days.slice(-7); const bySub = {}; const since = Date.now() - 7 * DAY;
  for (const l of c.log.filter(l => l.d >= since)) { const s = TOPICS[l.topic]?.subject; if (!s) continue; (bySub[s] ||= { n: 0, k: 0, s: 0 }); bySub[s].n++; bySub[s].k += l.c; bySub[s].s += l.s; }
  return kpis([[recent.reduce((a, d) => a + d.n, 0), 'Questions (7 days)'], [recent.reduce((a, d) => a + d.mins, 0) + 'm', 'Study time (7 days)'], [recent.filter(d => d.n).length + '/7', 'Active days'], [c.dailyMins || 30, 'Daily goal (min)']]) +
  sec('chart', 'Last 4 weeks', activityChart(days)) +
  sec('subjects', 'This week by subject', Object.keys(bySub).length ? table(['Subject', '#Questions', '#Correct', '#Minutes'], Object.entries(bySub).map(([s, v]) => `<tr><td>${SUBJECTS[s].name}</td><td class="num">${v.n}</td><td class="num">${Math.round(v.k / v.n * 100)}%</td><td class="num">${Math.round(v.s / 60)}</td></tr>`)) : '<p class="muted">No questions this week yet.</p>') +
  sec('days', 'Day by day', table(['Day', '#Questions', '#Correct', '#Minutes'], days.slice().reverse().map(d => `<tr><td>${fmtDay(d.day)}</td><td class="num">${d.n}</td><td class="num">${d.n ? Math.round(d.ok / d.n * 100) + '%' : '—'}</td><td class="num">${d.mins}</td></tr>`)), 'Study time adds up the time spent answering questions. Lesson videos and reading explanations aren\'t counted.');
}

/* ---------- percentile across topics ---------- */
function percentile(c, _, ctx) {
  const ts = st.profile(c).subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)).filter(t => st.topicStats(c, t.id).answered); const co = st.cohortOverall(c);
  return kpis([[co ? co.pct + 'th' : '—', 'Overall percentile', X.overallPercentile(c)], [co ? st.stdScore(co.pct) : '—', 'Estimated score'], [ts.length, 'Topics compared'], [co ? (co.live ? 'Live' : 'Estimated') : '—', 'Data source']]) +
  sec('topics', 'Topic by topic', table(['Topic', '#Accuracy', '#Cohort avg', '#Spread', '#Pupils', '#Percentile', 'Band'], ts.map(t => { const x = st.topicStats(c, t.id); const k = st.cohort(c, t.id); return `<tr><td>${tlink(c, t.id, ctx)}</td><td class="num">${x.acc}%</td><td class="num">${k.mean == null ? '—' : k.mean + '%'}</td><td class="num">${k.sd == null ? '—' : '±' + k.sd}</td><td class="num">${k.size.toLocaleString()}</td><td class="num"><b>${k.pct ?? "—"}</b></td><td>${k.band}${k.live ? '' : ' <small class="muted">(est.)</small>'}</td></tr>`; })),
    `Each percentile compares recent accuracy with Year ${c.year} pupils preparing for the same exam, using the cohort's average and spread. The overall figure is the average of these (${ts.map(t => st.cohort(c, t.id).pct).join(', ')}) = <b>${co ? co.pct : '—'}</b>. Comparisons are anonymous.`);
}

/* ---------- learning profile ---------- */
function profile(c, _, ctx) {
  const pace = L.pace(c); const ind = L.independence(c); const cal = L.calibration(c);
  const ts = Object.entries(c.model?.topics || {}).filter(([, t]) => t.n >= 5 && t.p0 != null).map(([id, t]) => ({ id, p0: t.p0, p: t.p, n: t.n, g: (t.p - t.p0) / t.n * 10 })).sort((a, b) => b.g - a.g);
  const buckets = { Morning: [], Afternoon: [], Evening: [] }; for (const l of c.log.slice(-400)) { const hr = new Date(l.d).getHours(); (hr < 12 ? buckets.Morning : hr < 17 ? buckets.Afternoon : buckets.Evening).push(l); }
  const rated = Object.values(c.model?.topics || {}).flatMap(t => t.recent).filter(x => x.f); const cell = (f, ok) => rated.filter(x => x.f === f && !!x.c === ok).length;
  const hintBy = Object.entries(c.model?.topics || {}).map(([id, t]) => ({ id, n: t.recent.length, h: t.recent.filter(x => x.h > 0).length })).filter(x => x.n >= 5).sort((a, b) => b.h / b.n - a.h / a.n).slice(0, 8);
  return kpis([[esc(pace.label), 'Pace', X.pace(c)], [pace.speedLabel, 'Speed'], [ind ? ind.hintRate + '%' : '—', 'Questions with hints', X.independence(c)], [cal ? cal.overconfident + '%' : '—', '"Very sure" but wrong', X.calibration(c)]]) +
  sec('pace', 'Pace: mastery gained per 10 questions', ts.length ? table(['Topic', '#Started at', '#Now', '#Answers', '#Gain per 10'], ts.map(z => `<tr><td>${tlink(c, z.id, ctx)}</td><td class="num">${pc(z.p0 * 100)}</td><td class="num">${pc(z.p * 100)}</td><td class="num">${z.n}</td><td class="num">${(z.g * 100).toFixed(1)}</td></tr>`)) + `<p>Average gain: <b>${pace.velocity == null ? '—' : (pace.velocity * 100).toFixed(1)} points per 10 questions</b>. 12+ is quick, 5–11 steady, under 5 needs more practice per topic. ${esc(pace.advice)}</p>` : '<p class="muted">Needs at least 5 answers in a topic.</p>') +
  sec('time', 'Best time of day', table(['When', '#Questions', '#Accuracy'], Object.entries(buckets).map(([k, a]) => `<tr><td>${k}</td><td class="num">${a.length}</td><td class="num">${a.length ? Math.round(a.filter(x => x.c).length / a.length * 100) + '%' : '—'}</td></tr>`)), 'From the last 400 answers. Morning is before 12, afternoon 12–5pm, evening after 5pm.') +
  sec('independence', 'Independence (hint use)', ind ? `<p>${ind.hintRate}% of the last ${ind.answers} practice answers used a hint: ${ind.earlier}% in the earlier half and ${ind.recent}% in the recent half${ind.recent < ind.earlier ? ', so becoming more independent' : ind.recent > ind.earlier ? ', so leaning on hints more lately' : ''}.</p>${hintBy.length ? table(['Topic', '#Answers', '#With hints'], hintBy.map(z => `<tr><td>${tlink(c, z.id, ctx)}</td><td class="num">${z.n}</td><td class="num">${Math.round(z.h / z.n * 100)}%</td></tr>`)) : ''}` : '<p class="muted">Appears after some practice.</p>') +
  sec('calibration', 'Confidence calibration', rated.length ? table(['How sure', '#Right', '#Wrong'], [['😎 Very sure', 'sure'], ['🙂 Fairly sure', 'ok'], ['😟 Not sure', 'unsure']].map(([l, f]) => `<tr><td>${l}</td><td class="num">${cell(f, true)}</td><td class="num">${cell(f, false)}</td></tr>`)) + '<p class="muted sm">Well calibrated means "very sure" is nearly always right, and "not sure" is often wrong. Ratings are collected in check-ups and mastery checks.</p>' : '<p class="muted">No self-ratings yet: they come from check-ups and mastery checks.</p>');
}
