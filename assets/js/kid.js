// Child dashboard: "My School Day" — personalised timetable, learning path, check-up, topic journeys, homework, mocks, rewards.
import { esc, R, seeded } from './util.js';
import { SYLLABUS, TOPICS, question } from './data/syllabus.js';
import { SUBJECTS, EXAMS } from './data/exams.js';
import { WRITING_PROMPTS, WRITING_CHECKLIST } from './gen/english.js';
import * as st from './store.js';
import { ring, bar, tick, statusChip, speedChip, subjTag, date, rel, toast, showCert, go, ask, tip, $, $$ } from './ui.js';
import { runSession, renderResults } from './session.js';
import { runPaper } from './paper.js';
import { lessonVideo, fixVideo, playVideo, estSeconds, PIP_SVG, tutorSVG, tutorFor, tutorName, say, soundSupported } from './tutor.js';
import { challengeQuestion, setPendingChallenge } from './boards.js';
import * as T from './trial.js';
import { subName } from './data/skills.js';
import * as X from './explain.js';
import * as H from './houses.js';
import { ks2Card, ks2Year, mountKs2Reports } from './ks2.js';
import * as SCH from './schedule.js';
import * as PT from './progress-tests.js';
import { pickUpCard } from './syllabus-browser.js';
import { getResume, saveResume, clearResume, resumeLabel } from './resume.js';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const avatar = c => { const bg = st.SHOP.find(s => s.id === c.equipped.bg); const hat = st.SHOP.find(s => s.id === c.equipped.hat); return `<span class="kav" style="background:${bg ? bg.css : ''}">${c.avatar}${hat ? `<span class="khat">${hat.emoji}</span>` : ''}</span>`; };
const house = c => st.HOUSES.find(h => h.id === c.house);
const mins = s => Math.max(1, Math.round(s / 60));

/** The pupil menu: grouped, shown as a side menu on bigger screens (see sidenav in app.js) and a scrolling row on phones. */
export const KID_MENU = [['My learning', [['home', '🏫', 'School day'], ['path', '🧭', 'My path'], ['subjects', '📚', 'Syllabus'], ['homework', '📒', 'Homework'], ['mocks', '📝', 'Tests & mocks']]],
  ['Practice', [['boards', '✏️', 'Whiteboard'], ['reading', '📖', 'Reading'], ['words', '🔤', 'Word games'], ['fractions', '🍕', 'Fraction Arcade'], ['tables', '✖️', 'Times tables'], ['videos', '🎬', 'Videos']]],
  ['Me', [['rewards', '🏆', 'Rewards'], ['certificates', '📜', 'Certificates'], ['help', '🙋', 'Ask a tutor']]]];
export function kidNav(active) {
  const cur = KID_MENU.flatMap(g => g[1]).find(x => x[0] === active);
  return `<nav class="kidnav sidenav" aria-label="Pupil menu"><button class="navtoggle" type="button" aria-expanded="false">☰ Menu${cur ? `: ${cur[2]}` : ''}<span aria-hidden="true">▾</span></button>${KID_MENU.map(([h, items]) => `<p class="navh">${h}</p>${items.map(([id, ic, l]) => `<a href="#/kid/${id}" class="${active === id ? 'on' : ''}"${active === id ? ' aria-current="page"' : ''}><span aria-hidden="true">${ic}</span>${l}</a>`).join('')}`).join('')}</nav>`;
}
const L_LVL = (c, id) => { const mn = st.L.minLevel(c, id), E = st.L.expectedLevel(c); return `<span class="chip ${mn < E ? 'c-warn' : 'c-new'}"${tip(mn < E ? `<b>Catching up</b><br>The check-up placed this topic below the Year ${c.year} standard, so questions start at ${st.L.levelName(mn)}. It steps up to the ${st.L.levelName(E)} once answers there are reliable (70%+ of the last 6).` : `<b>${st.L.levelName(E)} and above</b><br>Questions start at your year's standard and get harder as you answer well.`)}>${mn < E ? '⬆ Catching up: ' + st.L.LEVELS[mn].short : '🎒 ' + st.L.LEVELS[E].short + ' level+'}</span>`; };
const stageChip = s => `<span class="chip stagechip ${s.chip}">${s.kid}</span>`;
const KIDKIND = { trialrev: 'Revision', trialtest: 'Readiness test', learn: 'Learn', practice: 'Practice', check: 'Mastery check', review: 'Review', timed: 'Timed practice', mock: 'Mock exam', weekly: 'Weekly test', writing: 'Writing', fix: 'Fix a mix-up', stretch: 'Stretch' };

/* Daily timetable: today's sessions from the study plan (or the learning path when there is no plan). Stable for the day. */
export function timetable(c) {
  const today = new Date().toDateString();
  const tr = st.trialInfo(); const tday = tr.inTrial ? tr.day : 0;
  // Trial day 3: revision, then the readiness test (until the test is done).
  if (tr.inTrial && tr.testDay && !c.trial?.report) { if (!c.today || c.today.date !== today || c.today.tday !== 3) { c.today = { v2: true, tday: 3, date: today, periods: [{ id: 'p1', kind: 'trialrev', mins: 15 }, { id: 'p2', kind: 'trialtest', mins: T.TEST_MINUTES }], done: ['reg'] }; st.persist(); } return c.today; }
  if (!c.today || c.today.date !== today || !c.today.v2 || (c.today.tday || 0) !== tday) {
    st.refreshPlan(c); const plan = st.L.planToday(c); let periods = [];
    if (plan && plan.items.length) periods = plan.items.filter(it => it.kind !== 'revision').slice(0, 3).map((it, i) => ({ id: 'p' + (i + 1), ...it, source: 'plan' }));
    else periods = st.L.recommend(c, 6).filter(r => r.kind !== 'diagnostic').slice(0, 3).map((r, i) => ({ id: 'p' + (i + 1), kind: r.kind, topic: r.topic, sub: r.sub, mins: r.mins, source: 'path' }));
    c.today = { v2: true, tday, date: today, periods, rest: !!(plan && plan.rest) || SCH.studyOff(c, new Date()), done: ['reg'] }; st.persist();
  }
  return c.today;
}
function markPeriod(c, id) { if (c.today && !c.today.done.includes(id)) { c.today.done.push(id); st.earn(c, 15, 'Timetable lessons finished'); st.persist(); } }

export function kidHome(root, c) {
  setTimeout(() => { const b = root.querySelector('.pickup [data-continue]'); if (b) b.onclick = () => startActivity(root, c, { kind: ['learn', 'practice', 'check', 'review', 'stretch'].includes(b.dataset.kind) ? b.dataset.kind : 'practice', topic: b.dataset.continue }); });
  const pr = st.profile(c); const tt = timetable(c); const ready = st.readiness(c); const h = house(c); const diag = st.L.currentDiag(c);
  const hw = c.homework.filter(x => x.status !== 'done').sort((a, b) => a.due - b.due); const recs = st.L.recommend(c, 4);
  const day = SCH.dayInfo(c, new Date()); const studied = SCH.studiedOn(c);
  const rows = [{ id: 'reg', label: 'Registration', sub: `Streak: ${c.streak} day${c.streak === 1 ? '' : 's'} 🔥`, icon: '✅' }];
  tt.periods.forEach((p, i) => {
    const t = p.topic ? TOPICS[p.topic] : null;
    rows.push({ id: p.id, label: t ? `${KIDKIND[p.kind] || 'Lesson'}: ${SUBJECTS[t.subject].name}` : KIDKIND[p.kind], sub: t ? t.title + (p.sub && subName(p.topic, p.sub) ? ' · ' + subName(p.topic, p.sub) : '') : p.kind === 'trialrev' ? 'Go over what you learned on day 1 and 2 (15 min)' : p.kind === 'trialtest' ? `${T.TEST_MINUTES} minutes, all your subjects: show what you can do!` : p.kind === 'mock' ? 'This month\'s mock exam: a timed paper in your exam\'s format (about 45 min)' : p.kind === 'weekly' ? `${PT.WEEKLY.questions} questions in ${PT.WEEKLY.minutes} minutes: this week\'s topics, your gaps and your strengths` : 'Timed writing task', icon: t ? SUBJECTS[t.subject].icon : p.kind === 'trialrev' ? '🔁' : p.kind === 'trialtest' ? '🎯' : p.kind === 'mock' ? '📝' : p.kind === 'weekly' ? '📋' : '✍️', period: p, subject: t?.subject, act: true });
  });
  const lessonMins = tt.periods.reduce((a, p) => a + (p.mins || 15), 0);
  const trialDay3 = tt.tday === 3 && tt.periods.some(p => p.kind === 'trialtest');
  if (!trialDay3) rows.push({ id: 'break', label: 'Break (optional)', sub: 'Only if you feel up to it: stretch, have a drink and a snack, then come back for revision.', icon: '🍎', brk: true });
  if (!trialDay3) rows.push({ id: 'rev', label: 'Revision: 15 min', sub: 'Mixed questions on what you learned today, to help it stick.', icon: '🔁', rev: true });
  // Times follow the child's own schedule: after school on a school day, more flexible at weekends and in the holidays.
  const lens = rows.map(r => r.id === 'reg' ? 5 : r.brk ? 10 : r.rev ? 15 : r.period?.mins || 15); const at = SCH.rowTimes(day.start, lens);
  rows.forEach((r, i) => r.t = SCH.fmtTime(at[i]));
  rows.push({ id: 'hw', t: 'Home', label: 'Homework', sub: hw.length ? `${hw.length} to do: next due ${rel(hw[0].due)}` : 'All done! 🎉', icon: '📒', hw: true });
  root.innerHTML = `${kidNav('home')}${resumeCard(c)}${pickUpCard(c, { pupil: true })}
  ${greetingCard(c, tt)}
  ${trialBanner(c)}
  <section class="hello kid-hello"><div class="hello-l">${avatar(c)}<div><p class="yearline"><span class="clubchip" title="Every KitePrep pupil is a member of the Kite Club">🪁 Kite Club member</span> <span class="yearchip"${tip(X.yearGroup(c), 'year', c.id)}>🎒 Year ${c.year}${st.ageOf(c.dob) ? ` · age ${st.ageOf(c.dob)}` : ''}</span> <span class="goalchip"${tip(X.goal(c), 'readiness', c.id)}>🎯 ${st.L.scaleFor(c).exam} ready by ${new Date(st.L.goalInfo(c).date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span> <a class="housechip" href="#/kid/house" style="--hc:${h.color}"${tip(X.house(c))}>${H.houseOf(c).emoji} ${h.name} House</a> <span class="eyebrow">${esc(pr.name)}</span></p><h1>${c.prefs?.greet === false ? `${greet()}, ${esc(c.name)}!` : `${esc(c.name)}'s school day`}</h1><p class="muted">Your lessons today are chosen just for you, from what you know and what you're learning next.</p><p class="houseline">${H.houseOf(c).emoji} You're in <b>${h.name} House</b>: every correct answer earns a point for your house. <a class="link" href="#/kid/house">${H.showRace(c) ? 'See the house race →' : 'My house →'}</a></p></div></div>
    <div class="kstats"><div${tip(X.coins(c), 'rewards', c.id)}><b>🪙 ${c.coins}</b><small>Coins</small></div><div${tip(X.streak(c), 'streak', c.id)}><b>🔥 ${c.streak}</b><small>Day streak</small></div><div${tip(X.housePoints(c), 'house', c.id)}><b>🏠 ${c.housePoints}</b><small>House points</small></div><div class="kready"${tip(X.readiness(c), 'readiness', c.id)}>${ring(ready, { size: 58 })}<small>Exam ready</small></div></div></section>
  ${!diag || !diag.done ? `<section class="card path-card"><div class="row-between"><div><h2>🧭 ${diag ? 'Finish your check-up' : 'Start with your check-up'}</h2><p class="muted">A short check-up in each subject shows what you already know, so KitePrep can plan the right lessons for you. No marks, no pressure: just do your best!</p></div><a class="btn primary" href="#/kid/diagnostic">${diag ? 'Continue check-up' : 'Start check-up'}</a></div></section>` : ''}
  ${!H.askedThisWeek(c) && H.myWeek(c).pts > 0 && (c.prefs?.voiceSkip !== H.weekStart().toDateString()) ? `<section class="card voiceprompt" style="--hc:${h.color}"><div class="row-between"><b>💬 How do you feel about ${h.name} House this week?</b><span class="moods mini">${H.FEELINGS.map(([k, e, l]) => `<button class="btn sm ghost" data-mood="${k}" title="${l}" aria-label="${l}">${e}</button>`).join('')}<button class="btn sm ghost" data-voiceskip>Not now</button></span></div></section>` : ''}
  ${quickCards(c)}
  <section class="card path-card"><div class="row-between"><h2>✨ My learning path</h2><a class="link" href="#/kid/path">See everything →</a></div>${recList(recs.filter(r => r.kind !== 'diagnostic').slice(0, 3))}</section>
  <section class="card timetable">${dayBanner(c, day, studied, tt)}<h2>📅 Today's timetable <small class="muted">${lessonMins} min of lessons · optional break · 15 min revision · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}${tt.rest ? ' · rest day in your plan (bonus lessons below)' : ''}</small></h2>
    <ol class="tt">${rows.map(r => { const done = tt.done.includes(r.id) || (r.hw && !hw.length); return `<li class="tt-row clickrow ${done ? 'done' : ''} ${r.subject ? 's-' + r.subject : ''}" data-rowtt="${r.id}" tabindex="0" role="button"><span class="tt-time">${r.t}</span><span class="tt-ico" aria-hidden="true">${r.icon}</span><div class="tt-b"><b>${r.label}</b><small>${esc(r.sub)}</small></div>
      ${done ? '<span class="tick yes" aria-label="Done">✓</span>' : r.act ? `<div class="tt-act">${r.period.topic ? `<button class="btn sm ghost" data-watch="${r.period.topic}">▶ Lesson</button>` : ''}<button class="btn sm primary" data-period="${r.id}">Start</button></div>` : r.hw ? `<a class="btn sm primary" href="#/kid/homework">Open</a>` : r.brk ? `<button class="btn sm ghost" data-break>Done</button>` : r.rev ? `<button class="btn sm primary" data-rev>Start</button>` : ''}</li>`; }).join('')}</ol></section>
  <div class="two">
    <section class="card"><div class="row-between"><h3>📒 Homework diary</h3><a href="#/kid/homework" class="link">All homework →</a></div>
      <div class="hwcounts">${[['todo', 'To do', hw.filter(x => st.hwStatus(x) === 'Due').length, ''], ['overdue', 'Overdue', hw.filter(x => st.hwStatus(x) === 'Overdue').length, 'bad'], ['ontime', 'Done on time', c.homework.filter(x => st.hwStatus(x) === 'On time').length, 'good'], ['late', 'Done late', c.homework.filter(x => st.hwStatus(x) === 'Late').length, '']].map(([k, l, n, cl]) => `<a href="#/kid/homework?f=${k}" class="hwc"><b class="${n ? cl : ''}">${n}</b><small>${l}</small></a>`).join('')}</div>
      ${hw.length ? `<ul class="hwlist">${hw.slice(0, 4).map(x => hwRow(x)).join('')}</ul>` : '<p class="muted">No homework due. Amazing!</p>'}
      ${c.homework.some(x => x.status === 'done') ? `<p class="eyebrow">Recently handed in</p><ul class="hwlist">${c.homework.filter(x => x.status === 'done').sort((a, b) => b.completedAt - a.completedAt).slice(0, 2).map(x => hwRow(x)).join('')}</ul>` : ''}</section>
    <section class="card"><h3>📚 My syllabus</h3>${pr.subjects.map(s => { const sm = st.subjectSummary(c, s); return `<a class="subrow s-${s}" href="#/kid/subjects/${s}"><span>${SUBJECTS[s].icon} ${SUBJECTS[s].name}</span>${bar(sm.complete / sm.total * 100)}<small${tip(X.subjectTicks(c, s), `subject/${s}`, c.id)}>${sm.complete}/${sm.total} ✓</small></a>`; }).join('')}</section>
  </div>`;
  bindRecs(root, c, recs, tt); bindGreeting(root, c, tt);
  const tg = $('[data-trialgo]', root); if (tg) tg.onclick = () => trialActivity(root, c, c.trial?.revDone ? 'trialtest' : 'trialrev', null);
  $$('[data-mood]', root).forEach(b => b.onclick = () => { H.saveFeeling(c, { mood: b.dataset.mood }); st.earn(c, 5, 'Shared how you feel about your house'); toast('💬 Thanks! You can say more on your house page.'); kidHome(root, c); });
  const vs = $('[data-voiceskip]', root); if (vs) vs.onclick = () => { (c.prefs ||= {}).voiceSkip = H.weekStart().toDateString(); st.persist(); kidHome(root, c); };
  $$('[data-watch]', root).forEach(b => b.onclick = () => watchLesson(b.dataset.watch));
  const rb = $('[data-resume]', root); if (rb) rb.onclick = () => { const s = getResume(c); s ? resumeWork(root, c, s) : kidHome(root, c); };
  const rn = $('[data-resumeno]', root); if (rn) rn.onclick = () => $('[data-resumebar]', root)?.remove();
  $$('[data-period]', root).forEach(b => b.onclick = () => { const p = tt.periods.find(x => x.id === b.dataset.period); startActivity(root, c, { ...p, period: p.id, kind: p.kind === 'timed' ? 'timed' : p.kind }, () => markPeriod(c, p.id)); });
  const br = $('[data-break]', root); br && (br.onclick = () => { markPeriod(c, 'break'); kidHome(root, c); toast('🍎 Break done! Now 15 minutes of revision.'); });
  const rv = $('[data-rev]', root); rv && (rv.onclick = () => startActivity(root, c, { kind: 'revision', period: 'rev' }, () => markPeriod(c, 'rev')));
  const ex = $('[data-extra]', root); if (ex) ex.onclick = () => addExtra(root, c, tt);
}
/* The day at a glance: school day, weekend or holiday, when lessons start, extra lessons, and the 2½-hour rest reminder. */
function dayBanner(c, day, studied, tt) {
  const s = SCH.scheduleOf(c); const icon = day.type === 'term' ? (s.setting === 'home' ? '🏡' : '🏫') : day.type === 'weekend' ? '🛋️' : '🌴';
  const when = day.off ? 'No lessons planned today: a day off. Bonus lessons are there if you want them.' : day.flexible ? `Flexible start: begin when you’re ready. Suggested time ${SCH.fmtTime(day.start)}.` : `Lessons start at ${SCH.fmtTime(day.start)}${s.setting === 'school' ? ', after school' : ''}.`;
  const over = studied >= SCH.STUDY_LIMIT_MINS;
  const canExtra = day.extraAllowed || tt.rest;
  return `<div class="daybar t-${day.type}"><span class="daybar-i" aria-hidden="true">${icon}</span><div><b>${esc(day.label)}</b><small>${esc(when)}${studied ? ` · ${SCH.fmtMins(studied)} of learning so far today` : ''}</small></div>
    ${canExtra ? `<button class="btn sm ghost" data-extra>➕ Extra lessons</button>` : ''}</div>
    ${over ? `<div class="banner warn restnote"><div><b>⏸️ Time for a proper rest.</b> You’ve been learning for ${SCH.fmtMins(studied)} today. ${SCH.REST_MESSAGE}</div></div>` : ''}`;
}
/* Extra lessons (weekends and holidays, or any day if the parent allows it): two more lessons from the learning path. Past 2½ hours, a rest reminder comes first. */
async function addExtra(root, c, tt) {
  const studied = SCH.studiedOn(c);
  if (studied >= SCH.STUDY_LIMIT_MINS && !(await ask(`You’ve already been learning for ${SCH.fmtMins(studied)} today. ${SCH.REST_MESSAGE}`, { title: '⏸️ Time for a rest?', ok: 'Add them anyway', cancel: 'I’ll rest now' }))) return;
  const have = new Set(tt.periods.map(p => p.topic).filter(Boolean)); const n = tt.periods.length;
  const more = st.L.recommend(c, 10).filter(r => r.kind !== 'diagnostic' && r.topic && !have.has(r.topic)).slice(0, 2).map((r, i) => ({ id: 'x' + (n + i + 1), kind: r.kind, topic: r.topic, sub: r.sub, mins: r.mins, source: 'extra' }));
  if (!more.length) return toast('Nothing more to add right now. Great work!');
  tt.periods.push(...more); st.persist(); toast(`➕ ${more.length} extra lesson${more.length > 1 ? 's' : ''} added`); kidHome(root, c);
}
/* Spoken greeting by name when a pupil opens their dashboard (once a day automatically, replay any time). */
function greetingText(c, tt) {
  const first = tt.periods.find(p => p.topic); const n = tt.periods.length;
  if (tt.tday === 3 && tt.periods.some(p => p.kind === 'trialtest')) return `${greet()}, ${c.name}! It's day 3: a quick revision session, then your readiness test. Take your time, tap how sure you are, and just do your best. You've got this!`;
  return `${greet()}, ${c.name}! ${c.streak > 1 ? `You're on a ${c.streak} day streak, amazing! ` : 'Welcome back to the Kite Club! '}${first ? `Today you've got ${n} lesson${n > 1 ? 's' : ''}, starting with ${TOPICS[first.topic].title}.` : 'Let\'s pick something fun to learn today.'} Let's go!`;
}
function greetingCard(c, tt) {
  if (c.prefs?.greet === false) return '';
  return `<section class="greet card"><div class="greet-pip">${PIP_SVG('mini', { kite: true })}</div><div class="greet-b"><p class="bubble" data-greettext>${esc(greetingText(c, tt))}</p>
    <div class="cta">${soundSupported() ? '<button class="btn sm video" data-greet>🔊 Hear my greeting</button>' : '<span class="muted sm">🔇 Sound isn\'t available in this browser.</span>'}<button class="btn sm ghost" data-greetoff>Turn greetings off</button></div></div></section>`;
}
function bindGreeting(root, c, tt) {
  const b = $('[data-greet]', root); if (!b) { const off0 = $('[data-greetoff]', root); if (off0) off0.onclick = () => { (c.prefs ||= {}).greet = false; st.persist(); kidHome(root, c); }; return; }
  const pip = $('.greet .pip', root); const text = greetingText(c, tt);
  const speak = () => say(text, { onstart: () => pip && pip.classList.add('talking'), onend: () => pip && pip.classList.remove('talking') });
  b.onclick = speak; $('[data-greetoff]', root).onclick = () => { (c.prefs ||= {}).greet = false; st.persist(); try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } kidHome(root, c); };
  // Automatically once a day. Browsers only allow sound after a tap or click, which signing in (choosing the child / PIN) provides.
  const today = new Date().toDateString();
  if (c.greetedDay !== today && navigator.userActivation?.hasBeenActive !== false) { c.greetedDay = today; st.persist(); setTimeout(speak, 400); }
}
const hwRow = x => { const s = st.hwStatus(x); return `<li class="hw clickrow ${s.toLowerCase().replace(' ', '-')}" data-rowhw="${x.id}" tabindex="0" role="link"><div><b>${esc(x.title)}</b><small>${x.status === 'done' ? `${x.score}/${x.total} correct · handed in ${date(x.completedAt)}` : `${x.n} questions · ${x.mins} min limit · ${x.setBy === 'parent' ? 'set by your parent' : 'set by KitePrep'}`}</small></div><span class="chip ${s === 'Overdue' || s === 'Late' ? 'c-bad' : s === 'On time' ? 'c-good' : 'c-due'}">${s === 'Due' ? 'Due ' + rel(x.due) : s}</span></li>`; };
function recList(recs) {
  if (!recs.length) return '<p class="muted">You\'re all caught up. Try a mock exam or a stretch question!</p>';
  return `<ol class="recs">${recs.map((r, i) => { const t = r.topic ? TOPICS[r.topic] : null; return `<li class="rec clickrow ${t ? 's-' + t.subject : ''}" data-rowrec="${i}" tabindex="0" role="button" aria-label="${esc((KIDKIND[r.kind] || r.verb) + ': ' + (r.title || ''))}"><span class="ri" aria-hidden="true">${r.icon}</span><div><span class="kind">${KIDKIND[r.kind] || r.verb}</span><b>${esc(r.title || '')}${r.sub && subName(r.topic, r.sub) ? ` · ${esc(subName(r.topic, r.sub))}` : ''}</b><small>${esc(r.reason)}</small></div><button class="btn sm primary" data-rec="${i}">${r.verb} · ${r.mins} min</button></li>`; }).join('')}</ol>`;
}
function bindRecs(root, c, recs, tt = null) { const shown = recs.filter(r => r.kind !== 'diagnostic'); bindRows(root, c, { recs: root.querySelector('[data-allrecs]') ? recs : shown, tt }); $$('[data-rec]', root).forEach(b => b.onclick = () => { const list = root.querySelector('[data-allrecs]') ? recs : shown; startActivity(root, c, list[+b.dataset.rec]); }); }

export function kidPath(root, c) {
  const recs = st.L.recommend(c, 8); const due = st.L.reviewDue(c); const pr = st.profile(c);
  root.innerHTML = `${kidNav('path')}<div class="page-h"><p class="eyebrow">Made for you</p><h1>🧭 My learning path</h1><p class="muted">KitePrep watches how you learn and picks what will help you most next. Every step has a reason.</p></div>
  <section class="card path-card" data-allrecs>${recList(recs)}</section>
  <section class="card"><h3>🗺️ How you learn a topic</h3><ol class="journey"><li>Learn with your tutor</li><li>Guided practice</li><li>Practice</li><li>Mastery check</li><li>Mastered ✓</li></ol><p class="muted sm">Topics you've mastered come back for quick reviews so you never forget them${due.length ? `: <b>${due.length} review${due.length > 1 ? 's' : ''} due now</b>` : ''}.</p></section>
  ${pr.subjects.map(s => `<section class="card s-${s}"><h3>${SUBJECTS[s].icon} ${SUBJECTS[s].name}</h3><div class="stackrow"><span>My topics</span>${stageStack(c, [s])}<small>${st.subjectSummary(c, s).complete}/${SYLLABUS[s].filter(t => !t.writing).length}</small></div>
    <div class="chips">${SYLLABUS[s].filter(t => !t.writing).map(t => { const sg = st.L.stage(c, t.id); return `<a class="chip ${sg.chip}" href="#/kid/topic/${t.id}">${sg.key === 'mastered' ? '✓ ' : ''}${t.title}</a>`; }).join('')}</div></section>`).join('')}`;
  bindRecs(root, c, recs);
}
export function stageStack(c, subjects) {
  const ts = subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)); const n = {}; ts.forEach(t => { const k = st.L.stage(c, t.id).key; n[k] = (n[k] || 0) + 1; });
  return `<div class="stack" role="img" aria-label="${Object.entries(n).map(([k, v]) => `${v} ${st.L.STAGES[k].label}`).join(', ')}">${['mastered', 'confident', 'improving', 'gap', 'new'].map(k => n[k] ? `<i class="st-${k}" style="width:${n[k] / ts.length * 100}%" title="${n[k]} ${st.L.STAGES[k].label}"></i>` : '').join('')}</div>`;
}

export function watchLesson(topicId, onClose, back = null) {
  const t = TOPICS[topicId]; let ex = back ? back.ex : null; const c = st.activeChild();
  if (!t.writing && !ex) { ex = question(topicId, 1); ex.visualHtml = ex.visual || ''; if (ex.pics) ex.answerLabel = 'the figure shown in the explanation'; }
  const title = `${t.title}: animated lesson`; const sig = 'video|watch|' + topicId;
  let cta = ctaFor(topicId); if (cta) { const go2 = cta.onClick; cta = { ...cta, onClick: () => { clearResume(c, sig); go2(); } }; }
  playVideo(lessonVideo(t, ex, { challenge: chal(topicId) }), { title, start: back?.scene || 0, cta,
    onScene: i => saveResume(c, { sig, kind: 'video', title, scene: i, go: { watch: { topic: topicId, ex, scene: i } } }),
    onClose: () => { clearResume(c, sig); onClose && onClose(); } });
}
/** "Carry on where you stopped" on the school day. */
function resumeCard(c) {
  const s = getResume(c); if (!s) return ''; const l = resumeLabel(s);
  return `<section class="card resumebar" data-resumebar><div><p class="eyebrow">⏯ Unfinished</p><h2>Carry on where you stopped</h2><p class="muted"><b>${esc(l.title)}</b> · ${esc(l.where)}</p></div>
    <div class="cta"><button class="btn primary" data-resume>Carry on →</button><button class="btn ghost sm" data-resumeno>Not now</button></div></section>`;
}
/** Reopen a saved piece of work (resume.js) exactly where it was left. */
export function resumeWork(root, c, s) {
  const g = s.go;
  if (g.hash) return location.hash === g.hash ? null : go(g.hash);
  if (g.trial) return trialActivity(root, c, g.trial, null);
  if (g.watch) { if (!TOPICS[g.watch.topic]) return clearResume(c); go('#/kid/topic/' + g.watch.topic); return setTimeout(() => watchLesson(g.watch.topic, null, g.watch), 80); }
  if (g.act) { const a = g.act; if (a.topic && !TOPICS[a.topic]) return clearResume(c); return startActivity(root, c, a, a.period ? () => markPeriod(c, a.period) : null); }
}
/* Pip ends each lesson with a challenge question to work out on the whiteboard ("Check my working" reads it). */
let chalQ = null;
const chal = topicId => { const t = TOPICS[topicId]; const c = st.activeChild(); if (!c || t.writing || t.subject === 'english') { chalQ = null; return null; } chalQ = challengeQuestion(c, topicId); return chalQ; };
const ctaFor = topicId => chalQ ? { label: '✏️ Open my whiteboard', onClick: () => { setPendingChallenge(topicId, chalQ); go(`#/kid/challenge/${topicId}`); } } : null;

/** Run any learning activity: learn (lesson → guided), fix, practice, check, review, stretch, timed, mock, writing. */
export function startActivity(root, c, a, after) {
  if (!a) return;
  if (a.kind === 'diagnostic') return go('#/kid/diagnostic');
  if (a.kind === 'mock') return go('#/kid/mocks');
  if (a.kind === 'weekly') return weeklyTest(root, c, after);
  if (a.kind === 'writing') return go('#/kid/writing');
  if (a.kind === 'trialrev' || a.kind === 'trialtest') return trialActivity(root, c, a.kind, after);
  if (a.kind === 'revision') {
    const today = new Date(); today.setHours(0, 0, 0, 0); const topics = [...new Set(c.log.filter(l => l.d >= today.getTime()).map(l => l.topic))].filter(id => TOPICS[id]);
    if (!topics.length) return toast('Do a lesson first: revision goes over what you learned today.', 'bad');
    const per = Math.max(2, Math.ceil(8 / topics.length));
    return runSession(root, { child: c, mode: 'review', title: 'Revision: today\'s learning', items: topics.slice(0, 4).map(tp => ({ topic: tp, n: per })), shuffle: true, onExit: () => go('#/kid'), resume: { act: { kind: 'revision', period: a.period } },
      onFinish: res => { after && after(res); st.earn(c, 20, 'Revision finished'); st.persist(); renderResults(root, res, { child: c, onBack: () => go('#/kid'), title: 'Revision done! +20 coins', extra: `<p class="muted">Revising the same day helps new learning move into long-term memory. Topics: ${topics.slice(0, 4).map(id => TOPICS[id].title).join(', ')}.</p>` }); } });
  }
  const t = TOPICS[a.topic]; const back = () => go('#/kid');
  const finishWith = (res, extra, opts = {}) => { after && after(res); renderResults(root, res, { child: c, onBack: back, extra, ...opts }); };
  const nextStep = () => { const r = st.L.recommend(c, 3).find(x => x.kind !== 'diagnostic'); return r ? { label: `Next: ${KIDKIND[r.kind]} ${r.title || ''}`, go: () => startActivity(root, c, r) } : null; };
  // How to reopen this work if the window closes part-way (resume.js); lessons reopen at the same scene.
  const base = { kind: a.kind, topic: a.topic, sub: a.sub, period: a.period };
  const run = (mode, items, onDone, extra = {}) => runSession(root, { child: c, mode, title: extra.title || t.title, items, limitSec: extra.limitSec, onExit: back, onFinish: onDone, resume: { act: extra.act || base } });
  const video = (scenes, title, onClose, cta) => { const sig = `video|${a.kind}|${a.topic}`; const ex = scenes.ex;
    if (cta) { const go2 = cta.onClick; cta = { ...cta, onClick: () => { clearResume(c, sig); go2(); } }; }
    return playVideo(scenes, { title, cta, start: a.scene || 0, onScene: i => saveResume(c, { sig, kind: 'video', title, scene: i, go: { act: { ...base, ex, scene: i } } }), onClose: () => { clearResume(c, sig); onClose(); } }); };
  const lessonEx = () => { if (a.ex) return a.ex; const ex = question(a.topic, 1, a.sub); ex.visualHtml = ex.visual || ''; if (ex.pics) ex.answerLabel = 'the figure shown'; return ex; };
  const guided = () => run('guided', [{ topic: a.topic, n: 6, sub: a.sub }], res => { const s = st.topicStats(c, a.topic); finishWith(res, progressLine(c, a.topic), { title: 'Great learning!', next: { label: 'Keep practising →', go: () => startActivity(root, c, { kind: 'practice', topic: a.topic }) } }); void s; }, { title: `${t.title}: guided practice`, act: { ...base, kind: 'guided' } });
  const fixRun = () => run('fix', [{ topic: a.topic, n: 6, sub: a.sub }], res => { if (res.correct / res.total >= 0.67) st.finishFix(c, a.topic); finishWith(res, `<p>${res.correct / res.total >= 0.67 ? '🔧 <b>Mix-up fixed!</b> +15 coins. Pip will check it again in a review.' : 'Nearly there: we\'ll practise this again soon.'}</p>${progressLine(c, a.topic)}`, { next: nextStep() }); }, { title: `${t.title}: fixing a mix-up`, act: { ...base, kind: 'fixrun' } });
  switch (a.kind) {
    case 'learn': { const ex = lessonEx(); const sc = lessonVideo(t, ex, { challenge: chal(a.topic) }); sc.ex = ex; return video(sc, `${t.title}: animated lesson`, guided, ctaFor(a.topic)); }
    case 'fixrun': return fixRun();
    case 'fix': { const ex = lessonEx(); const mis = st.L.misconceptions(c).find(m => m.topic === a.topic); const sc = fixVideo(t, ex, null, mis ? mis.label : null); sc.ex = ex;
      return video(sc, `Fixing a mix-up: ${t.title}`, fixRun); }
    case 'guided': return guided();
    case 'check': return run('check', [{ topic: a.topic, n: 5 }], res => { const r = st.finishCheck(c, a.topic, res.correct, res.total, res.hints);
      finishWith(res, r.passed ? `<p class="good">🏅 Mastered! ${esc(t.title)} now has a tick. It'll come back for a quick review in 3 days.</p>` : `<p>You need 4 out of 5 to master this. Let's practise a little more first. You're close!</p>${progressLine(c, a.topic)}`, { title: r.passed ? 'Topic mastered!' : 'Almost there!', next: nextStep() });
      r.events.forEach(e => e.cert && setTimeout(() => showCert(e.cert), 700)); }, { title: `${t.title}: mastery check` });
    case 'review': return run('review', [{ topic: a.topic, n: 5 }], res => { const r = st.finishReview(c, a.topic, res.correct, res.total); finishWith(res, `<p>${r.ok ? `🔁 Still mastered! Next review in ${r.nextInDays} days. +20 coins` : 'A bit rusty: we\'ll review it again in 2 days.'}</p>`, { next: nextStep() }); }, { title: `${t.title}: review` });
    case 'stretch': return run('practice', [{ topic: a.topic, n: 8, level: 3 }], res => finishWith(res, progressLine(c, a.topic), { next: nextStep() }), { title: `${t.title}: stretch` });
    case 'timed': return run('practice', [{ topic: a.topic, n: 10 }], res => finishWith(res, progressLine(c, a.topic), { next: nextStep() }), { title: `${t.title}: timed practice`, limitSec: 10 * (question(a.topic, 2).target || 40) });
    default: return run('practice', a.sub ? [{ topic: a.topic, n: 5, sub: a.sub }, { topic: a.topic, n: 5 }] : [{ topic: a.topic, n: 10 }], res => finishWith(res, progressLine(c, a.topic), { next: st.L.readyForCheck(c, a.topic) ? { label: '🏅 Take the mastery check', go: () => startActivity(root, c, { kind: 'check', topic: a.topic }) } : nextStep() }), { title: `${t.title}: practice` });
  }
}
function progressLine(c, id) { const x = st.topicStats(c, id); return `<p class="muted">${TOPICS[id].title}: ${stageChip(x.stage)} · mastery <b>${x.mastery}%</b> · confidence <b>${x.confidence.label}</b>${x.checkReady ? ' · <b>ready for the mastery check!</b>' : ''}</p>`; }

export function kidSubjects(root, c, subject) {
  const pr = st.profile(c); const subs = subject ? [subject] : Object.keys(SYLLABUS);
  root.innerHTML = `${kidNav('subjects')}<div class="page-h"><p class="eyebrow">Syllabus</p><h1>${subject ? SUBJECTS[subject].name : 'My subjects'}</h1><p class="muted">Every topic in the 11+ syllabus. You get a tick when you pass a topic's mastery check: 4 out of 5 with no hints.</p></div>
    ${subject ? '' : `<div class="subgrid">${subs.map(s => { const sm = st.subjectSummary(c, s); return `<a href="#/kid/subjects/${s}" class="subcard s-${s}"><span class="subic">${SUBJECTS[s].icon}</span><b>${SUBJECTS[s].name}</b>${ring(Math.round(sm.complete / sm.total * 100), { size: 56 })}<small>${sm.complete}/${sm.total} topics mastered</small>${stageStack(c, [s])}${pr.subjects.includes(s) ? '' : '<span class="chip c-new">Not in your exam: bonus</span>'}</a>`; }).join('')}</div>`}
    ${subs.map(s => `<section class="s-${s}"><h2 class="subj-h">${SUBJECTS[s].icon} ${SUBJECTS[s].name}</h2><div class="scrollx"><table class="ptable"><thead><tr><th></th><th>Topic</th><th><span class="tipu"${tip('<b>Stage</b><br>Knowledge gap → improving → confident → mastered. Mastered needs a passed mastery check (4/5, no hints).')}>Stage</span></th><th class="num"><span class="tipu"${tip('<b>Mastery</b><br>KitePrep\'s estimate that the topic is learned, updated after every answer. Harder questions count more, and hints count less.')}>Mastery</span></th><th class="num"><span class="tipu"${tip('<b>Accuracy</b><br>The last 15 answers, with newer ones counting more.')}>Accuracy</span></th><th class="num"><span class="tipu"${tip('<b>Avg speed</b><br>Average seconds per question (last 15), compared with the exam-pace target.')}>Avg speed</span></th><th><span class="tipu"${tip('<b>Confidence</b><br>Combines accuracy at your year level, speed, answering without hints and how sure you felt.')}>Confidence</span></th><th></th></tr></thead><tbody>
      ${SYLLABUS[s].map(t => { if (t.writing) return `<tr><td>${tick((c.writing || []).length >= 3)}</td><td><a href="#/kid/writing" class="link">${t.title}</a><small class="muted d">${(c.writing || []).length} pieces written</small></td><td colspan="5" class="muted">Timed writing with a checklist${st.family().plan.addOns.includes('writing') ? ' + tutor marking' : ''}</td><td><a class="btn sm" href="#/kid/writing">Write</a></td></tr>`;
        const x = st.topicStats(c, t.id); return `<tr><td>${tick(x.complete)}</td><td><a href="#/kid/topic/${t.id}" class="link">${t.title}</a><small class="muted d">${t.strand}</small></td><td><span${tip(X.stage(c, t.id), `topic/${t.id}/stage`, c.id)}>${stageChip(x.stage)}</span></td><td class="num"${x.answered ? tip(X.mastery(c, t.id), `topic/${t.id}/mastery`, c.id) : ''}>${x.answered ? bar(x.mastery) + ' ' + x.mastery + '%' : '—'}</td><td class="num"${x.answered ? tip(X.accuracy(c, t.id), `topic/${t.id}/accuracy`, c.id) : ''}>${x.answered ? x.acc + '%' : '—'}</td><td class="num"${x.answered ? tip(X.speed(c, t.id), `topic/${t.id}/speed`, c.id) : ''}>${x.answered ? x.avgTime + 's ' + speedChip(x) : '—'}</td><td${x.answered ? tip(X.confidence(c, t.id), `topic/${t.id}/confidence`, c.id) : ''}>${x.answered ? x.confidence.label : '—'}</td><td><a class="btn sm" href="#/kid/topic/${t.id}">Open</a></td></tr>`; }).join('')}
      </tbody></table></div></section>`).join('')}`;
}

export function kidTopic(root, c, id) {
  const t = TOPICS[id]; const x = st.topicStats(c, id); const co = st.cohort(c, id); const sk = st.L.skills(c, id); const step = x.stage.step;
  const rec = st.L.recommend(c, 40).find(r => r.topic === id) || (x.stage.key === 'mastered' ? { kind: 'stretch', topic: id, verb: 'Stretch', mins: 10, reason: 'Mastered! Try the hardest 11+ questions.' } : { kind: x.answered ? 'practice' : 'learn', topic: id, verb: x.answered ? 'Practise' : 'Learn it', mins: 10, reason: '' });
  const mis = st.L.misconceptions(c).filter(m => m.topic === id && !m.fixed); const m = c.model?.topics?.[id];
  const ex = question(id, 1); const len = estSeconds(lessonVideo(t, ex));
  root.innerHTML = `${kidNav('subjects')}<p class="crumb"><a class="link" href="#/kid/subjects/${t.subject}">← ${SUBJECTS[t.subject].name}</a></p>
  <section class="topic-h s-${t.subject}"><div><p class="eyebrow">${t.strand}</p><h1>${tick(x.complete)} ${t.title}</h1><p><span${tip(X.stage(c, id), `topic/${id}/stage`, c.id)}>${stageChip(x.stage)}</span> ${L_LVL(c, id)} ${m?.review?.due && x.complete ? (m.review.due <= Date.now() ? '<span class="chip c-due">Review due</span>' : `<span class="chip c-new">Next review ${rel(m.review.due)}</span>`) : ''}</p></div><span${tip(X.mastery(c, id), `topic/${id}/mastery`, c.id)}>${ring(x.mastery, { size: 84, label: x.answered ? x.mastery + '%' : '—' })}</span></section>
  <section class="card s-${t.subject}"><h3>🗺️ My journey</h3><ol class="journey">${[`Learn with ${tutorName(t)}`, 'Guided practice', 'Practice', 'Mastery check', 'Mastered ✓'].map((l, i) => `<li class="${i < step || (i === 4 && step === 4) ? 'done' : i === step ? 'cur' : ''}">${l}</li>`).join('')}</ol>
    <div class="cta"><button class="btn primary" data-next>${rec.icon || '▶'} ${rec.verb} · ${rec.mins} min</button><span class="muted sm">${esc(rec.reason || '')}</span></div></section>
  <div class="topic-grid s-${t.subject}">
    <section class="card lessoncard"><div class="lesson-pip">${tutorSVG(tutorFor(t), 'mini')}</div><div><h3>🎬 Animated lesson with ${tutorName(t)}</h3><p class="muted">The key ideas and a worked example in about ${Math.ceil(len / 60)} minute${len > 60 ? 's' : ''}.</p><div class="cta"><button class="btn video" data-watch>▶ Watch lesson</button>${!t.writing && t.subject !== 'english' ? `<a class="btn" href="#/kid/challenge/${id}">✏️ Whiteboard challenge</a>` : ''}<button class="btn" data-p10>Practise 10</button>${x.checkReady ? '<button class="btn" data-check>🏅 Mastery check</button>' : ''}</div><p class="ask-link"><a class="link" href="#/kid/help/${id}">🙋 Finding this tricky? Ask ${tutorName(t)} for help</a></p></div></section>
    <section class="card"><h3>📊 How I'm doing</h3><div class="stats"><div${tip(X.mastery(c, id), `topic/${id}/mastery`, c.id)}><b>${x.answered ? x.mastery + '%' : '—'}</b><small>Mastery</small></div><div${tip(X.confidence(c, id), `topic/${id}/confidence`, c.id)}><b>${x.answered ? x.confidence.label : '—'}</b><small>Confidence</small></div><div${tip(X.accuracy(c, id), `topic/${id}/accuracy`, c.id)}><b>${x.answered ? x.acc + '%' : '—'}</b><small>Recent accuracy</small></div><div${tip(X.speed(c, id), `topic/${id}/speed`, c.id)}><b>${x.answered ? x.avgTime + 's' : '—'}</b><small>Avg speed (target ${x.target}s)</small></div></div>
      <p class="muted sm">${x.answered && co.pct != null ? `Compared with Year ${c.year} pupils on the same exam you are <b class="tipu"${tip(X.percentile(c, id), `topic/${id}/percentile`, c.id)}>${co.band} (${co.pct}th percentile)</b>.` : 'Answer a few questions to see how you compare.'}</p></section>
    ${sk.length ? `<section class="card"><h3>🧩 Skills in this topic</h3><div class="skillrows">${sk.map(s => `<div class="skillrow"><span class="tipu"${tip(X.skill(c, id, s), `topic/${id}/skills`, c.id)}>${esc(s.name)}</span>${s.p == null ? '<span class="muted sm">not tried yet</span>' : bar(s.p * 100)}<small>${s.p == null ? '' : Math.round(s.p * 100) + '%'}</small><button class="btn sm ${s.p != null && s.p < 0.5 ? 'primary' : ''}" data-sub="${s.sub}">Practise</button></div>`).join('')}</div></section>` : ''}
    <section class="card"><h3>🧠 Key ideas</h3><ul class="ticks">${t.lesson.ideas.map(i => `<li>${i}</li>`).join('')}</ul><div class="callout tip"><b>${tutorName(t)}'s top tip</b>${t.lesson.tip}</div>${mis.length ? `<p class="misbox">💡 <b>Watch out:</b> ${mis.map(m2 => esc(m2.label)).join('; ')}</p>` : ''}</section>
  </div>`;
  $('[data-watch]', root).onclick = () => watchLesson(id);
  $('[data-next]', root).onclick = () => startActivity(root, c, rec);
  $('[data-p10]', root).onclick = () => startActivity(root, c, { kind: 'practice', topic: id });
  const ck = $('[data-check]', root); if (ck) ck.onclick = () => startActivity(root, c, { kind: 'check', topic: id });
  $$('[data-sub]', root).forEach(b => b.onclick = () => startActivity(root, c, { kind: (st.L.skills(c, id).find(s => s.sub === b.dataset.sub)?.p ?? 0) < 0.4 ? 'learn' : 'practice', topic: id, sub: b.dataset.sub }));
}

/* ---------- reading + times tables shortcuts on the school day ---------- */
function quickCards(c) {
  const R = c.reading || { books: [], words: [] }; const now = R.books.find(b => b.status === 'reading'); const M = c.mtc || { attempts: [] };
  const tables = (c.year || 4) <= 5 ? `<a class="card quick s-maths" href="#/kid/tables"><span class="qi">✖️</span><span><b>Times tables check</b><small>${M.attempts.length ? `Last score ${M.attempts[0].score}/25 · try to beat it!` : (c.year || 4) === 4 ? 'Practise for June: 25 questions, 6 seconds each' : '25 questions, 6 seconds each'}</small></span></a>` : '';
  const reading = `<a class="card quick s-english" href="#/kid/reading/${now ? 'book/' + now.id : 'month'}"><span class="qi">📖</span><span><b>${now ? `Reading: ${esc(now.title)}` : 'Reading corner'}</b><small>${now ? 'Add new words and what you learned' : 'This month\'s books, my word bank and reading notes'}</small></span></a>`;
  return `<div class="quicks">${reading}${tables}</div>`;
}

/* ---------- 3-day trial ---------- */
function trialBanner(c) {
  const t = st.trialInfo(); if (!t.inTrial) return '';
  const done = !!c.trial?.report; const step = d => d < t.day || (d === 3 && done) ? 'done' : d === t.day ? 'cur' : '';
  return `<section class="card trialbar"><div class="row-between"><div><p class="eyebrow">🎁 Free trial · day ${t.day} of 3${t.preview ? ' (demo preview)' : ''}</p><h2>${done ? 'You finished your readiness test! 🎉' : esc(t.title)}</h2><p class="muted">${done ? 'Brilliant effort. Your grown-up has your readiness report.' : esc(t.kid)}</p></div>
    ${t.testDay && !done ? `<button class="btn primary" data-trialgo>${c.trial?.revDone ? '🎯 Start my readiness test' : '🔁 Start revision'}</button>` : ''}</div>
    <ol class="trialsteps">${[1, 2, 3].map(d => `<li class="${step(d)}"><b>Day ${d}</b><small>${d === 3 ? 'Revision + test' : d === 1 ? 'Check-up + lessons' : 'Lessons + practice'}</small></li>`).join('')}</ol></section>`;
}
function trialActivity(root, c, kind, after) {
  const t = st.trialInfo(); if (!t.inTrial || !t.testDay) return toast('The readiness test opens on day 3 of your trial.', 'bad');
  const back = () => go('#/kid');
  if (kind === 'trialrev') return runSession(root, { child: c, mode: 'review', title: 'Day 3 revision', items: T.revisionItems(c, t.start), shuffle: true, onExit: back, resume: { trial: kind },
    onFinish: res => { after && after(res); c.trial = { ...(c.trial || {}), revDone: true }; st.earn(c, 20, 'Trial revision finished'); c.today = null; st.persist();
      renderResults(root, res, { child: c, onBack: back, title: 'Revision done! +20 coins', extra: '<p>Now for your readiness test. It\'s 25 minutes, with no hints and no marks until the end. Tap how sure you are for each answer. Just do your best!</p>', next: { label: '🎯 Start my readiness test', go: () => trialActivity(root, c, 'trialtest', null) } }); } });
  return runSession(root, { child: c, mode: 'trialtest', title: 'Readiness test', items: T.testItems(c, t.start), shuffle: true, limitSec: T.TEST_MINUTES * 60, onExit: back, resume: { trial: 'trialtest' },
    onFinish: res => {
      after && after(res); const rep = T.buildTrialReport(c, res, t); st.saveTrialReport(c, rep); st.earn(c, 100, 'Readiness test finished', 10); c.today = null; st.persist();
      st.emailTrialReport(c).catch(() => {});
      const lv = rep.level; const stars = '⭐'.repeat(Math.max(1, lv.lvl));
      renderResults(root, res, { child: c, onBack: back, title: 'Readiness test done! +100 coins', extra: `<div class="card" style="text-align:left;width:100%"><h3>${stars} Your readiness level: ${esc(lv.name)}</h3>
        <p>${lv.lvl >= 4 ? `Amazing! You're on course for the ${st.L.scaleFor(c).exam}.` : lv.lvl === 3 ? 'You\'re on your way! Keep learning a little most days and you\'ll get there.' : 'Every great learner starts somewhere. With regular practice you\'ll grow fast, and Pip will help every step.'}</p>
        <p class="muted sm">Your best subject was <b>${esc(rep.learning.strongest || '—')}</b>. Your grown-up has your full report with your plan.</p></div>` });
    } });
}

/* ---------- diagnostic check-up ---------- */
export function kidDiagnostic(root, c, subject) {
  const pr = st.profile(c); let d = st.L.currentDiag(c);
  if (subject) {
    if (!d || (d.done && !st.L.canRetakeDiagnostic(c))) d = d && !d.done ? d : st.L.startDiagnostic(c); if (d.done) d = st.L.startDiagnostic(c);
    const items = st.L.diagnosticItems(c, subject);
    return runSession(root, { child: c, mode: 'diagnostic', title: `Check-up: ${SUBJECTS[subject].name}`, items, onExit: () => go('#/kid/diagnostic'), resume: { hash: '#/kid/diagnostic/' + subject },
      onFinish: res => { st.L.finishDiagnosticPart(c, subject, res); st.earn(c, 50, `Check-up: ${SUBJECTS[subject].name}`); c.today = null; st.refreshPlan(c, true); st.persist(); const sum = st.L.diagnosticSummary(c).subjects[subject];
        renderResults(root, res, { child: c, title: `${SUBJECTS[subject].name} check-up done! +50 coins`, backLabel: 'Back to my check-up', onBack: () => go('#/kid/diagnostic'),
          extra: `<div class="two" style="text-align:left;width:100%"><div class="card"><h3>⭐ My superpowers</h3>${sum.strengths.length ? `<ul class="ticks">${sum.strengths.map(r => `<li>${esc(r.title)}</li>`).join('')}</ul>` : '<p class="muted">We\'ll find them as you learn!</p>'}</div><div class="card"><h3>🚀 Next adventures</h3>${sum.gaps.concat(sum.partial).length ? `<ul class="ticks">${sum.gaps.concat(sum.partial).slice(0, 8).map(r => `<li>${esc(r.title)}</li>`).join('')}</ul>` : '<p class="muted">Wow, nothing to fix here!</p>'}</div></div><p class="muted">${sum.placement ? `At or above your Year ${c.year} level in <b>${sum.placement.at + sum.placement.above}</b> topic${sum.placement.at + sum.placement.above === 1 ? '' : 's'}${sum.placement.below ? `. <b>${sum.placement.below}</b> will start a level lower and work back up to Year ${c.year} level and beyond` : ''}. ` : ''}Your learning path has been updated.</p>` }); } });
  }
  const sum = d ? st.L.diagnosticSummary(c, d) : null; const retake = st.L.canRetakeDiagnostic(c);
  root.innerHTML = `${kidNav('path')}<div class="page-h"><p class="eyebrow">Check-up</p><h1>🧭 My KitePrep check-up</h1><p class="muted">Two questions on every topic, starting at <b>${st.L.levelName(st.L.expectedLevel(c))}</b> (your year group). Get one right and the next is harder; if it's tricky, the next is a bit easier. That's normal! You won't see marks during the check-up. Tap how sure you feel, then answer.</p></div>
  <div class="diagparts">${pr.subjects.map(s => { const part = sum?.subjects?.[s]; const done = part?.done && !(d.done && retake); return `<section class="card diagpart s-${s}"><h3>${SUBJECTS[s].icon} ${SUBJECTS[s].name}</h3><small class="muted">${st.L.diagnosticItems(c, s).length} questions · about ${Math.round(st.L.diagnosticItems(c, s).length * 0.6)} min</small>
    ${part?.done ? `<p><span class="chip c-good">Done ${date(d.parts[s].at)}</span> ${part.score}%</p>` : ''}${done ? '' : `<a class="btn primary" href="#/kid/diagnostic/${s}">${part?.done ? 'Retake' : 'Start'}</a>`}</section>`; }).join('')}</div>
  ${d && d.done ? `<section class="card"><h3>All done! 🎉</h3><p class="muted">Your learning path uses your check-up results and keeps adapting as you practise.${retake ? ' It\'s been a while: you can retake the check-up to see how much you\'ve improved!' : ' You can retake it 4 weeks after finishing to see how much you\'ve improved.'}</p><a class="btn primary" href="#/kid/path">See my learning path</a></section>` : ''}`;
}

const HW_FILTERS = [['all', 'All'], ['todo', 'To do'], ['overdue', 'Overdue'], ['ontime', 'Done on time'], ['late', 'Done late']];
const hwKey = h => ({ Due: 'todo', Overdue: 'overdue', 'On time': 'ontime', Late: 'late' })[st.hwStatus(h)];
const hwChip = h => { const s = st.hwStatus(h); return `<span class="chip ${s === 'Overdue' || s === 'Late' ? 'c-bad' : s === 'On time' ? 'c-good' : 'c-due'}">${s === 'Due' ? 'Due ' + rel(h.due) : s === 'Overdue' ? 'Overdue by ' + rel(h.due).replace(' ago', '') : s}</span>`; };
/** One homework, past or present: what was set, when it's due, and (once handed in) how it went, question by question. */
export function homeworkDetailHTML(c, h, { parent = false } = {}) {
  const s = st.hwStatus(h); const done = h.status === 'done'; const pctv = done && h.total ? Math.round(h.score / h.total * 100) : null; const rv = h.review || [];
  return `<div class="kpis"><div><b>${s === 'Due' ? 'To do' : s}</b><small>Status</small></div><div><b>${date(h.due, { weekday: 'short', day: 'numeric', month: 'short' })}</b><small>Due at 7pm</small></div><div><b>${h.mins} min</b><small>Time limit</small></div><div><b>${done ? `${h.score}/${h.total}` : h.n}</b><small>${done ? 'Score' : 'Questions'}</small></div></div>
    <section class="card"><h3>Details</h3><ul class="ticks"><li>Set ${date(h.setAt, { weekday: 'short', day: 'numeric', month: 'short' })} by ${h.setBy === 'parent' ? (parent ? 'you' : 'your parent') : 'KitePrep (from the weakest topics)'}.</li>
      <li>Topics: ${h.topics.map(tp => `<a class="link" href="${parent ? `#/parent/child/${c.id}/explain/topic/${tp}` : `#/kid/topic/${tp}`}">${TOPICS[tp].title}</a>`).join(', ')}.</li>
      ${h.note ? `<li>Note: “${esc(h.note)}”</li>` : ''}
      ${done ? `<li>Handed in ${dateTimeS(h.completedAt)}: <b>${h.completedAt <= h.due ? 'on time' : `${rel(h.due).replace(' ago', '')} late`}</b>${h.completedAt <= h.due ? ' (+30 coins, +5 house points)' : ''}.</li><li>Time taken: <b>${Math.max(1, Math.round(h.seconds / 60))} min</b> of ${h.mins} allowed: ${h.withinTime ? 'within the time limit ✓' : 'over the time limit'}.</li><li>Accuracy: <b>${pctv}%</b>.</li>` : `<li>${s === 'Overdue' ? '<b>This is overdue.</b> It can still be handed in, and it will be marked late.' : `Due ${rel(h.due)}.`} The timer starts when you press Start.</li>`}</ul>
      ${!done && !parent ? `<div class="cta"><button class="btn primary" data-hwstart="${h.id}">Start homework · ${h.mins} min</button></div>` : ''}
      ${done && !parent ? `<div class="cta"><button class="btn" data-hwagain="${h.id}">Practise these topics again</button></div>` : ''}</section>
    ${done ? `<section class="card"><h3>Question by question</h3>${rv.length ? `<div class="scrollx"><table class="ptable"><thead><tr><th>#</th><th>Question</th><th>Answer given</th><th>Correct answer</th><th class="num">Time</th><th class="num">Hints</th></tr></thead><tbody>${rv.map((r, i) => `<tr><td>${i + 1} ${r.c ? '<span class="good">✓</span>' : '<span class="bad">✗</span>'}</td><td><small class="muted d">${TOPICS[r.t]?.title || ''}</small>${esc(r.q)}</td><td>${esc(r.g || '—')}</td><td>${esc(r.a)}</td><td class="num">${r.s}s</td><td class="num">${r.h || ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Question details are kept for homework handed in from now on.</p>'}</section>` : ''}`;
}
const dateTimeS = d => new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function kidHomework(root, c, hwId, extra, params) {
  if (hwId === 'view') {
    const h = c.homework.find(x => x.id === extra); if (!h) return go('#/kid/homework');
    root.innerHTML = `${kidNav('homework')}<p class="crumb"><a class="link" href="#/kid/homework">← All homework</a></p><div class="page-h"><p class="eyebrow">Homework</p><h1>${esc(h.title)} ${hwChip(h)}</h1></div>${homeworkDetailHTML(c, h)}`;
    const sb = $('[data-hwstart]', root); if (sb) sb.onclick = () => startHomework(c, h);
    const ag = $('[data-hwagain]', root); if (ag) ag.onclick = () => startActivity(root, c, { kind: 'practice', topic: h.topics[0] });
    return;
  }
  if (hwId) {
    const h = c.homework.find(x => x.id === hwId); if (!h) return go('#/kid/homework');
    const per = Math.ceil(h.n / h.topics.length);
    return runSession(root, { child: c, mode: 'homework', title: `Homework: ${h.title}`, items: h.topics.map(tp => ({ topic: tp, n: per })), limitSec: h.mins * 60, shuffle: true,
      onExit: () => go('#/kid/homework'), resume: { hash: '#/kid/homework/' + h.id },
      onFinish: res => { const r = st.completeHomework(c, h.id, res); renderResults(root, res, { child: c, onBack: () => go('#/kid/homework/view/' + h.id), backLabel: 'See this homework', extra: `<p class="${r.onTime ? 'good' : 'bad'}">${r.onTime ? '✅ Handed in on time! +30 coins, +5 house points' : '⚠️ Handed in after the deadline.'} ${res.seconds <= h.mins * 60 ? 'Finished within the time limit.' : ''}</p>` }); r.ev.forEach(e => e.cert && setTimeout(() => showCert(e.cert), 600)); } });
  }
  const filter = params?.get('f') || 'all'; const all = c.homework.slice().sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.status === 'done' ? b.completedAt - a.completedAt : a.due - b.due));
  const count = k => k === 'all' ? all.length : all.filter(h => hwKey(h) === k).length; const list = filter === 'all' ? all : all.filter(h => hwKey(h) === filter);
  root.innerHTML = `${kidNav('homework')}<div class="page-h"><p class="eyebrow">Homework diary</p><h1>My homework</h1><p class="muted">Hand each homework in before 7pm on its due day and finish within its time limit. On-time homework earns 30 coins and 5 house points.</p></div>
  <div class="kpis">${HW_FILTERS.slice(1).map(([k, l]) => `<a class="kpi-link ${filter === k ? 'on' : ''}" href="#/kid/homework?f=${k}"><b class="${k === 'overdue' || k === 'late' ? (count(k) ? 'bad' : '') : ''}">${count(k)}</b><small>${l}</small></a>`).join('')}</div>
  <div class="tabs small" role="tablist">${HW_FILTERS.map(([k, l]) => `<a role="tab" aria-selected="${filter === k}" class="${filter === k ? 'on' : ''}" href="#/kid/homework?f=${k}">${l} (${count(k)})</a>`).join('')}</div>
  <section class="card">${list.length ? `<ul class="hwlist big">${list.map(h => { const done = h.status === 'done'; return `<li class="hw clickrow ${hwKey(h)}" data-rowhw="${h.id}" tabindex="0" role="link"><div><b>${esc(h.title)}</b><small>${h.topics.map(tp => TOPICS[tp].title).join(', ')} · ${h.n} questions · ⏳ ${h.mins} min · ${h.setBy === 'parent' ? 'set by your parent' : 'set by KitePrep'}</small>${h.note ? `<small class="note">📝 ${esc(h.note)}</small>` : ''}<small>${done ? `Handed in ${date(h.completedAt, { weekday: 'short', day: 'numeric', month: 'short' })} · <b>${h.score}/${h.total}</b> · ${Math.max(1, Math.round(h.seconds / 60))} min` : `Due ${date(h.due, { weekday: 'long', day: 'numeric', month: 'short' })} at 7pm`}</small></div><div class="hw-r">${hwChip(h)}${done ? '<span class="link">View →</span>' : `<button class="btn primary sm" data-hw="${h.id}">Start</button>`}</div></li>`; }).join('')}</ul>` : `<p class="muted">${filter === 'overdue' ? 'Nothing overdue. Brilliant! 🎉' : filter === 'todo' ? 'Nothing to do right now. 🎉' : 'Nothing here yet.'}</p>`}</section>`;
  $$('[data-hw]', root).forEach(b => b.onclick = e => { e.stopPropagation(); startHomework(c, c.homework.find(x => x.id === b.dataset.hw)); });
  bindRows(root, c);
}
function startHomework(c, h) { ask(`You'll have ${h.mins} minutes for ${h.n} questions. The timer starts as soon as you begin.`, { title: 'Ready?', ok: 'Start homework', cancel: 'Not yet' }).then(y => y && go('#/kid/homework/' + h.id)); }

/** Make whole rows clickable (learning path, timetable, homework) while buttons and explained figures keep their own action. */
function bindRows(root, c, ctx = {}) {
  root.__rows = { c, ctx }; if (root.__rowsBound) return; root.__rowsBound = true;
  const act = row => { const { c, ctx } = root.__rows;
    if (row.dataset.rowhw) return go('#/kid/homework/view/' + row.dataset.rowhw);
    if (row.dataset.rowrec != null && ctx.recs) return startActivity(root, c, ctx.recs[+row.dataset.rowrec]);
    if (row.dataset.rowtt && ctx.tt) { const id = row.dataset.rowtt; if (id === 'reg') return go('#/kid/explain/streak'); if (id === 'hw') return go('#/kid/homework'); if (id === 'break') { markPeriod(c, 'break'); return kidHome(root, c); } if (id === 'rev') return startActivity(root, c, { kind: 'revision', period: 'rev' }, () => markPeriod(c, 'rev')); const p = ctx.tt.periods.find(x => x.id === id); if (p) startActivity(root, c, { ...p, period: p.id }, () => markPeriod(c, p.id)); }
  };
  root.addEventListener('click', e => { if (e.target.closest('button,a,input,[data-tip]')) return; const row = e.target.closest('[data-rowhw],[data-rowrec],[data-rowtt]'); if (row && root.contains(row)) act(row); });
  root.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.closest('button,a')) return; const row = e.target.closest('[data-rowhw],[data-rowrec],[data-rowtt]'); if (row) { e.preventDefault(); act(row); } });
}

/** This week's progress test: 20 questions, 20 minutes, no hints. Results go to the parent and shape next week's plan. */
function weeklyTest(root, c, after) {
  const known = Object.keys(c.model?.topics || {}).filter(id => TOPICS[id] && c.model.topics[id].n); const p = id => c.model.topics[id].p;
  const gaps = [...PT.lastWeak(c), ...known.filter(id => st.L.stage(c, id).key === 'gap').sort((a, b) => p(a) - p(b))];
  const strong = known.filter(id => st.L.stage(c, id).key === 'mastered').sort((a, b) => p(b) - p(a));
  const plan = PT.weeklyTopics(c, { gaps, strong });
  if (!plan.length) return toast('Do a few lessons first: the weekly test checks what you\'ve been learning.', 'bad');
  const back = () => go('#/kid');
  return runSession(root, { child: c, mode: 'weeklytest', title: 'Weekly test', items: plan.map(({ topic, n }) => ({ topic, n })), shuffle: true, limitSec: PT.WEEKLY.minutes * 60, onExit: back, resume: { act: { kind: 'weekly' } },
    onFinish: res => {
      const rec = PT.recordTest(c, res, 'weekly'); const sum = PT.testSummary(rec); const prev = (c.tests || []).filter(x => x.kind === 'weekly').at(-2);
      after && after(res); st.earn(c, 30, 'Weekly test finished'); st.refreshPlan(c, true); st.persist();
      const name = id => esc(TOPICS[id]?.title || id);
      renderResults(root, res, { child: c, onBack: back, title: `Weekly test done: ${rec.pct}%! +30 coins`, extra: `
        ${prev ? `<p>${rec.pct > prev.pct ? `📈 Up from <b>${prev.pct}%</b> last time. Brilliant!` : rec.pct === prev.pct ? `The same as last time (${prev.pct}%).` : `Last time: ${prev.pct}%. Every test shows us what to practise next.`}</p>` : ''}
        ${sum.weak.length ? `<p><b>🔧 Next week, extra practice on:</b> ${sum.weak.map(x => `${name(x.id)} (${x.k}/${x.n})`).join(', ')}</p>` : '<p>✅ No weak spots in this test.</p>'}
        ${sum.strong.length ? `<p><b>💪 Strong:</b> ${sum.strong.map(x => name(x.id)).join(', ')}. We\'ll keep them sharp with short reviews.</p>` : ''}
        <p class="muted sm">Your plan for next week has been updated using these results. Your grown-up can see them too.</p>` });
    } });
}

export function kidMocks(root, c, examId) {
  const ids = c.exams.length ? c.exams : ['universal'];
  if (examId) {
    const ex = EXAMS[examId];
    // Each section is one page of questions with its own clock, as in the exam's format (paper.js).
    const sections = ex.mock.map(sec => { const tps = SYLLABUS[sec.subject].filter(t => !t.writing && (!sec.topics || sec.topics.includes(t.id))); return { title: sec.title || SUBJECTS[sec.subject].name, seconds: sec.mins * 60, items: Array.from({ length: sec.n }, () => ({ topic: tps[R(0, tps.length - 1)].id, n: 1 })) }; });
    return runPaper(root, { child: c, title: `${ex.name} mock`, sections, onExit: () => go('#/kid/mocks'), resume: { hash: '#/kid/mocks/' + examId },
      onFinish: res => { const { rec, cert } = st.saveMock(c, { exam: examId, examName: ex.name, correct: res.correct, total: res.total, seconds: res.seconds });
        PT.recordTest(c, res, 'mock'); const mp = c.today?.periods?.find(p => p.kind === 'mock'); if (mp) markPeriod(c, mp.id); st.refreshPlan(c, true); st.persist();
        renderResults(root, res, { child: c, onBack: () => go('#/kid/mocks'), extra: `<div class="mockscore"><div><b>${rec.std}</b><small>${rec.scale === 'sats' ? `Estimated scaled score${rec.std >= 100 ? ' · expected standard ✓' : ''}` : 'Estimated standardised score'}</small></div>${rec.liveCohort ? `<div><b>${rec.cohortPct}<sup>th</sup></b><small>Percentile vs Year ${c.year} ${esc(ex.name)} pupils</small></div>` : `<div><b>${rec.pct}%</b><small>Questions correct</small></div>`}</div><p class="muted sm">${rec.liveCohort ? 'Standardised scores are estimates based on KitePrep pupils\' results on this mock.' : 'Not enough KitePrep pupils have sat this mock yet to compare fairly, so there is no percentile. Until there are, the estimated score assumes a typical average: treat it as a rough guide.'} Each exam sets its own pass mark.</p>` });
        if (cert) setTimeout(() => showCert(cert), 700); else toast('Keep practising — score 50% or more on a mock to earn a certificate.'); } });
  }
  root.innerHTML = `${kidNav('mocks')}<div class="page-h"><p class="eyebrow">Exam practice</p><h1>Mock exams</h1><p class="muted">Real exam conditions: timed sections, no feedback until the end, then a full review with Pip's explanations.</p></div>
  <div class="mockgrid">${[...new Set([...ids, 'universal'])].map(id => { const ex = EXAMS[id]; const q = ex.mock.reduce((t, s) => t + s.n, 0), m = ex.mock.reduce((t, s) => t + s.mins, 0); return `<section class="card mockcard"><p class="eyebrow">${esc(ex.board)}</p><h3>${esc(ex.name)}</h3><p class="muted sm">${esc(ex.answerFormat)}</p><ul class="secs">${ex.mock.map(s => `<li>${subjTag(s.subject)}${s.title ? ` <b>${esc(s.title)}</b>` : ''} ${s.n} questions · ${s.mins} min</li>`).join('')}</ul><p><b>${q} questions · ${m} minutes</b></p><a class="btn primary" href="#/kid/mocks/${id}" data-start>Start mock</a></section>`; }).join('')}</div>
  ${ks2Card(c, { kid: true })}
  <section class="card"><h3>My mock results</h3>${c.mocks.length ? `<div class="scrollx"><table class="ptable"><thead><tr><th>Date</th><th>Exam</th><th class="num">Score</th><th class="num">%</th><th class="num">Std score</th><th class="num">Percentile</th></tr></thead><tbody>${c.mocks.map(m => `<tr><td>${date(m.date)}</td><td>${esc(m.examName)}</td><td class="num">${m.correct}/${m.total}</td><td class="num">${m.pct}%</td><td class="num"><b>${m.std}</b></td><td class="num">${m.liveCohort ? m.cohortPct : '<span class="muted" title="Shown once enough pupils have sat this mock">–</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No mocks yet. Try one when you feel ready!</p>'}</section>`;
  if (ks2Year(c)) { $('.ks2card', root).insertAdjacentHTML('beforeend', '<h4>My KS2 checks</h4><div data-ks2list></div>'); mountKs2Reports($('[data-ks2list]', root), c, { kid: true }); }
  $$('[data-start]', root).forEach(a => a.onclick = e => { e.preventDefault(); ask('This is a timed mock exam, just like the real thing. Find a quiet place and have some paper ready for working out.', { title: 'Ready to start?', ok: 'Start the clock', cancel: 'Not yet' }).then(y => y && go(a.getAttribute('href'))); });
}

export function kidRewards(root, c) {
  const f = st.family(); const goals = (f.rewardGoals || []).filter(g => g.childId === c.id);
  const hs = H.standings(c); const hh = H.houseOf(c);
  root.innerHTML = `${kidNav('rewards')}<div class="page-h"><p class="eyebrow">Rewards</p><h1>🪙 ${c.coins} coins</h1><p class="muted">Earn coins for correct answers (+10), speedy answers (+5), finishing topics (+100), on-time homework (+30) and mock exams (+150).</p></div>
  ${goals.length ? `<section class="card"><h3>🎁 Rewards from home</h3>${goals.map(g => `<div class="goal-row"><b>${esc(g.title)}</b>${bar(c.coins / g.coins * 100)}<small>${Math.min(c.coins, g.coins)} / ${g.coins} coins ${c.coins >= g.coins ? '— <b>Unlocked! Show your grown-up 🎉</b>' : ''}</small></div>`).join('')}</section>` : ''}
  <section class="card" style="--hc:${hh.color}"><div class="row-between"><h3>${hh.emoji} ${hh.name} House</h3><a class="link" href="#/kid/house">My house page →</a></div><p class="muted sm">You've earned <b>${hs.me.pts}</b> points for ${hh.name} this week (${c.housePoints} all-time).</p>
    ${H.showRace(c) ? `<ol class="race compact">${hs.rows.map(x => `<li style="--hc:${x.color}" class="${x.id === c.house ? 'mine' : ''}"><span class="rp">${H.placeLabel(x.rank)}</span><span class="rn">${x.emoji} ${x.name}</span><span class="rbar"><i style="width:${x.pct}%"></i></span></li>`).join('')}</ol><p class="encourage sm">${H.encouragement(hs)}</p><p class="sm">💪 Best way to help right now: <a class="link" href="${H.waysToHelp(c, st.L, st.hwStatus)[0].href}">${esc(H.waysToHelp(c, st.L, st.hwStatus)[0].text)}</a></p>` : '<p class="muted sm">House race hidden: focusing on your own progress.</p>'}</section>
  <section class="card"><h3>🏅 Badges</h3><div class="badges">${st.BADGES.map(b => `<div class="badge ${c.badges.includes(b.id) ? 'got' : ''}"><span>${b.icon}</span><b>${b.name}</b><small>${b.text}</small></div>`).join('')}</div></section>
  <section class="card"><h3>🛍️ Avatar shop</h3><p class="muted">${avatar(c)} Spend your coins on backgrounds and hats.</p><div class="shop">${st.SHOP.map(it => { const own = c.owned.includes(it.id), on = c.equipped[it.kind] === it.id; return `<button class="shopitem ${on ? 'on' : ''}" data-buy="${it.id}"><span class="sw" style="${it.css ? 'background:' + it.css : ''}">${it.emoji || ''}</span><b>${it.name}</b><small>${on ? 'Wearing' : own ? 'Owned — tap to use' : '🪙 ' + it.cost}</small></button>`; }).join('')}</div></section>`;
  $$('[data-buy]', root).forEach(b => b.onclick = () => { try { st.buy(c, b.dataset.buy); toast('✨ Looking good!'); kidRewards(root, c); } catch (e) { toast(e.message, 'bad'); } });
}

export function kidCerts(root, c) {
  root.innerHTML = `${kidNav('certificates')}<div class="page-h"><p class="eyebrow">Achievements</p><h1>📜 My certificates</h1><p class="muted">Awarded for completing topics, subjects, mock exams and great homework. Tap one to view or print it.</p></div>
  ${c.certificates.length ? `<div class="certgrid">${c.certificates.map(x => `<button class="certcard m-${(x.medal || '').toLowerCase()}" data-cert="${x.id}"><span class="cm">${{ Gold: '🥇', Silver: '🥈', Bronze: '🥉' }[x.medal] || '🏅'}</span><b>${esc(x.title)}</b><small>${date(x.date)} · ${x.type}</small></button>`).join('')}</div>` : '<div class="card"><p>No certificates yet. Complete your first topic to earn one!</p></div>'}`;
  $$('[data-cert]', root).forEach(b => b.onclick = () => showCert(c.certificates.find(x => x.id === b.dataset.cert)));
}

export function kidWriting(root, c) {
  const p = WRITING_PROMPTS[Math.floor(Math.random() * WRITING_PROMPTS.length)]; const marking = st.family().plan.addOns.includes('writing');
  root.innerHTML = `${kidNav('subjects')}<div class="page-h s-english"><p class="eyebrow">English · Writing</p><h1>✍️ ${esc(p.title)}</h1><p class="muted"><span class="chip c-prog">${p.kind}</span> ${esc(p.prompt)}</p></div>
  <div class="writegrid"><section class="card"><div class="wtop"><span class="tbox" data-wt>⏳ 30:00</span><span class="muted" data-wc>0 words</span><button class="btn sm ghost" data-plan>💡 Planning tips</button></div><label class="sr" for="wbox">Your writing</label><textarea id="wbox" rows="16" placeholder="Plan for 5 minutes, then start writing here…"></textarea>
    <div class="cta"><button class="btn primary" data-save>Hand in</button>${marking ? '<span class="chip c-good">Tutor marking included in your plan</span>' : ''}</div></section>
    <section class="card s-english"><h3>✅ Self-check</h3><p class="muted sm">Tick each one before you hand in.</p>${WRITING_CHECKLIST.map((x, i) => `<label class="chk"><input type="checkbox" data-ck="${i}"> ${x}</label>`).join('')}</section></div>
  ${(c.writing || []).length ? `<section class="card"><h3>My writing</h3><ul class="hwlist">${c.writing.map(w => `<li class="hw"><div><b>${esc(w.title)}</b><small>${w.words} words · ${w.checks}/${WRITING_CHECKLIST.length} checklist · ${date(w.date)}</small></div><span class="chip ${w.status === 'Marked' ? 'c-good' : 'c-prog'}">${w.status}</span></li>`).join('')}</ul></section>` : ''}`;
  const ta = $('#wbox', root); const start = Date.now(); const iv = setInterval(() => { const el = $('[data-wt]', root); if (!el) return clearInterval(iv); const left = 1800 - (Date.now() - start) / 1000; el.textContent = '⏳ ' + Math.floor(Math.max(0, left) / 60) + ':' + String(Math.floor(Math.max(0, left) % 60)).padStart(2, '0'); el.classList.toggle('hot', left < 300); }, 1000);
  ta.oninput = () => { $('[data-wc]', root).textContent = (ta.value.trim().match(/\S+/g) || []).length + ' words'; };
  $('[data-plan]', root).onclick = () => playVideo(lessonVideo(TOPICS['e-writing'], null), { title: 'Writing — animated lesson' });
  $('[data-save]', root).onclick = () => { const words = (ta.value.trim().match(/\S+/g) || []).length; if (words < 30) return toast('Write at least 30 words before handing in.', 'bad');
    c.writing = c.writing || []; c.writing.unshift({ title: p.title, text: ta.value, words, checks: $$('[data-ck]:checked', root).length, date: Date.now(), status: marking ? 'With tutor for marking' : 'Self-assessed' }); st.earn(c, 40, 'Writing handed in'); st.persist(); clearInterval(iv); toast('✍️ Handed in! +40 coins'); kidWriting(root, c); };
}

/* ---------- house page: a friendly, fair weekly race + pupil voice ---------- */
export async function kidHouse(root, c) {
  await H.loadHouses(); const s = H.standings(c); const h = H.houseOf(c); const race = H.showRace(c); const voice = c.houseVoice || [];
  const share = s.mine.total ? Math.min(100, Math.round(s.me.pts / Math.max(1, s.mine.total) * 100)) : 0;
  root.innerHTML = `${kidNav('rewards')}
  <section class="card housebanner" style="--hc:${h.color}"><div class="hb-emoji" aria-hidden="true">${h.emoji}</div><div><p class="eyebrow">My house</p><h1>${h.name} House</h1><p class="muted">“${esc(h.motto)}” · Every correct answer earns a point for ${h.name}. Homework on time, mastering topics and mocks earn even more.</p></div></section>
  <div class="kpis"><div${tip(`<b>Your points this week: ${s.me.pts}</b><br>+1 per correct answer, +5 on-time homework, +10 for mastering a topic, +15 for a mock.`)}><b>${s.me.pts}</b><small>Your points this week</small></div><div${tip(`<b>${s.me.days} day${s.me.days === 1 ? '' : 's'}</b> this week on which you earned points for ${h.name}.`)}><b>${s.me.days}</b><small>Days you helped</small></div><div${tip('<b>All-time house points</b><br>Everything you have earned for your house since you joined.')}><b>${c.housePoints}</b><small>All-time points</small></div><div${tip(`<b>Your share</b><br>${s.me.pts} of about ${s.mine.total.toLocaleString()} ${h.name} points this week. Every pupil's effort counts!`)}><b>${share}%</b><small>Of ${h.name}'s week</small></div></div>
  ${race ? `<section class="card"><div class="row-between"><h3>🏁 This week's House Race</h3><span class="muted sm">Fresh start every Monday · ${Math.max(0, 7 - (((new Date().getDay() + 6) % 7)))} day${7 - ((new Date().getDay() + 6) % 7) === 1 ? '' : 's'} left</span></div>
    <ol class="race">${s.rows.map(x => `<li style="--hc:${x.color}" class="${x.id === c.house ? 'mine' : ''}"${tip(`<b>${x.emoji} ${x.name} House</b><br>${x.avgR} points per pupil this week (${x.members} pupils taking part).${x.id === c.house ? '<br>That includes your ' + s.me.pts + '!' : ''}`)}><span class="rp">${H.placeLabel(x.rank)}</span><span class="rn">${x.emoji} ${x.name}${x.id === c.house ? ' <small>(you)</small>' : ''}</span><span class="rbar"><i style="width:${x.pct}%"></i></span></li>`).join('')}</ol>
    <p class="encourage">${H.encouragement(s)}</p>
    <details class="fair"><summary>How is this fair?</summary><ul class="ticks sm"><li>Houses are compared by <b>average points per pupil</b>, not totals, so a small house has the same chance as a big one.</li><li>The race <b>starts fresh every Monday</b>, so every house gets a new chance each week.</li><li>Points come from <b>effort</b>: practice, homework and revision. Everyone can earn them, whatever their level.</li><li>There are <b>awards for improving and taking part</b>, not just for coming first.</li><li>Everyone stays in their house all year, so you can build your house up together.</li></ul></details></section>` : `<section class="card"><h3>🏁 House Race</h3><p class="muted">You've chosen to focus on your own progress, so the race is hidden. Your points still help ${h.name}! <button class="btn sm" data-race="on">Show the race again</button></p></section>`}
  <section class="card helpcard" style="--hc:${h.color}"><h3>💪 Ways to help ${h.name} this week</h3><p class="muted sm">Every point comes from learning, so helping your house helps you too.</p>
    <ul class="helplist">${H.waysToHelp(c, st.L, st.hwStatus).map(w => `<li><span class="hi" aria-hidden="true">${w.icon}</span><div><b>${esc(w.text)}</b><small>${esc(w.why)}</small></div>${w.pts ? `<span class="hpts">up to +${w.pts}</span>` : '<span></span>'}<a class="btn sm primary" href="${w.href}">Go</a></li>`).join('')}</ul></section>
  <section class="card"><h3>🤝 Together goal</h3><p class="muted sm">All four houses working together this week. If the whole school reaches the goal, everyone gets a celebration on Monday!</p><div class="togetherbar"><i style="width:${Math.min(100, Math.round(s.together / s.togetherGoal * 100))}%"></i></div><p><b>${s.together.toLocaleString()}</b> of ${s.togetherGoal.toLocaleString()} points${s.together >= s.togetherGoal ? ' 🎉 <b>Goal reached!</b>' : ''}</p></section>
  <section class="card"><h3>🏅 This week's awards</h3><p class="muted sm">Different ways to shine, so every house has a chance.</p><div class="awards">${s.awards.map(a => { const x = H.houseOf({ house: a.house }); return `<div class="award" style="--hc:${x.color}"><span>${a.icon}</span><b>${a.name}</b><small>${x.emoji} ${x.name}</small></div>`; }).join('')}</div>
    <p class="muted sm">Recent weekly winners: ${s.past.map(p => { const x = H.houseOf({ house: p.winner }); return `${x.emoji} ${x.name}`; }).join(' · ')}</p></section>
  <section class="card voice"><h3>💬 Your say</h3><p class="muted">How do you feel about ${h.name} House this week? Your answers go to your grown-up and the KitePrep team, not to other pupils.</p>
    <form data-voice><div class="moods" role="radiogroup" aria-label="How do you feel?">${H.FEELINGS.map(([k, e, l]) => `<label class="mood"><input type="radio" name="mood" value="${k}" required><span>${e}<small>${l}</small></span></label>`).join('')}</div>
    <p class="eyebrow">Tick any that are true for you</p><div class="vtags">${H.STATEMENTS.map(t => `<label class="chk"><input type="checkbox" name="tag" value="${esc(t)}"> ${esc(t)}</label>`).join('')}</div>
    <label class="sr" for="vnote">Anything else?</label><textarea id="vnote" name="note" rows="2" maxlength="200" placeholder="Anything else you'd like to say? (optional)"></textarea>
    <div class="cta"><button class="btn primary">Send my answer</button><label class="chk"><input type="checkbox" data-hide ${race ? '' : 'checked'}> Hide the house race and just show my own progress</label></div></form>
    ${voice.length ? `<p class="muted sm">Last answer: ${(H.FEELINGS.find(f => f[0] === voice[0].mood) || [])[1] || ''} on ${date(voice[0].d)}. Thank you!</p>` : ''}</section>`;
  const f = $('[data-voice]', root);
  f.onsubmit = e => { e.preventDefault(); const d = new FormData(f); H.saveFeeling(c, { mood: d.get('mood'), tags: d.getAll('tag'), note: d.get('note') || '' }); toast('💬 Thanks for telling us! +5 coins'); st.earn(c, 5, 'Shared how you feel about your house'); kidHouse(root, c); };
  $('[data-hide]', root).onchange = e => { H.setShowRace(c, !e.target.checked); toast(e.target.checked ? 'House race hidden. Your points still count!' : 'House race is back.'); kidHouse(root, c); };
  const rb = $('[data-race]', root); if (rb) rb.onclick = () => { H.setShowRace(c, true); kidHouse(root, c); };
}
