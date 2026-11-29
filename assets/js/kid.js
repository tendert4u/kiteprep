// Child dashboard: "My School Day" — timetable, subjects/syllabus, homework diary, mocks, rewards, certificates.
import { esc, R, seeded } from './util.js';
import { SYLLABUS, TOPICS, question } from './data/syllabus.js';
import { SUBJECTS, EXAMS } from './data/exams.js';
import { WRITING_PROMPTS, WRITING_CHECKLIST } from './gen/english.js';
import * as st from './store.js';
import { ring, bar, tick, statusChip, speedChip, subjTag, date, rel, toast, showCert, go, ask, $, $$ } from './ui.js';
import { runSession, renderResults } from './session.js';
import { lessonVideo, playVideo, estSeconds, PIP_SVG } from './tutor.js';

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const avatar = c => { const bg = st.SHOP.find(s => s.id === c.equipped.bg); const hat = st.SHOP.find(s => s.id === c.equipped.hat); return `<span class="kav" style="background:${bg ? bg.css : ''}">${c.avatar}${hat ? `<span class="khat">${hat.emoji}</span>` : ''}</span>`; };
const house = c => st.HOUSES.find(h => h.id === c.house);
const mins = s => Math.max(1, Math.round(s / 60));

export function kidNav(active) {
  const items = [['home', '🏫', 'School day'], ['subjects', '📚', 'Subjects'], ['homework', '📒', 'Homework'], ['mocks', '📝', 'Mock exams'], ['rewards', '🏆', 'Rewards'], ['certificates', '📜', 'Certificates']];
  return `<nav class="kidnav" aria-label="Pupil menu">${items.map(([id, ic, l]) => `<a href="#/kid/${id}" class="${active === id ? 'on' : ''}"><span aria-hidden="true">${ic}</span>${l}</a>`).join('')}</nav>`;
}

/* Daily timetable: built from the exam profile + weakest topics, stable for the day. */
export function timetable(c) {
  const pr = st.profile(c); const today = new Date().toDateString();
  if (!c.today || c.today.date !== today) {
    const rnd = seeded(c.id + today); const weak = st.weakest(c, 8);
    const subs = pr.subjects.slice().sort(() => rnd() - .5); const periods = [];
    subs.slice(0, 3).forEach((s, i) => { const pickT = weak.find(w => w.t.subject === s && !periods.some(p => p.topic === w.t.id)) || { t: SYLLABUS[s].filter(t => !t.writing)[Math.floor(rnd() * SYLLABUS[s].filter(t => !t.writing).length)] }; periods.push({ id: 'p' + (i + 1), kind: 'lesson', topic: pickT.t.id, n: 8 }); });
    c.today = { date: today, periods, done: ['reg'] }; st.persist();
  }
  return c.today;
}
function markPeriod(c, id) { if (!c.today.done.includes(id)) { c.today.done.push(id); c.coins += 15; st.persist(); } }

export function kidHome(root, c) {
  const pr = st.profile(c); const tt = timetable(c); const ready = st.readiness(c); const h = house(c);
  const hw = c.homework.filter(x => x.status !== 'done').sort((a, b) => a.due - b.due);
  const times = ['8:45', '9:00', '9:30', '10:00', '10:20', '10:50', '11:20'];
  const rows = [{ id: 'reg', t: times[0], label: 'Registration', sub: `Streak: ${c.streak} day${c.streak === 1 ? '' : 's'} 🔥`, icon: '✅' }];
  tt.periods.forEach((p, i) => { const t = TOPICS[p.topic]; rows.push({ id: p.id, t: times[i === 2 ? 3 : i + 1], label: `Period ${i + 1}: ${SUBJECTS[t.subject].name}`, sub: t.title, icon: SUBJECTS[t.subject].icon, topic: p.topic, subject: t.subject, act: true }); if (i === 1) rows.push({ id: 'break', t: times[3 - 0 + 0] && '10:00', label: 'Break time', sub: 'Stretch, drink some water, then come back!', icon: '🍎', brk: true }); });
  rows[3] && (rows[3].t = '10:00'); rows.forEach((r, i) => r.t = ['8:45', '9:00', '9:30', '10:00', '10:20'][i] || r.t);
  rows.push({ id: 'hw', t: 'Home', label: 'Homework', sub: hw.length ? `${hw.length} to do — next due ${rel(hw[0].due)}` : 'All done! 🎉', icon: '📒', hw: true });
  rows.push({ id: 'assembly', t: 'Fri', label: 'Assembly with Pip', sub: 'A short animated lesson for the week', icon: '🎬', asm: true });
  root.innerHTML = `${kidNav('home')}
  <section class="hello kid-hello"><div class="hello-l">${avatar(c)}<div><p class="eyebrow">Year ${c.year} · ${esc(pr.name)} · <span style="color:${h.color}">House ${h.name}</span></p><h1>${greet()}, ${esc(c.name)}!</h1><p class="muted">Here's your school day. Finish each lesson to earn coins and house points.</p></div></div>
    <div class="kstats"><div><b>🪙 ${c.coins}</b><small>Coins</small></div><div><b>🔥 ${c.streak}</b><small>Day streak</small></div><div><b>🏠 ${c.housePoints}</b><small>House points</small></div><div class="kready">${ring(ready, { size: 58 })}<small>Exam ready</small></div></div></section>
  <section class="card timetable"><h2>📅 Today's timetable <small class="muted">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</small></h2>
    <ol class="tt">${rows.map(r => { const done = tt.done.includes(r.id) || (r.hw && !hw.length); return `<li class="tt-row ${done ? 'done' : ''} ${r.subject ? 's-' + r.subject : ''}"><span class="tt-time">${r.t}</span><span class="tt-ico" aria-hidden="true">${r.icon}</span><div class="tt-b"><b>${r.label}</b><small>${esc(r.sub)}</small></div>
      ${done ? '<span class="tick yes" aria-label="Done">✓</span>' : r.act ? `<div class="tt-act"><button class="btn sm ghost" data-watch="${r.topic}">▶ Lesson</button><button class="btn sm primary" data-period="${r.id}">Start</button></div>` : r.hw ? `<a class="btn sm primary" href="#/kid/homework">Open</a>` : r.asm ? `<button class="btn sm" data-asm>▶ Watch</button>` : r.brk ? `<button class="btn sm ghost" data-break>Done</button>` : ''}</li>`; }).join('')}</ol></section>
  <div class="two">
    <section class="card"><h3>📒 Homework diary</h3>${hw.length ? `<ul class="hwlist">${hw.slice(0, 4).map(x => hwRow(x)).join('')}</ul>` : '<p class="muted">No homework due. Amazing!</p>'}<a href="#/kid/homework" class="link">All homework →</a></section>
    <section class="card"><h3>📚 My syllabus</h3>${pr.subjects.map(s => { const sm = st.subjectSummary(c, s); return `<a class="subrow s-${s}" href="#/kid/subjects/${s}"><span>${SUBJECTS[s].icon} ${SUBJECTS[s].name}</span>${bar(sm.complete / sm.total * 100)}<small>${sm.complete}/${sm.total} ✓</small></a>`; }).join('')}</section>
  </div>`;
  $$('[data-watch]', root).forEach(b => b.onclick = () => watchLesson(b.dataset.watch));
  $$('[data-period]', root).forEach(b => b.onclick = () => { const p = tt.periods.find(x => x.id === b.dataset.period); practice(root, c, p.topic, p.n, `${SUBJECTS[TOPICS[p.topic].subject].name} lesson`, () => markPeriod(c, p.id)); });
  const br = $('[data-break]', root); br && (br.onclick = () => { markPeriod(c, 'break'); kidHome(root, c); toast('🍎 Break done! +15 coins'); });
  const as = $('[data-asm]', root); as && (as.onclick = () => { const t = st.weakest(c, 1)[0].t; watchLesson(t.id, () => { markPeriod(c, 'assembly'); kidHome(root, c); }); });
}
const hwRow = x => { const s = st.hwStatus(x); return `<li class="hw ${s.toLowerCase().replace(' ', '-')}"><div><b>${esc(x.title)}</b><small>${x.n} questions · ${x.mins} min limit · ${x.setBy === 'parent' ? 'set by your parent' : 'set by Studywise'}</small></div><span class="chip ${s === 'Overdue' || s === 'Late' ? 'c-bad' : s === 'On time' ? 'c-good' : 'c-due'}">${s === 'Due' ? 'Due ' + rel(x.due) : s}</span></li>`; };

export function watchLesson(topicId, onClose) {
  const t = TOPICS[topicId]; let ex = null;
  if (!t.writing) { ex = question(topicId, 1); ex.visualHtml = ex.visual || ''; if (ex.pics) ex.answerLabel = 'the figure shown in the explanation'; }
  playVideo(lessonVideo(t, ex), { title: `${t.title} — animated lesson`, onClose });
}

function practice(root, c, topicId, n, title, after) {
  const back = location.hash;
  runSession(root, { child: c, mode: 'practice', title: title || TOPICS[topicId].title, items: [{ topic: topicId, n }],
    onExit: () => go(back === '#/kid/home' ? '#/kid' : back),
    onFinish: res => { after && after(res); const s = st.topicStats(c, topicId); renderResults(root, res, { child: c, onBack: () => go('#/kid'), extra: `<p class="muted">Topic accuracy now <b>${s.acc}%</b> · ${s.speed || ''} ${s.complete ? '· <b>Topic complete ✓</b>' : `· ${Math.max(0, 12 - s.answered)} more answers to unlock the tick`}</p>` }); } });
}

export function kidSubjects(root, c, subject) {
  const pr = st.profile(c); const subs = subject ? [subject] : Object.keys(SYLLABUS);
  root.innerHTML = `${kidNav('subjects')}<div class="page-h"><p class="eyebrow">Syllabus</p><h1>${subject ? SUBJECTS[subject].name : 'My subjects'}</h1><p class="muted">Every topic in the 11+ syllabus. A tick means you've mastered it: at least 12 answers and 80%+ recent accuracy.</p></div>
    ${subject ? '' : `<div class="subgrid">${subs.map(s => { const sm = st.subjectSummary(c, s); return `<a href="#/kid/subjects/${s}" class="subcard s-${s}"><span class="subic">${SUBJECTS[s].icon}</span><b>${SUBJECTS[s].name}</b>${ring(Math.round(sm.complete / sm.total * 100), { size: 56 })}<small>${sm.complete}/${sm.total} topics ✓ · ${sm.acc}% accuracy</small>${pr.subjects.includes(s) ? '' : '<span class="chip c-new">Not in your exam — bonus</span>'}</a>`; }).join('')}</div>`}
    ${subs.map(s => `<section class="s-${s}"><h2 class="subj-h">${SUBJECTS[s].icon} ${SUBJECTS[s].name}</h2><div class="scrollx"><table class="ptable"><thead><tr><th></th><th>Topic</th><th>Status</th><th class="num">Accuracy</th><th class="num">Avg speed</th><th class="num">Performance</th><th></th></tr></thead><tbody>
      ${SYLLABUS[s].map(t => { if (t.writing) return `<tr><td>${tick((c.writing || []).length >= 3)}</td><td><a href="#/kid/writing" class="link">${t.title}</a><small class="muted d">${(c.writing || []).length} pieces written</small></td><td colspan="4" class="muted">Timed writing with a checklist${st.family().plan.addOns.includes('writing') ? ' + tutor marking' : ''}</td><td><a class="btn sm" href="#/kid/writing">Write</a></td></tr>`;
        const x = st.topicStats(c, t.id); return `<tr><td>${tick(x.complete)}</td><td><a href="#/kid/topic/${t.id}" class="link">${t.title}</a><small class="muted d">${t.strand}</small></td><td>${statusChip(x)}</td><td class="num">${x.answered ? x.acc + '%' : '—'}</td><td class="num">${x.answered ? x.avgTime + 's ' + speedChip(x) : '—'}</td><td class="num">${x.answered ? bar(x.perf) + ' ' + x.perf : '—'}</td><td><a class="btn sm" href="#/kid/topic/${t.id}">Open</a></td></tr>`; }).join('')}
      </tbody></table></div></section>`).join('')}`;
}

export function kidTopic(root, c, id) {
  const t = TOPICS[id]; const x = st.topicStats(c, id); const co = st.cohort(c, id);
  const ex = question(id, 1); const len = estSeconds(lessonVideo(t, ex));
  root.innerHTML = `${kidNav('subjects')}<p class="crumb"><a class="link" href="#/kid/subjects/${t.subject}">← ${SUBJECTS[t.subject].name}</a></p>
  <section class="topic-h s-${t.subject}"><div><p class="eyebrow">${t.strand}</p><h1>${tick(x.complete)} ${t.title}</h1><p>${statusChip(x)}</p></div>${ring(x.perf, { size: 84, label: x.answered ? x.perf : '—' })}</section>
  <div class="topic-grid s-${t.subject}">
    <section class="card lessoncard"><div class="lesson-pip">${PIP_SVG('mini')}</div><div><h3>🎬 Animated lesson with Pip</h3><p class="muted">Learn the foundations and watch a worked example, all in about ${Math.ceil(len / 60)} minute${len > 60 ? 's' : ''}.</p><div class="cta"><button class="btn video" data-watch>▶ Watch lesson</button><button class="btn primary" data-p10>Practise 10 questions</button><button class="btn" data-p5>Quick 5</button></div></div></section>
    <section class="card"><h3>📊 My performance</h3><div class="stats"><div><b>${x.answered}</b><small>Answered</small></div><div><b>${x.answered ? x.acc + '%' : '—'}</b><small>Accuracy</small></div><div><b>${x.answered ? x.avgTime + 's' : '—'}</b><small>Avg speed (target ${x.target}s)</small></div><div><b>${co.pct ?? '—'}${co.pct ? '<sup>th</sup>' : ''}</b><small>Percentile</small></div></div>
      <p class="muted sm">${x.answered ? `Compared with ${co.size.toLocaleString()} Year ${c.year} pupils on the same exam: average accuracy ${co.mean}%, average speed ${co.time}s. You are <b>${co.band}</b>.` : 'Answer a few questions to see how you compare.'}</p></section>
    <section class="card"><h3>🧠 Key ideas</h3><ul class="ticks">${t.lesson.ideas.map(i => `<li>${i}</li>`).join('')}</ul><div class="callout tip"><b>Pip's top tip</b>${t.lesson.tip}</div></section>
  </div>`;
  $('[data-watch]', root).onclick = () => watchLesson(id);
  $('[data-p10]', root).onclick = () => practice(root, c, id, 10);
  $('[data-p5]', root).onclick = () => practice(root, c, id, 5);
}

export function kidHomework(root, c, hwId) {
  if (hwId) {
    const h = c.homework.find(x => x.id === hwId); if (!h) return go('#/kid/homework');
    const per = Math.ceil(h.n / h.topics.length);
    return runSession(root, { child: c, mode: 'homework', title: `Homework: ${h.title}`, items: h.topics.map(tp => ({ topic: tp, n: per })), limitSec: h.mins * 60, shuffle: true,
      onExit: () => go('#/kid/homework'),
      onFinish: res => { const r = st.completeHomework(c, h.id, res); renderResults(root, res, { child: c, onBack: () => go('#/kid/homework'), extra: `<p class="${r.onTime ? 'good' : 'bad'}">${r.onTime ? '✅ Handed in on time! +30 coins, +5 house points' : '⚠️ Handed in after the deadline.'} ${res.seconds <= h.mins * 60 ? 'Finished within the time limit.' : ''}</p>` }); r.ev.forEach(e => e.cert && setTimeout(() => showCert(e.cert), 600)); } });
  }
  const open = c.homework.filter(x => x.status !== 'done').sort((a, b) => a.due - b.due); const done = c.homework.filter(x => x.status === 'done');
  root.innerHTML = `${kidNav('homework')}<div class="page-h"><p class="eyebrow">Homework diary</p><h1>My homework</h1><p class="muted">Each homework must be handed in before its deadline and finished within its time limit. On-time homework earns 30 coins and 5 house points.</p></div>
  <section class="card"><h3>To do</h3>${open.length ? `<ul class="hwlist big">${open.map(x => `<li class="hw ${st.hwStatus(x).toLowerCase()}"><div><b>${esc(x.title)}</b><small>${x.topics.map(tp => TOPICS[tp].title).join(', ')} · ${x.n} questions · ⏳ ${x.mins} min limit</small>${x.note ? `<small class="note">📝 ${esc(x.note)}</small>` : ''}<small>Due ${date(x.due, { weekday: 'long', day: 'numeric', month: 'short' })} at 7pm (${rel(x.due)})</small></div><div class="hw-r"><span class="chip ${st.hwStatus(x) === 'Overdue' ? 'c-bad' : 'c-due'}">${st.hwStatus(x)}</span><button class="btn primary sm" data-hw="${x.id}">Start</button></div></li>`).join('')}</ul>` : '<p class="muted">Nothing to do. 🎉</p>'}</section>
  <section class="card"><h3>Handed in</h3>${done.length ? `<ul class="hwlist">${done.slice(0, 20).map(x => `<li class="hw"><div><b>${esc(x.title)}</b><small>${x.score}/${x.total} correct · ${mins(x.seconds)} min · handed in ${date(x.completedAt)}</small></div><span class="chip ${st.hwStatus(x) === 'On time' ? 'c-good' : 'c-bad'}">${st.hwStatus(x)}</span></li>`).join('')}</ul>` : '<p class="muted">Nothing handed in yet.</p>'}</section>`;
  $$('[data-hw]', root).forEach(b => b.onclick = () => { const h = c.homework.find(x => x.id === b.dataset.hw); ask(`You'll have ${h.mins} minutes for ${h.n} questions. The timer starts as soon as you begin.`, { title: 'Ready?', ok: 'Start homework', cancel: 'Not yet' }).then(y => y && go('#/kid/homework/' + h.id)); });
}

export function kidMocks(root, c, examId) {
  const ids = c.exams.length ? c.exams : ['universal'];
  if (examId) {
    const ex = EXAMS[examId]; const items = [];
    ex.mock.forEach(sec => { const tps = SYLLABUS[sec.subject].filter(t => !t.writing); for (let i = 0; i < sec.n; i++) items.push({ topic: tps[R(0, tps.length - 1)].id, n: 1, section: SUBJECTS[sec.subject].name }); });
    const limit = ex.mock.reduce((t, s) => t + s.mins, 0) * 60;
    return runSession(root, { child: c, mode: 'mock', title: `${ex.name} mock`, items, limitSec: limit, onExit: () => go('#/kid/mocks'),
      onFinish: res => { const { rec, cert } = st.saveMock(c, { exam: examId, examName: ex.name, correct: res.correct, total: res.total, seconds: res.seconds });
        renderResults(root, res, { child: c, onBack: () => go('#/kid/mocks'), extra: `<div class="mockscore"><div><b>${rec.std}</b><small>Estimated standardised score</small></div><div><b>${rec.cohortPct}<sup>th</sup></b><small>Percentile vs Year ${c.year} ${esc(ex.name)} pupils</small></div></div><p class="muted sm">Standardised scores are estimates based on Studywise cohort results. Each exam sets its own pass mark.</p>` });
        if (cert) setTimeout(() => showCert(cert), 700); else toast('Keep practising — score 50% or more on a mock to earn a certificate.'); } });
  }
  root.innerHTML = `${kidNav('mocks')}<div class="page-h"><p class="eyebrow">Exam practice</p><h1>Mock exams</h1><p class="muted">Real exam conditions: timed sections, no feedback until the end, then a full review with Pip's explanations.</p></div>
  <div class="mockgrid">${[...new Set([...ids, 'universal'])].map(id => { const ex = EXAMS[id]; const q = ex.mock.reduce((t, s) => t + s.n, 0), m = ex.mock.reduce((t, s) => t + s.mins, 0); return `<section class="card mockcard"><p class="eyebrow">${esc(ex.board)}</p><h3>${esc(ex.name)}</h3><p class="muted sm">${esc(ex.answerFormat)}</p><ul class="secs">${ex.mock.map(s => `<li>${subjTag(s.subject)} ${s.n} questions · ${s.mins} min</li>`).join('')}</ul><p><b>${q} questions · ${m} minutes</b></p><a class="btn primary" href="#/kid/mocks/${id}" data-start>Start mock</a></section>`; }).join('')}</div>
  <section class="card"><h3>My mock results</h3>${c.mocks.length ? `<div class="scrollx"><table class="ptable"><thead><tr><th>Date</th><th>Exam</th><th class="num">Score</th><th class="num">%</th><th class="num">Std score</th><th class="num">Percentile</th></tr></thead><tbody>${c.mocks.map(m => `<tr><td>${date(m.date)}</td><td>${esc(m.examName)}</td><td class="num">${m.correct}/${m.total}</td><td class="num">${m.pct}%</td><td class="num"><b>${m.std}</b></td><td class="num">${m.cohortPct}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No mocks yet. Try one when you feel ready!</p>'}</section>`;
  $$('[data-start]', root).forEach(a => a.onclick = e => { e.preventDefault(); ask('This is a timed mock exam, just like the real thing. Find a quiet place and have some paper ready for working out.', { title: 'Ready to start?', ok: 'Start the clock', cancel: 'Not yet' }).then(y => y && go(a.getAttribute('href'))); });
}

export function kidRewards(root, c) {
  const f = st.family(); const goals = (f.rewardGoals || []).filter(g => g.childId === c.id);
  const r = seeded('houses' + new Date().getMonth()); const pts = st.HOUSES.map(h => ({ ...h, pts: 1800 + Math.floor(r() * 900) + (h.id === c.house ? c.housePoints : 0) })).sort((a, b) => b.pts - a.pts);
  root.innerHTML = `${kidNav('rewards')}<div class="page-h"><p class="eyebrow">Rewards</p><h1>🪙 ${c.coins} coins</h1><p class="muted">Earn coins for correct answers (+10), speedy answers (+5), finishing topics (+100), on-time homework (+30) and mock exams (+150).</p></div>
  ${goals.length ? `<section class="card"><h3>🎁 Rewards from home</h3>${goals.map(g => `<div class="goal-row"><b>${esc(g.title)}</b>${bar(c.coins / g.coins * 100)}<small>${Math.min(c.coins, g.coins)} / ${g.coins} coins ${c.coins >= g.coins ? '— <b>Unlocked! Show your grown-up 🎉</b>' : ''}</small></div>`).join('')}</section>` : ''}
  <section class="card"><h3>🏠 House Cup — this month</h3><ol class="houses">${pts.map((h, i) => `<li style="--hc:${h.color}" class="${h.id === c.house ? 'mine' : ''}"><span class="hpos">${i + 1}</span><b>${h.name}</b>${bar(h.pts / pts[0].pts * 100, 'house')}<small>${h.pts.toLocaleString()} pts${h.id === c.house ? ` (you added ${c.housePoints})` : ''}</small></li>`).join('')}</ol></section>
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
    c.writing = c.writing || []; c.writing.unshift({ title: p.title, text: ta.value, words, checks: $$('[data-ck]:checked', root).length, date: Date.now(), status: marking ? 'With tutor for marking' : 'Self-assessed' }); c.coins += 40; st.persist(); clearInterval(iv); toast('✍️ Handed in! +40 coins'); kidWriting(root, c); };
}
