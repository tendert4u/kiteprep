// Parent dashboard: family overview, per-child reports, cohort comparison, homework setting, rewards, billing.
import * as SCH from './schedule.js';
import * as PT from './progress-tests.js';
import { esc } from './util.js';
import { SYLLABUS, TOPICS } from './data/syllabus.js';
import { SUBJECTS, EXAMS, SCHOOLS, LEARNING_OUTCOMES } from './data/exams.js';
import * as st from './store.js';
import { ring, bar, tick, statusChip, speedChip, subjTag, date, rel, toast, modal, showCert, activityChart, go, ask, tip, $, $$ } from './ui.js';
import * as X from './explain.js';
import * as H from './houses.js';
import * as R from './report.js';
import { homeworkDetailHTML } from './kid.js';
import { parentBoards } from './boards.js';
import { CREW } from './crew.js';
import * as T from './trial.js';
import { parentReading } from './reading.js';
import { mtcParentHTML } from './mtc.js';
import * as KD from './dates.js';
import { verifyBanner, bindVerifyBanner } from './account.js';
import { PAPER_SUBJECTS, PAPER_COUNT, isFreePaper, paperUrl } from './papers.js';
import { ks2Card, mountKs2Reports } from './ks2.js';

export const nav = (active) => `<nav class="kidnav parentnav" aria-label="Parent menu">${[['home', '👨‍👩‍👧', 'Family'], ...(st.isAdmin() ? [['admin', '📊', 'Admin']] : []), ['syllabus', '📚', 'Syllabus'], ['calendar', '📅', 'Calendar'], ['papers', '📄', 'Practice papers'], ['videos', '🎬', 'Videos'], ['guides', '📘', 'Guides'], ['billing', '💳', 'Plan & billing'], ['add', '➕', 'Add child'], ['account', '⚙️', 'Account']].map(([id, ic, l]) => `<a href="${id === 'admin' ? '#/admin' : `#/parent/${id}`}" class="${active === id ? 'on' : ''}"><span aria-hidden="true">${ic}</span>${l}</a>`).join('')}</nav>`;

export function parentHome(root) {
  const f = st.family(); const kids = st.kids(); const p = f.plan; const trialLeft = Math.ceil((p.trialEnds - Date.now()) / st.DAYMS);
  const unset = kids.filter(k => !SCH.scheduleOf(k).chosen || !SCH.scheduleOf(k).terms.length && SCH.scheduleOf(k).setting === 'school');
  root.innerHTML = `${nav('home')}${verifyBanner()}${unset.length ? `<div class="banner"><div>📅 <b>Set up ${(n => n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n.at(-1) : n[0])(unset.map(k => esc(k.name)))}’s school times and term dates</b> so each day’s lessons start at the right time: after school in term time, more flexibly at weekends and in the holidays.</div><a class="btn sm primary" href="#/parent/calendar/${unset[0].id}">Open the calendar</a></div>` : ''}
  ${p.status === 'trial' && f.access !== false ? `<div class="banner"><div><b>🎁 Free trial: day ${st.trialInfo().day || 1} of 3</b> (ends ${date(p.trialEnds, { weekday: 'long', day: 'numeric', month: 'short' })}). No card needed until you choose a plan.</div><a class="btn primary sm" href="#/parent/billing">Choose a plan</a></div>` : ''}
  ${thisWeek(kids)}
  ${trialCard(f, kids)}
  ${satsSwitch(kids)}
  ${comingUp(kids)}
  ${f.access === false ? `<div class="banner bad-banner"><div><b>Your free trial has ended.</b> Your children's school is locked until you choose a plan, but everything is saved, and you can still read every report below.</div><a class="btn primary sm" href="#/parent/billing">Choose a plan</a></div>` : ''}
  ${p.status === 'past_due' ? `<div class="banner bad-banner"><div><b>Your last payment didn't go through.</b> Please update your payment details to keep access.</div><a class="btn primary sm" href="#/parent/billing">Update payment</a></div>` : ''}
  ${p.status === 'cancelling' ? `<div class="banner"><div>Your plan is cancelled and stays active until <b>${date(p.cancelAt)}</b>. You won't be charged again.</div><a class="btn sm" href="#/parent/billing">Undo</a></div>` : ''}
  <div class="page-h"><p class="eyebrow">Kite Club · Parent dashboard</p><h1>Hello, ${esc(f.parentName.split(' ')[0])} 👋</h1><p class="muted">Every child's progress, homework and how they compare with children of the same age sitting the same exam. Starting out? Try the <a class="link" href="skills.html">11+ Foundation Assessment Check</a> in the Kite Club Studio.</p></div>
  ${kids.length ? `<div class="kidcards">${kids.map(c => kidCard(c)).join('')}</div>` : `<div class="card empty"><h3>Add your first child</h3><p class="muted">Tell us their year group and target schools, and we'll build their personalised 11+ plan.</p><a class="btn primary" href="#/parent/add">Add a child</a></div>`}
  ${kids.length ? `<section class="card"><h3>📬 Monthly reports</h3><p class="muted sm">${R.monthName(R.prevMonthKey())} reports: what went well, areas to work on and next month's focus. ${st.emailReportsOn() ? 'Also emailed to you on the 1st of each month.' : 'Email delivery is switched off.'}</p><div class="replinks">${kids.map(c => { const rep = R.buildMonthlyReport(c, R.prevMonthKey()); return `<a class="replink" href="#/parent/child/${c.id}/reports"><span class="kav xs">${c.avatar}</span><div><b>${esc(c.name)}: ${R.monthName(R.prevMonthKey())}</b><small>${rep.stats.questions ? `${rep.positives.length} highlight${rep.positives.length === 1 ? '' : 's'} · ${rep.concerns.length} area${rep.concerns.length === 1 ? '' : 's'} to work on` : 'No activity that month'}</small></div><span class="link">View →</span></a>`; }).join('')}</div></section>` : ''}
  <section class="card"><h3>🎯 Our two 11+ learning outcomes</h3><div class="los">${LEARNING_OUTCOMES.map(lo => `<div class="lo"><span class="lo-code">${lo.code}</span><div><b>${lo.title}</b><p class="muted sm">${lo.text}</p><ul class="ticks sm">${lo.measures.map(m => `<li>${m}</li>`).join('')}</ul></div></div>`).join('')}</div></section>`;
  bindVerifyBanner(root); $$('[data-enter]', root).forEach(b => b.onclick = () => enterAs(b.dataset.enter));
  $$('[data-tosats]', root).forEach(b => b.onclick = () => { const c = st.child(b.dataset.tosats); st.updateChild(c.id, { exams: ['sats'], planSettings: { ...(c.planSettings || {}), examDate: null, target: 100 } }); c.today = null; c.plan = null; toast(`📘 ${esc(c.name)} is now on the KS2 SATs plan`, 'gold'); parentHome(root); });
  $$('[data-tprev]', root).forEach(b => b.onclick = async () => { const v = b.dataset.tprev; st.setTrialPreview(v === 'ended' ? 'ended' : +v); if (v === 'ended') for (const k of st.kids()) await st.ensureTrialReport(k); parentHome(root); });
}
/* ---------- This week: how are they doing, what to do next, are they on track? ---------- */
function thisWeek(kids) {
  if (!kids.length) return '';
  const row = c => {
    const a = st.activity(c, 14); const wk = a.slice(7), prev = a.slice(0, 7); const sum = (l, k) => l.reduce((x, d) => x + d[k], 0);
    const n = sum(wk, 'n'), mins = sum(wk, 'mins'), acc = n ? Math.round(sum(wk, 'ok') / n * 100) : null, pn = sum(prev, 'n'), pacc = pn ? Math.round(sum(prev, 'ok') / pn * 100) : null;
    const days = wk.filter(d => d.n).length; const goal = c.dailyMins || 20;
    const doing = !n ? `<b>No practice yet this week.</b> Aim for ${goal} minutes a day.` : `<b>${n} questions</b> on ${days} day${days === 1 ? '' : 's'} (${mins} min)${acc != null ? `, <b>${acc}% correct</b>${pacc != null ? ` (${acc > pacc ? '▲ up' : acc < pacc ? '▼ down' : 'same as'} ${acc === pacc ? 'last week' : `from ${pacc}%`})` : ''}` : ''}.`;
    const g = st.L.gaps(c, { limit: 2 }); const hw = c.homework.filter(h => h.status !== 'done').sort((x, y) => x.due - y.due)[0];
    const next = [hw ? `Homework: <b>${esc(hw.title)}</b> (${st.hwStatus(hw) === 'Overdue' ? '<span class="bad">overdue</span>' : 'due ' + date(hw.due, { weekday: 'short' })})` : '', ...g.map(x => `Practise <b>${esc(TOPICS[x.topic].title)}${x.name ? `: ${esc(x.name)}` : ''}</b>`)].filter(Boolean).slice(0, 3);
    const r = st.L.readinessModel(c);
    const track = r.onTrack === true ? `<span class="chip c-good">On track</span> estimated ${r.rangeText} by the exam (target ${r.target})` : r.onTrack === false ? `<span class="chip c-warn">Needs a push</span> at this pace, about ${r.projectedRange || r.rangeText} by the exam (target ${r.target})` : `<span class="chip c-new">Too early to tell</span> estimated ${r.rangeText} now: we need about two weeks of practice to project ahead`;
    return `<div class="tw-row"><div class="tw-who"><span class="kav xs">${c.avatar}</span><b>${esc(c.name)}</b></div>
      <div><small class="muted">How are they doing?</small><p>${doing}</p></div>
      <div><small class="muted">What next?</small>${next.length ? `<ul>${next.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p>Keep going with the daily timetable: no gaps found yet.</p>'}</div>
      <div><small class="muted">On track?</small><p>${track}</p></div></div>`;
  };
  return `<section class="card thisweek"><div class="row-between"><h3>📋 This week</h3><span class="muted sm">The three things that matter most</span></div>${kids.map(row).join('')}</section>`;
}

/* ---------- key dates: deadlines, test days, results ---------- */
function comingUp(kids) {
  const rows = kids.flatMap(c => KD.keyDates(c).filter(e => !e.done && !e.past && e.days <= 365).map(e => ({ c, e }))).sort((a, b) => a.e.date - b.e.date).slice(0, 6);
  if (!rows.length) return '';
  return `<section class="card"><div class="row-between"><h3>📅 Coming up</h3><span class="muted sm">Deadlines and test days for your children</span></div><ul class="kdlist">${rows.map(({ c, e }) => `<li class="${e.kind === 'deadline' && e.days <= 21 ? 'urgent' : ''}"><span class="kd-ico">${KD.KIND[e.kind].icon}</span><span><b>${esc(e.title)}</b> <span class="muted sm">· ${esc(c.name)}</span><br><small>${e.days === 0 ? 'Today' : `In ${e.days} day${e.days === 1 ? '' : 's'}`} · ${date(e.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}${e.confirmed ? '' : ' (estimated)'}</small></span><a class="btn sm" href="#/parent/child/${c.id}/dates">Details</a></li>`).join('')}</ul></section>`;
}
function datesTab(T2, c) {
  const list = KD.keyDates(c); c.dates ||= {};
  T2.innerHTML = `<section class="card"><h3>📅 Key dates for ${esc(c.name)}</h3><p class="muted">Registration deadlines, test days, results and the secondary school application, based on ${esc(c.name)}'s year group and target exams. Dates are <b>estimated from the usual pattern</b>: check the official date each year, then enter it here. We'll email you a reminder 3 weeks and 3 days before each deadline${st.serverMode() ? '' : ' (in the live app)'}.</p>
    ${list.length ? `<ul class="kdlist big">${list.map(e => `<li class="${e.done ? 'done' : e.past ? 'past' : e.kind === 'deadline' && e.days <= 21 ? 'urgent' : ''}"><span class="kd-ico">${KD.KIND[e.kind].icon}</span><div class="kd-b"><b>${esc(e.title)}</b> <span class="chip ${e.done ? 'c-done' : e.kind === 'deadline' ? 'c-due' : 'c-new'}">${e.done ? 'Done ✓' : KD.KIND[e.kind].label}</span>
      <div>${date(e.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${e.past ? 'passed' : e.days === 0 ? '<b>today</b>' : `in <b>${e.days}</b> day${e.days === 1 ? '' : 's'}`} ${e.confirmed ? '<span class="chip c-done">confirmed</span>' : `<span class="muted sm">(estimated: ${esc(e.usual)})</span>`}</div>
      ${e.detail ? `<p class="sm">${esc(e.detail)}</p>` : ''}${e.action ? `<p class="sm">👉 ${esc(e.action)}${e.link ? `: <a class="link" href="${esc(e.link.url)}" target="_blank" rel="noopener">${esc(e.link.text)}</a>` : ''}</p>` : e.link ? `<p class="sm"><a class="link" href="${esc(e.link.url)}" target="_blank" rel="noopener">${esc(e.link.text)}</a></p>` : ''}
      <div class="kd-ctl"><label class="sm">Confirmed date <input type="date" data-kdate="${e.id}" value="${esc(c.dates[e.id]?.date || '')}"></label>${e.kind === 'deadline' || e.kind === 'info' ? `<label class="chk sm"><input type="checkbox" data-kdone="${e.id}"${e.done ? ' checked' : ''}> ${e.kind === 'deadline' ? 'Done (e.g. registered)' : 'Noted'}</label>` : ''}<button class="btn sm ghost" data-ics="${e.id}">📆 Add to calendar</button></div></div></li>`).join('')}</ul>` : '<p class="muted">No upcoming key dates.</p>'}
    <p class="muted sm">Dates and formats change. Always confirm with your local authority, the schools' admissions pages or gov.uk.</p></section>`;
  $$('[data-kdate]', T2).forEach(i => i.onchange = () => { const v = i.value; const o = c.dates[i.dataset.kdate] ||= {}; if (v) o.date = v; else delete o.date; st.persist(); toast('Date saved ✓'); datesTab(T2, c); });
  $$('[data-kdone]', T2).forEach(i => i.onchange = () => { const o = c.dates[i.dataset.kdone] ||= {}; o.done = i.checked; st.persist(); toast(i.checked ? 'Marked done ✓' : 'Marked not done'); datesTab(T2, c); });
  $$('[data-ics]', T2).forEach(b => b.onclick = () => { const e = list.find(x => x.id === b.dataset.ics); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([KD.icsFor(e, c.name)], { type: 'text/calendar' })); a.download = `${e.id}.ics`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); });
}

/* ---------- Year 6: from the 11+ to the SATs ---------- */
function satsSwitch(kids) {
  const m = new Date().getMonth(); const after11 = m >= 9 || m <= 4; // October to May
  const due = kids.filter(c => c.year === 6 && !c.exams.includes('sats') && after11); if (!due.length) return '';
  return `<section class="card satsbar"><h3>📘 The 11+ is done: time for the SATs</h3><p class="muted">Year 6 children sit the KS2 SATs in May. Switch to the SATs plan to get SATs-format lessons, arithmetic and grammar practice, mock papers and a predicted scaled score (100 = expected standard). Everything learned so far is kept.</p>
    <div class="cta">${due.map(c => `<button class="btn primary sm" data-tosats="${c.id}">Switch ${esc(c.name)} to KS2 SATs</button>`).join('')}</div></section>`;
}

/* ---------- 3-day trial: progress and the readiness report ---------- */
function trialCard(f, kids) {
  const t = st.trialInfo(); const demo = f.demo || f.email === 'demo@studywise.app';
  const preview = demo ? `<div class="trialprev"><span class="muted sm">Demo: see the 3-day trial as a new family would</span>${[0, 1, 2, 3, 'ended'].map(d => `<button class="btn sm ${(f.trialPreview || 0) === d ? 'primary' : 'ghost'}" data-tprev="${d}">${d === 'ended' ? 'Trial ended' : d ? 'Day ' + d : 'Off'}</button>`).join('')}</div>` : '';
  if (!t.inTrial && !t.ended && !kids.some(c => c.trial?.report)) return preview ? `<section class="card">${preview}</section>` : '';
  return `<section class="card trialcard"><h3>🎁 Your 3-day trial</h3>
    <ol class="trialsteps">${[1, 2, 3].map(d => `<li class="${t.inTrial && d < t.day ? 'done' : t.inTrial && d === t.day ? 'cur' : t.ended ? 'done' : ''}"><b>Day ${d}</b><small>${esc(T.DAY_PLAN[d].title.split(': ')[1])}</small></li>`).join('')}</ol>
    ${t.inTrial ? `<p class="muted sm">${esc(T.DAY_PLAN[t.day].parent)}</p>` : ''}
    <div class="trialkids">${kids.map(c => { const r = c.trial?.report; return `<div class="trialkid"><span class="kav xs">${c.avatar}</span><b>${esc(c.name)}</b>${r ? `${(lv => `<span class="chip" style="background:${lv.colour};color:#fff">Level ${lv.lvl}: ${esc(lv.name)}</span>`)(T.READINESS_LEVELS.find(x => x.lvl === +r.level.lvl) || T.READINESS_LEVELS[4])}<a class="btn primary sm" href="#/parent/child/${c.id}/trial">See readiness report</a>` : `<span class="muted sm">${t.inTrial && t.testDay ? 'Readiness test is ready today' : 'Readiness test on day 3'}</span><a class="btn sm" href="#/parent/child/${c.id}/trial">What the report covers</a>`}</div>`; }).join('')}</div>${preview}</section>`;
}
async function trialTab(T2, c) {
  T2.innerHTML = '<p class="muted">Loading…</p>'; await st.ensureTrialReport(c);
  const r = c.trial?.report; const f = st.family(); const t = st.trialInfo();
  // End-of-day summaries for days 1 and 2 (the same ones emailed at 7pm)
  const days = t.start && (t.inTrial || t.ended) ? [1, 2].filter(d => t.ended || d <= t.day) : [];
  const daysHTML = days.length ? `<section class="card"><h3>📅 Trial days</h3><p class="muted sm">${st.serverMode() ? 'The day-1 summary is emailed to you at 7pm.' : 'In the live app the day-1 summary is emailed at 7pm.'} Each summary shows check-up results, what went well and the gaps found that day.</p>
    ${days.map(d => `<details${d === days[days.length - 1] && !r ? ' open' : ''}><summary><b>Day ${d}${t.inTrial && d === t.day ? ' (so far)' : ''}</b></summary><div class="reportframe">${T.renderDaySummaryHTML(T.buildDaySummary(c, d, t), { parentName: f.parentName })}</div></details>`).join('')}</section>` : '';
  T2.innerHTML = daysHTML + '<div data-rep></div>'; T2 = T2.querySelector('[data-rep]');
  if (!r) { T2.innerHTML = `<section class="card"><h3>🎯 Readiness report</h3><p>On day 3 of the trial, ${esc(c.name)} does a short revision session and a 25-minute readiness test across their exam subjects. The report then covers:</p>
    <ul class="ticks"><li>Academic level and ability against the Year ${c.year} standard, by subject</li><li>Exam readiness and a predicted standardised score</li><li>Confidence, and whether it matches how they actually do</li><li>How ${esc(c.name)} learns best (pace, independence, response to mistakes, explanation or practice)</li><li>Consistency, commitment and attitude to learning during the trial</li><li>The effort needed to reach the pass standard, and a journey plan to the exam</li></ul>
    <h4>The five readiness levels</h4><ol class="levels">${T.READINESS_LEVELS.map(x => `<li><span class="chip" style="background:${x.colour};color:#fff">Level ${x.lvl}</span> <b>${esc(x.name)}</b>: ${esc(x.text)}</li>`).join('')}</ol>
    <h4>Effort levels</h4><ul class="ticks">${T.EFFORT_LEVELS.map(e => `<li><b>${e.name}</b>: ${e.text} (about ${e.hours} hours a week)</li>`).join('')}</ul></section>`; return; }
  T2.innerHTML = `<section class="card"><div class="row-between"><h3>🎯 Readiness report · ${date(r.at)}</h3><span class="cta">${st.serverMode() ? '<button class="btn sm" data-temail>✉️ Email it to me</button>' : ''}<button class="btn sm ghost" data-tprint>🖨️ Print</button></span></div>
    <div class="reportframe">${T.renderTrialReportHTML(r, { parentName: f.parentName })}</div></section>`;
  const e = $('[data-temail]', T2); if (e) e.onclick = async () => { e.disabled = true; try { const out = await st.resendTrialReport(c); toast(out.sent ? `✉️ Sent to ${esc(out.to || 'your email')}` : 'Email isn\'t set up on this server yet.', out.sent ? 'gold' : 'bad'); } catch (x) { toast(x.message, 'bad'); } e.disabled = false; };
  $('[data-tprint]', T2).onclick = () => window.print();
}
function kidCard(c) {
  const pr = st.profile(c); const hw = c.homework.filter(h => h.status !== 'done'); const over = hw.filter(h => st.hwStatus(h) === 'Overdue').length; const wk = st.activity(c, 7); const co = st.cohortOverall(c);
  return `<article class="card kidcard"><div class="kc-top"><span class="kav sm">${c.avatar}</span><div><h3>${esc(c.name)} <span class="yearchip sm"${tip(X.yearGroup(c), 'year', c.id)}>Year ${c.year}${st.ageOf(c.dob) ? ` · ${st.ageOf(c.dob)}` : ''}</span></h3><small class="muted">${esc(pr.name)}</small></div><span${tip(X.readiness(c), 'readiness', c.id)}>${ring(st.readiness(c), { size: 62 })}</span></div>
    <div class="kc-stats"><div${tip(X.weekQuestions(c), 'activity', c.id)}><b>${wk.reduce((a, d) => a + d.n, 0)}</b><small>Questions this week</small></div><div${tip(X.studyTime(c), 'activity', c.id)}><b>${wk.reduce((a, d) => a + d.mins, 0)}m</b><small>Study time</small></div><div${tip(X.overallPercentile(c), 'percentile', c.id)}><b>${co ? co.pct + '<sup>th</sup>' : '—'}</b><small>Percentile</small></div><div${tip(X.homeworkOpen(c), 'homework', c.id)}><b class="${over ? 'bad' : ''}">${hw.length}${over ? ` (${over} late)` : ''}</b><small>Homework open</small></div></div>
    ${pr.subjects.map(s => { const sm = st.subjectSummary(c, s); return `<div class="kc-sub s-${s}"${tip(X.subjectTicks(c, s), `subject/${s}`, c.id)}><span>${SUBJECTS[s].short}</span>${bar(sm.complete / sm.total * 100)}<small>${sm.complete}/${sm.total}</small></div>`; }).join('')}
    <div class="cta"><a class="btn primary sm" href="#/parent/child/${c.id}">View report</a><button class="btn sm" data-enter="${c.id}">Open ${esc(c.name)}'s school</button></div></article>`;
}
export function enterAs(id) {
  const c = st.child(id);
  if (st.family().access === false) return toast('The free trial has ended. Choose a plan in Plan & billing to open the school again.', 'bad');
  if (!c.pin) { st.enterChild(id); return go('#/kid'); }
  const m = modal(`<h2>${c.avatar} ${esc(c.name)}'s PIN</h2><form class="form" data-f><label>4-digit PIN<input inputmode="numeric" maxlength="4" pattern="\\d{4}" required autocomplete="off"></label><p class="err" hidden></p><button class="btn primary">Enter</button></form>`);
  m.el.querySelector('[data-f]').onsubmit = e => { e.preventDefault(); try { st.enterChild(id, m.el.querySelector('input').value); m.close(); go('#/kid'); } catch (err) { const p = m.el.querySelector('.err'); p.hidden = false; p.textContent = err.message; } };
}

/* ---------- child report ---------- */
/* ---------- insights: the detailed performance report ---------- */
const STAGE_KEYS = ['mastered', 'confident', 'improving', 'gap', 'new'];
function stageStackP(c, subjects) {
  const ts = subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)); const n = {}; ts.forEach(t => { const k = st.L.stage(c, t.id).key; n[k] = (n[k] || 0) + 1; });
  return `<div class="stack" role="img" aria-label="${Object.entries(n).map(([k, v]) => `${v} ${st.L.STAGES[k].label}`).join(', ')}">${STAGE_KEYS.map(k => n[k] ? `<i class="st-${k}" style="width:${n[k] / ts.length * 100}%" title="${n[k]} ${st.L.STAGES[k].label}"></i>` : '').join('')}</div>`;
}
const stageKey = () => `<div class="keyrow">${STAGE_KEYS.map(k => `<span><i class="st-${k}"></i>${st.L.STAGES[k].label}</span>`).join('')}</div>`;
export function trajectoryChart(c, r) {
  const h = (c.model?.history || []).slice(-90); if (h.length < 2) return '<p class="muted sm">The progress chart appears after a few days of practice.</p>';
  const t0 = new Date(h[0].d).getTime(); const tEnd = r.examDate && r.daysLeft > 0 ? Math.min(r.examDate, Date.now() + 400 * 864e5) : Date.now() + 14 * 864e5;
  const W = 560, H = 200, L = 34, Rr = 12, T = 12, B = 26; const x = t => L + (t - t0) / (tEnd - t0) * (W - L - Rr); const y = v => T + (100 - v) / 100 * (H - T - B);
  const pts = h.map(p => `${x(new Date(p.d).getTime()).toFixed(1)},${y(p.r).toFixed(1)}`).join(' ');
  const targetR = Math.min(100, Math.round((r.target - r.scale.min) / r.scale.k)); const now = Date.now(); const last = h[h.length - 1].r;
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Exam readiness over time${r.projected != null ? `, projected ${r.projected}% by the exam` : ''}">`;
  [0, 50, 100].forEach(v => { s += `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="axis">${v}%</text>`; });
  s += `<line x1="${L}" x2="${W - Rr}" y1="${y(targetR)}" y2="${y(targetR)}" class="tline"/><text x="${W - Rr}" y="${y(targetR) - 5}" text-anchor="end" class="axis">Target (${r.target})</text>`;
  s += `<polyline points="${pts}" class="rline"/>`;
  if (r.projected != null) s += `<line x1="${x(now)}" y1="${y(last)}" x2="${x(tEnd)}" y2="${y(r.projected)}" class="pline"/><circle cx="${x(tEnd)}" cy="${y(r.projected)}" r="4" class="pdot"/><text x="${x(tEnd) - 6}" y="${y(r.projected) + (r.projected > 85 ? 16 : -8)}" text-anchor="end" class="axis">${r.projected}% by exam</text>`;
  s += `<circle cx="${x(now)}" cy="${y(last)}" r="4.5" class="ndot"/><text x="${L}" y="${H - 6}" class="axis">${date(t0)}</text><text x="${W - Rr}" y="${H - 6}" text-anchor="end" class="axis">${r.examDate && r.daysLeft > 0 ? (r.goalShort === 'exam' ? 'Exam ' : 'Goal ') + date(r.examDate) : date(tEnd)}</text>`;
  return `<div class="legend"><span><i class="lg-r"></i>Readiness</span>${r.projected != null ? '<span><i class="lg-p"></i>Projected</span>' : ''}<span><i class="lg-t"></i>Target</span></div><div class="scrollx">${s}</svg></div>`;
}
function insights(T, c, pr) {
  st.L.snapshot(c); const r = st.L.readinessModel(c); const gaps = st.L.gaps(c, { limit: 12 }); const mis = st.L.misconceptions(c); const pace = st.L.pace(c);
  const ind = st.L.independence(c); const cal = st.L.calibration(c); const imp = st.L.improvement(c); const recs = st.L.recommend(c, 5); const diag = st.L.diagnosticSummary(c);
  const topicsAll = pr.subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)); const m = id => c.model?.topics?.[id];
  const strengths = topicsAll.filter(t => m(t.id)?.n).sort((a, b) => m(b.id).p - m(a.id).p).slice(0, 5);
  const weaknesses = topicsAll.filter(t => m(t.id)?.n && st.L.stage(c, t.id).key !== 'mastered').sort((a, b) => m(a.id).p - m(b.id).p).slice(0, 5);
  const days = st.activity(c, 14); const hwAll = c.homework.filter(h => h.status === 'done'); const onTime = hwAll.filter(h => h.completedAt <= h.due).length;
  const ai = c.ai?.report; const aiOn = st.serverMode() && st.serverInfo()?.ai;
  T.innerHTML = `
  <div class="ins-grid">
    <section class="card"><h3>🎯 Exam readiness</h3><div class="vd"><span${tip(X.readiness(c), 'readiness', c.id)}>${ring(r.readiness, { size: 96 })}</span><div><div class="bignum"${tip(X.predicted(c), 'readiness/-/predicted', c.id)}>${r.rangeText}<small> estimated score</small></div><p class="muted sm">An <b>estimate</b>, shown as a range (${esc(r.scale.name)}, scale ${r.scale.min}–${r.scale.max}). Confidence: <b>${esc(st.L.CONFIDENCE[r.confidence])}</b>. Target: <b>${r.target}</b>. Not an official score: each school sets its own pass mark.</p>
      ${r.daysLeft != null && r.daysLeft > 0 ? `<p><b class="tipu"${tip(X.daysLeft(c), 'readiness/-/trend', c.id)}>${r.daysLeft}</b> days to ${r.goalLabel === 'end of Year 5' ? '11+ ready (end of Year 5)' : r.goalLabel} · ${r.onTrack == null ? '<span class="track off">Trend still forming</span>' : `<span class="track ${r.onTrack ? 'on' : 'off'}"${tip(X.onTrack(c), 'readiness/-/trend', c.id)}>${r.onTrack ? 'On track' : 'Needs a push'}</span>`}</p>` : `<p class="muted sm"><a class="link" href="#/parent/child/${c.id}/plan">Add the exam date</a> to see the projection.</p>`}
      <p class="sm">${r.slopePerWeek != null ? `Trend: <span class="delta ${r.slopePerWeek >= 0 ? 'up' : 'down'}"${tip(X.trend(c), 'readiness/-/trend', c.id)}>${r.slopePerWeek >= 0 ? '+' : ''}${r.slopePerWeek} points a week</span>` : ''}${r.neededPerWeek != null && r.onTrack === false ? ` · needs about +${r.neededPerWeek}/week to reach the target` : ''}</p></div></div></section>
    <section class="card"><h3>📈 Progress towards the exam</h3>${trajectoryChart(c, r)}</section>
  </div>
  <section class="card ai-box"><div class="row-between"><h3>🤖 ${aiOn ? 'AI coach summary' : 'Coach summary'}</h3>${aiOn ? `<button class="btn sm" data-ai>${ai ? 'Refresh' : 'Write the summary'}</button>` : ''}</div>
    <div class="ai-text" data-aitext>${ai ? aiHtml(ai) : `<p>${comment(c, pr, weaknesses.map(t => ({ t })), strengths.map(t => ({ t })))}</p>${aiOn ? '<p class="muted sm">Tap "Write the summary" for a fuller AI-written review of the data below.</p>' : ''}`}</div></section>
  <div class="ins-grid">
    <section class="card"><h3>📚 Mastery by subject</h3>${pr.subjects.map(s => `<div class="stackrow s-${s}"${tip(X.subjectMastery(c, s), `subject/${s}`, c.id)}><span>${SUBJECTS[s].icon} ${SUBJECTS[s].name}</span>${stageStackP(c, [s])}<small>${r.bySubject[s]}%</small></div>`).join('')}${stageKey()}
      ${imp ? `<h4>Since the first check-up (${date(imp.since)})</h4>${Object.entries(imp.subjects).filter(([s]) => pr.subjects.includes(s)).map(([s, v]) => `<p class="sm">${SUBJECTS[s].name}: ${v.then}% → <b>${v.now}%</b> <span class="delta ${v.change >= 0 ? 'up' : 'down'}">${v.change >= 0 ? '+' : ''}${v.change}</span></p>`).join('')}` : `<p class="muted sm">Improvement since the first check-up appears once ${esc(c.name)} has done the check-up.</p>`}</section>
    <section class="card"><h3>⭐ Strengths</h3>${strengths.length ? `<ul class="prio">${strengths.map(t => `<li class="s-${t.subject}"><span class="sdot"></span><div><b>${t.title}</b><p>${st.L.stage(c, t.id).label} · mastery ${Math.round(m(t.id).p * 100)}% · confidence ${st.L.confidence(c, t.id).label}</p></div></li>`).join('')}</ul>` : '<p class="muted">Appears after some practice.</p>'}
      <h3>⚠️ Weaknesses</h3>${weaknesses.length ? `<ul class="prio">${weaknesses.map(t => `<li class="s-${t.subject}"><span class="sdot"></span><div><b>${t.title}</b><p>${st.L.stage(c, t.id).label} · mastery ${Math.round(m(t.id).p * 100)}%</p></div><button class="btn sm" data-sethw="${t.id}">Set homework</button></li>`).join('')}</ul>` : '<p class="muted">No weak topics found so far.</p>'}</section>
  </div>
  ${levelCard(c)}
${helpCard(c)}
  <section class="card"><h3>🧩 Knowledge gaps: what ${esc(c.name)} doesn't understand yet</h3><p class="muted sm">Pinpointed to the individual skill. "Root cause" means an earlier topic needs fixing first, and KitePrep teaches that one before the topic that depends on it.</p>
    ${gaps.length ? `<div class="scrollx"><table class="ptable"><thead><tr><th>Topic</th><th>Skill</th><th class="num">Mastery</th><th class="num">Answered</th><th>Root cause</th><th></th></tr></thead><tbody>${gaps.map(g => `<tr class="s-${g.subject}"><td><span class="sdot"></span> ${TOPICS[g.topic].title}</td><td>${g.name ? esc(g.name) : '<span class="muted">whole topic</span>'}</td><td class="num">${bar(g.p * 100)} ${Math.round(g.p * 100)}%</td><td class="num">${g.n}</td><td>${g.root ? `Needs <b>${TOPICS[g.root].title}</b> first` : '—'}</td><td><button class="btn sm" data-sethw="${g.root || g.topic}">Set homework</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No knowledge gaps detected in practised topics. 🎉</p>'}</section>
  <div class="ins-grid">
    <section class="card"><h3>🔧 Misconceptions spotted</h3><p class="muted sm">Patterns in wrong answers that show <i>why</i> a question was missed.</p>${mis.length ? `<ul class="prio">${mis.slice(0, 6).map(x => `<li class="s-${TOPICS[x.topic].subject}"><span class="sdot"></span><div><b>${esc(x.label)}</b><p>${TOPICS[x.topic].title} · ${x.count} time${x.count > 1 ? 's' : ''} · last ${rel(x.last)}</p></div><span class="chip ${x.fixed ? 'c-good' : 'c-warn'}">${x.fixed ? 'Fix lesson done' : 'Fix scheduled'}</span></li>`).join('')}</ul>` : '<p class="muted">None in the last 30 days.</p>'}</section>
    <section class="card"><h3>🧠 Learning profile</h3>
      <p${tip(X.pace(c), 'profile/-/pace', c.id)}><b>Pace:</b> ${esc(pace.label)}<br><span class="muted sm">${esc(pace.advice)}</span></p>
      <p><b>Speed:</b> ${pace.speedLabel}${pace.speedRatio ? ` (${Math.round(pace.speedRatio * 100)}% of the target time per question)` : ''}</p>
      <p><b>Routine:</b> ${pace.activeDays} active day${pace.activeDays === 1 ? '' : 's'} in the last 2 weeks · about ${pace.perActiveDay} questions per session day${pace.best ? ` · most accurate in the <b>${pace.best.when.toLowerCase()}</b> (${pace.best.acc}%)` : ''}</p>
      <p${tip(X.independence(c), 'profile/-/independence', c.id)}><b>Independence:</b> ${ind ? `uses hints on ${ind.hintRate}% of questions (${ind.earlier}% → ${ind.recent}% recently${ind.recent < ind.earlier ? ', becoming more independent' : ''})` : 'appears after some practice'}</p>
      <p${tip(X.calibration(c), 'profile/-/calibration', c.id)}><b>Confidence:</b> ${cal ? `when “very sure”, wrong ${cal.overconfident}% of the time${cal.overconfident > 25 ? ' (a little over-confident: slowing down to check would help)' : ''}; when “not sure”, right ${cal.underconfident}% of the time${cal.underconfident > 50 ? ' (knows more than they think: praise helps!)' : ''}` : 'confidence ratings from check-ups and mastery checks will appear here'}</p></section>
  </div>
  <div class="ins-grid">
    <section class="card"><h3>➡️ What KitePrep will do next</h3><ul class="prio">${recs.map(x => `<li class="${x.topic ? 's-' + TOPICS[x.topic].subject : ''}"><span class="sdot"></span><div><b>${x.icon} ${x.verb}${x.title ? ': ' + esc(x.title) : ''}</b><p>${esc(x.reason)}</p></div></li>`).join('')}</ul></section>
    <section class="card"><h3>🧭 Check-up results</h3>${diag ? pr.subjects.map(s => { const d = diag.subjects[s]; return `<p class="sm"><b>${SUBJECTS[s].name}:</b> ${d?.done ? `${d.score}% · ${d.strengths.length} strong, ${d.partial.length} partly known, ${d.gaps.length} gaps${d.placement ? ` · <span class="tipu"${tip(`<b>Placement against the Year ${c.year} standard</b><br>Each topic's first question is at the ${st.L.levelName(st.L.expectedLevel(c))}. Right → the next is harder; wrong → the next is easier. A topic is <b>below</b> if only the easier question was right.`)}>${d.placement.at + d.placement.above} at/above year level, ${d.placement.below} below</span>` : ''}` : '<span class="muted">not done yet</span>'}</p>`; }).join('') + `<p class="muted sm">Started ${date(diag.at)}${diag.done ? '' : ' · unfinished parts are on the learning path'}</p>` : `<p class="muted">${esc(c.name)} hasn't done the check-up yet. It's the first step on the learning path.</p>`}
      <h3>📅 Activity & homework</h3>${activityChart(days)}<p class="sm">Homework handed in on time: <b>${onTime}/${hwAll.length}</b></p></section>
  </div>`;
  $$('[data-sethw]', T).forEach(b => b.onclick = () => homeworkModal(c, [b.dataset.sethw]));
  const ab = $('[data-ai]', T); if (ab) ab.onclick = async () => { ab.disabled = true; ab.textContent = 'Writing…'; try { const res = await st.aiInsights(c, 'report'); $('[data-aitext]', T).innerHTML = aiHtml(res); ab.textContent = 'Refresh'; } catch (e) { toast(e.message, 'bad'); ab.textContent = 'Try again'; } ab.disabled = false; };
}
function levelCard(c) {
  const E = st.L.expectedLevel(c); const below = st.L.belowList(c); const pr = st.profile(c);
  const ts = pr.subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)); const placed = ts.filter(t => st.L.placement(c, t.id));
  return `<section class="card"><h3>🎒 Year ${c.year} standard</h3><p class="muted sm">${esc(c.name)} is taught and tested at the <b>${st.L.levelName(E)}</b> and above. Topics the check-up found below that level start one level lower, and the plan brings them up to the year standard and beyond.</p>
    ${!placed.length ? `<p class="muted">The check-up will show where each topic sits against the Year ${c.year} standard.</p>` : below.length ? `<p><b>${ts.length - below.length} of ${ts.length}</b> topics at or above the Year ${c.year} standard. <b>Catching up (${below.length}):</b></p><ul class="prio">${below.map(id => { const wl = st.L.workingLevel(c, id); return `<li class="s-${TOPICS[id].subject}"><span class="sdot"></span><div><b>${TOPICS[id].title}</b><p>Practising at ${st.L.levelName(st.L.minLevel(c, id))}${wl ? `, reliable at ${st.L.LEVELS[wl].short}` : ''}. Steps up after 70%+ on the last 6 questions at the higher level.</p></div></li>`; }).join('')}</ul>` : `<p class="good">✓ Every placed topic is at or above the Year ${c.year} standard. Practice now pushes beyond it.</p>`}</section>`;
}
function aiHtml(a) { return `${(a.summary || '').split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}${a.actions?.length ? `<h4>Suggested actions for home</h4><ul class="ticks sm">${a.actions.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p class="muted sm">Written by AI from ${a.at ? 'the data on ' + date(a.at) : 'the latest data'}. Check it against the figures on this page.</p>`; }


/* ---------- monthly reports ---------- */
async function reportsTab(T, c) {
  T.innerHTML = '<div class="card"><p class="muted">Loading reports…</p></div>';
  let server = { reports: [], email: false }; try { server = await st.listReports(c); } catch (e) { /* offline: build in the browser */ }
  const saved = Object.fromEntries((server.reports || []).map(r => [r.month, r]));
  const months = [...new Set([...R.reportMonths(c), ...Object.keys(saved)])].sort().reverse();
  const params = new URLSearchParams(location.hash.split('?')[1] || ''); let key = params.get('m') || (months.includes(R.prevMonthKey()) ? R.prevMonthKey() : months[0]);
  const show = async () => {
    const sv = saved[key]; let rep = sv?.report; if (!rep || rep.partial) rep = R.buildMonthlyReport(c, key);
    const f = st.family(); const email = f.email || st.me()?.email;
    T.innerHTML = `<section class="card"><div class="row-between"><div><h3>📬 Monthly reports</h3><p class="muted sm">A summary of each month: what went well, areas to work on, and the focus for next month. On the 1st of every month it's also emailed to <b>${esc(email)}</b>.</p></div>
      <label class="chk"><input type="checkbox" data-emailon ${st.emailReportsOn() ? 'checked' : ''}> Email me monthly reports</label></div>
      <div class="chips months">${months.map(m => `<a class="chip ${m === key ? 'c-prog on' : 'c-new'}" href="#/parent/child/${c.id}/reports?m=${m}">${R.monthName(m)}${m === R.monthKey() ? ' (so far)' : ''}</a>`).join('')}</div></section>
    <div class="reportframe">${R.renderReportHTML(rep, { parentName: f.parentName })}</div>
    <section class="card"><div class="cta"><button class="btn primary" data-send>✉️ Email this report to me</button>${st.serverMode() ? '<button class="btn" data-rebuild>Refresh report</button>' : ''}<span class="muted sm" data-status>${sv?.emailedAt ? `Emailed ${date(sv.emailedAt, { day: 'numeric', month: 'short', year: 'numeric' })}` : sv?.emailStatus && sv.emailStatus !== 'sent' ? `Not emailed: ${sv.emailStatus === 'not-configured' ? 'email sending isn\'t set up on the server yet' : sv.emailStatus === 'opted-out' ? 'monthly emails are switched off' : esc(sv.emailStatus)}` : ''}</span></div>
      <p class="muted sm">${rep.partial ? 'This month is still in progress: the full report arrives on the 1st. ' : ''}Figures are estimates from ${esc(c.name)}'s answers.</p></section>`;
    $('[data-emailon]', T).onchange = async e => { try { await st.setEmailReports(e.target.checked); toast(e.target.checked ? '📬 Monthly report emails on' : 'Monthly report emails off'); } catch (x) { toast(x.message, 'bad'); } };
    $('[data-send]', T).onclick = async e => {
      if (!st.serverMode()) return toast(`In this preview emails aren't sent. On the live site this report goes to ${esc(email)}, exactly as shown here.`);
      e.target.disabled = true; e.target.textContent = 'Sending…';
      try { const out = await st.emailReport(c, key); toast(out.sent ? `✉️ Sent to ${esc(out.to)}` : out.reason === 'not-configured' ? 'Email sending isn\'t set up on the server yet (see docs/DEPLOY.md). The report is saved here.' : 'Couldn\'t send: ' + esc(out.reason), out.sent ? 'gold' : 'bad'); }
      catch (x) { toast(x.message, 'bad'); } e.target.disabled = false; e.target.textContent = '✉️ Email this report to me';
    };
    const rb = $('[data-rebuild]', T); if (rb) rb.onclick = async () => { rb.disabled = true; try { const rep2 = await st.generateReport(c, key); saved[key] = { ...(saved[key] || {}), report: rep2 }; toast('Report refreshed'); show(); } catch (x) { toast(x.message, 'bad'); rb.disabled = false; } };
  };
  show();
}

/* ---------- study plan ---------- */
const PKIND = { stretch: '🚀 Stretch', learn: '🎬 Learn', practice: '💪 Practise', check: '🏅 Mastery check', review: '🔁 Review', timed: '⏱ Timed', mock: '📝 Mock exam', writing: '✍️ Writing' };
function planTab(T, c, pr) {
  const plan = st.refreshPlan(c); const s = plan.settings; const today = st.L.dayKey(); const wk = plan.weeks[0]; const ai = c.ai?.plan; const aiOn = st.serverMode() && st.serverInfo()?.ai;
  const item = it => `<div class="pitem ${it.topic ? 's-' + TOPICS[it.topic].subject : ''}">${PKIND[it.kind] || it.kind}${it.topic ? `: ${TOPICS[it.topic].title}` : ''} <small class="muted">${it.mins}m</small></div>`;
  const dayCard = d => `<div class="pday ${d.date === today ? 'today' : ''}"><h4>${new Date(d.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</h4>${d.items.length ? d.items.map(item).join('') : '<small class="muted">Rest</small>'}</div>`;
  T.innerHTML = `<section class="card"><h3>⚙️ Plan settings</h3><form class="form" data-ps><div class="row3">
      <label>Exam date (optional)<input type="date" name="examDate" value="${esc(c.planSettings?.examDate || '')}" min="${today}"></label>
      ${st.L.scaleFor(c).key === 'sats' ? `<label>Target scaled score<input type="number" name="target" min="90" max="120" value="${s.target}"><small class="muted">100 meets the expected standard; 110 or more is a high score.</small></label>` : `<label>Target score<input type="number" name="target" min="90" max="141" value="${s.target}"><small class="muted">Typical selective threshold is about 111 to 121. Check your school's.</small></label>`}
      <label>Days a week<select name="daysPerWeek">${[3, 4, 5, 6, 7].map(n => `<option ${+s.daysPerWeek === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Lesson time a day<select name="minsPerDay">${[30, 35, 40, 45].map(n => `<option value="${n}" ${+s.minsPerDay === n ? 'selected' : ''}>${n} min + 15 min revision</option>`).join('')}</select></label></div>
      <p class="muted sm">${st.L.scaleFor(c).key === 'sats' ? `🎯 The goal is to reach the <b>expected standard (100)</b> or above in the KS2 SATs in May, and a high score (110+) where possible.` : '🎯 The goal is to be <b>11+ ready by the end of Year 5</b>, whatever year your child starts in.'} Each day is 30–45 minutes of lessons, an optional break, then 15 minutes of revision of that day's work. ${c.planSettings?.examDate ? '' : 'Add the exam date if you know it: the plan will finish by whichever comes first.'}</p>
      <div class="cta"><button class="btn primary">Save & rebuild plan</button><span class="muted sm">The plan also rebuilds itself every few days from ${esc(c.name)}'s latest results.</span></div></form></section>
  ${!c.planSettings?.examDate && st.L.scaleFor(c).key !== 'sats' ? `<div class="banner"><div>No exam date set, so this plan assumes <b>16 weeks</b>. Add the date above for an exact plan.</div></div>` : ''}
  <section class="card"><div class="row-between"><h3>🗓️ ${plan.stats.weeks}-week plan: ${st.L.scaleFor(c).exam} ready by ${new Date(plan.examDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}${plan.goal === 'end of Year 5' ? ' (end of Year 5)' : ''}</h3><span class="muted sm">Updated ${rel(plan.created)}</span></div>
    <div class="kpis"><div${tip(X.planStat('topics', plan), 'plan', c.id)}><b>${plan.stats.topicsToMaster}</b><small>Topics to master</small></div><div${tip(X.planStat('mastered', plan), 'plan', c.id)}><b>${plan.stats.alreadyMastered}</b><small>Already mastered</small></div><div${tip(X.planStat('sessions', plan), 'plan', c.id)}><b>${plan.stats.sessionsPerWeek}</b><small>Sessions a week</small></div><div${tip(X.planStat('mocks', plan), 'plan', c.id)}><b>${plan.weeks.filter(w => w.mock).length}</b><small>Mocks planned</small></div></div>
    ${plan.catchUp?.length ? `<p class="sm">🎒 <b>Catch-up first:</b> ${plan.catchUp.map(id => TOPICS[id].title).join(', ')}. These are brought up to the Year ${c.year} standard before the rest of the plan.</p>` : ''}
    ${plan.stats.fits ? '<p class="good sm">✓ Everything fits before the exam at this pace.</p>' : `<p class="bad sm">⚠ At this pace about ${plan.stats.unscheduledSessions} practice sessions won't fit before the exam. Add a day a week or 15 more minutes a day.</p>`}
    <div class="plan-phases">${plan.phases.map(p => `<div class="phase ${p.key}"><b>${p.label}</b><small>${date(p.from)} – ${date(p.to)} · ${p.weeks} wk</small><small>${p.goal}</small></div>`).join('')}</div></section>
  <section class="card ai-box"><div class="row-between"><h3>🤖 ${aiOn ? 'AI planner: why this plan' : 'How the planner works'}</h3>${aiOn ? `<button class="btn sm" data-ai>${ai ? 'Refresh' : 'Explain this plan'}</button>` : ''}</div>
    <div class="ai-text" data-aitext>${ai ? aiHtml(ai) : `<p>The planner starts with knowledge gaps, teaching the building-block topics first. It then turns "improving" topics into "confident" ones and books mastery checks. In the last weeks it switches to timed practice and mocks in the ${esc(pr.name)} format, with spaced reviews so mastered topics aren't forgotten. Subjects are mixed within each day, which helps long-term memory.</p>`}</div></section>
  <section class="card"><h3>This week · ${wk ? PHASES_LABEL(wk.phase) : ''}</h3><div class="weekgrid">${(wk?.sessions || []).map(dayCard).join('') || '<p class="muted">No sessions this week.</p>'}</div></section>
  <section class="card weeks"><h3>Coming up</h3>${plan.weeks.slice(1, 13).map(w => `<details><summary>Week ${w.n} · ${date(w.start)} · ${PHASES_LABEL(w.phase)}${w.mock ? ' · 📝 mock' : ''}</summary><p class="muted sm">${w.focus.length ? 'Focus: ' + w.focus.map(id => TOPICS[id].title).join(', ') : 'Reviews and exam practice'}</p><div class="weekgrid">${w.sessions.map(dayCard).join('')}</div></details>`).join('')}${plan.weeks.length > 13 ? `<p class="muted sm">…and ${plan.weeks.length - 13} more weeks, planned in detail as they get closer.</p>` : ''}</section>`;
  $('[data-ps]', T).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); st.savePlanSettings(c, { examDate: d.get('examDate') || null, target: Math.max(90, Math.min(141, +d.get('target') || 111)), daysPerWeek: +d.get('daysPerWeek'), minsPerDay: +d.get('minsPerDay') }); c.today = null; st.persist(); toast('🗓️ Plan rebuilt'); planTab(T, c, pr); };
  const ab = $('[data-ai]', T); if (ab) ab.onclick = async () => { ab.disabled = true; ab.textContent = 'Thinking…'; try { const res = await st.aiInsights(c, 'plan'); $('[data-aitext]', T).innerHTML = aiHtml(res); ab.textContent = 'Refresh'; } catch (e) { toast(e.message, 'bad'); ab.textContent = 'Try again'; } ab.disabled = false; };
}
const PHASES_LABEL = k => (st.L.PHASES[k] || {}).label || k;

// The pages parents use most are always visible; the rest sit under "More".
const MAIN_TABS = ['insights', 'plan', 'homework', 'mocks', 'ks2', 'reports', 'trial'];
export function childReport(root, id, tab = 'insights') {
  const c = st.child(id); if (!c) return go('#/parent');
  const pr = st.profile(c); if (tab === 'overview') tab = 'insights'; c.today = c.today; const tabs = [['insights', 'Insights'], ['reports', 'Monthly reports'], ['plan', 'Study plan'], ['syllabus', 'Syllabus & topics'], ['compare', 'Compare'], ['homework', 'Homework'], ['mocks', 'Tests & mocks'], ['ks2', 'KS2 check'], ['rewards', 'Rewards'], ['certificates', 'Certificates'], ['trial', 'Readiness report'], ['reading', 'Reading'], ['dates', 'Key dates'], ['boards', 'Whiteboards'], ['settings', 'Settings']];
  root.innerHTML = `${nav('')}<p class="crumb"><a class="link" href="#/parent">← Family</a></p>
  <section class="topic-h"><div class="hello-l"><span class="kav">${c.avatar}</span><div><p class="yearline"><span class="yearchip"${tip(X.yearGroup(c), 'year', c.id)}>🎒 Year ${c.year}${st.ageOf(c.dob) ? ` · age ${st.ageOf(c.dob)}` : ''}</span><span class="eyebrow">${esc(pr.name)}</span></p><h1>${esc(c.name)}'s report</h1><p class="muted sm">${c.schools.length ? 'Target schools: ' + c.schools.map(esc).join(', ') : 'No schools chosen yet: following the All-Rounder plan'}</p></div></div><span${tip(X.readiness(c), 'readiness', c.id)}>${ring(st.readiness(c), { size: 84 })}</span></section>
  <div class="tabs" role="tablist">${tabs.filter(([k]) => MAIN_TABS.includes(k) || k === tab).map(([k, l]) => `<a role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" href="#/parent/child/${id}/${k}">${l}</a>`).join('')}<label class="more-tabs"><span class="sr-only">More</span><select data-moretab aria-label="More pages"><option value="">More ▾</option>${tabs.filter(([k]) => !MAIN_TABS.includes(k) && k !== tab).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label></div><div data-tab></div>`;
  $('[data-moretab]', root).onchange = e => { if (e.target.value) go(`#/parent/child/${id}/${e.target.value}`); };
  const T = $('[data-tab]', root); (({ insights, reports: reportsTab, plan: planTab, syllabus, compare, homework, mocks, ks2: ks2Tab, rewards, certificates, settings, boards: parentBoards, trial: trialTab, reading: parentReading, dates: datesTab })[tab] || insights)(T, c, pr);
}
function overview(T, c, pr) {
  const days = st.activity(c, 14); const weak = st.weakest(c, 4); const strong = pr.subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)).map(t => ({ t, x: st.topicStats(c, t.id) })).filter(o => o.x.answered).sort((a, b) => b.x.perf - a.x.perf).slice(0, 3);
  const tot = c.log.length, ok = c.log.filter(l => l.c).length; const co = st.cohortOverall(c);
  T.innerHTML = `<div class="kpis"><div><b>${tot}</b><small>Questions answered</small></div><div><b>${tot ? Math.round(ok / tot * 100) : 0}%</b><small>Overall accuracy</small></div><div><b>${c.streak}🔥</b><small>Day streak</small></div><div><b>${co ? co.pct + 'th' : '—'}</b><small>Cohort percentile</small></div></div>
  <div class="two"><section class="card"><h3>Activity — last 14 days</h3>${activityChart(days)}</section>
  <section class="card"><h3>Subjects</h3>${pr.subjects.map(s => { const sm = st.subjectSummary(c, s); return `<div class="subline s-${s}"><b>${SUBJECTS[s].icon} ${SUBJECTS[s].name}</b><span class="muted sm">${sm.complete}/${sm.total} topics complete · ${sm.acc}% accuracy · weight ${pr.weights[s]}%</span>${bar(sm.complete / sm.total * 100)}</div>`; }).join('')}</section></div>
  <div class="two"><section class="card"><h3>⚠️ Focus next</h3><ul class="prio">${weak.map(w => `<li class="s-${w.t.subject}"><span class="sdot"></span><div><b>${w.t.title}</b> ${subjTag(w.t.subject)}<p>${w.st.answered ? `${w.st.acc}% accuracy, ${w.st.avgTime}s per question (target ${w.st.target}s).` : 'Not started yet.'}</p></div><button class="btn sm" data-sethw="${w.t.id}">Set as homework</button></li>`).join('')}</ul></section>
  <section class="card"><h3>⭐ Strengths</h3>${strong.length ? `<ul class="prio">${strong.map(o => `<li class="s-${o.t.subject}"><span class="sdot"></span><div><b>${o.t.title}</b><p>${o.x.acc}% accuracy · ${o.x.speed}</p></div></li>`).join('')}</ul>` : '<p class="muted">Strengths appear after a few sessions.</p>'}
  <h3>📋 Teacher's comment</h3><p class="comment">${comment(c, pr, weak, strong)}</p></section></div>`;
  $$('[data-sethw]', T).forEach(b => b.onclick = () => homeworkModal(c, [b.dataset.sethw]));
}
function comment(c, pr, weak, strong) {
  const tot = c.log.length; if (!tot) return `${esc(c.name)} hasn't started yet. A first lesson takes about 15 minutes.`;
  const acc = Math.round(c.log.filter(l => l.c).length / tot * 100);
  return `${esc(c.name)} has answered ${tot} questions with ${acc}% accuracy${c.streak > 2 ? ` and is on a ${c.streak}-day streak` : ''}. ${strong[0] ? `${strong[0].t.title} is a real strength.` : ''} The next step is ${weak.map(w => w.t.title).slice(0, 2).join(' and ')}: short daily practice there will lift ${pr.subjects.length > 2 ? 'the overall' : 'their'} score the fastest.`;
}
function syllabus(T, c, pr) {
  T.innerHTML = `<p class="muted">Every syllabus topic. <b>Stage</b> follows the learning journey: knowledge gap → improving → confident → mastered. A tick means the topic was mastered by passing a no-hints mastery check. <b>Mastery</b> is the model's estimate that your child has learned the topic. <b>Speed</b> compares average time per question with the exam pace target. <b>Performance</b> combines accuracy (75%) and speed (25%).</p>
  ${Object.keys(SYLLABUS).map(s => `<section class="card s-${s}"><h3>${SUBJECTS[s].icon} ${SUBJECTS[s].name} ${pr.subjects.includes(s) ? '' : '<span class="chip c-new">Not in target exam</span>'}</h3><div class="scrollx"><table class="ptable"><thead><tr><th></th><th>Topic</th><th>Stage</th><th class="num">Mastery</th><th class="num">Answered</th><th class="num">Accuracy</th><th class="num">Speed</th><th class="num">Performance</th><th>Completed</th></tr></thead><tbody>
  ${SYLLABUS[s].filter(t => !t.writing).map(t => { const x = st.topicStats(c, t.id); return `<tr><td>${tick(x.complete)}</td><td><b>${t.title}</b><small class="d muted">${t.strand}</small></td><td><span class="chip ${x.stage.chip}">${x.stage.label}</span></td><td class="num">${x.answered ? bar(x.mastery) + ' ' + x.mastery + '%' : '—'}</td><td class="num">${x.answered}</td><td class="num">${x.answered ? x.acc + '%' : '—'}</td><td class="num">${x.answered ? `${x.avgTime}s ${speedChip(x)}` : '—'}</td><td class="num">${x.answered ? bar(x.perf) + ' ' + x.perf : '—'}</td><td>${x.doneAt ? date(x.doneAt) : '—'}</td></tr>`; }).join('')}
  </tbody></table></div></section>`).join('')}`;
}
function compare(T, c, pr) {
  const co = st.cohortOverall(c); const rows = pr.subjects.flatMap(s => SYLLABUS[s].filter(t => !t.writing)).map(t => ({ t, x: st.topicStats(c, t.id), k: st.cohort(c, t.id) }));
  T.innerHTML = `<section class="card"><h3>How ${esc(c.name)} compares</h3><p class="muted">Compared with KitePrep pupils in <b>Year ${c.year}</b> preparing for <b>${esc(pr.name)}</b>. All comparison data is anonymous. No child's name or school is ever shown to other families.</p>${cohortNote(c)}
  ${co ? `<div class="vd"><span${tip(X.overallPercentile(c), 'percentile', c.id)}>${ring(co.pct, { size: 96, label: co.pct + 'th' })}</span><div><b class="big">${co.pct >= 90 ? 'Top 10%' : co.pct >= 75 ? 'Above average' : co.pct >= 40 ? 'In line with peers' : 'Below average so far'}</b><p class="muted">Average percentile across practised topics, from about ${co.size.toLocaleString()} pupils in this cohort. Estimated standardised score: <b>${st.stdScore(co.pct)}</b>.</p>${percentileBar(co.pct)}</div></div>` : '<p>Comparisons appear once a few questions have been answered.</p>'}</section>
  <section class="card"><h3>Topic-by-topic comparison</h3><div class="scrollx"><table class="ptable"><thead><tr><th>Topic</th><th class="num">${esc(c.name)} accuracy</th><th class="num">Cohort average</th><th class="num">${esc(c.name)} speed</th><th class="num">Cohort speed</th><th class="num">Percentile</th><th>Band</th></tr></thead><tbody>
  ${rows.map(({ t, x, k }) => `<tr class="s-${t.subject}"><td><span class="sdot"></span> ${t.title}</td><td class="num">${x.answered ? x.acc + '%' : '—'}</td><td class="num">${k.mean == null ? '—' : k.mean + '%'}</td><td class="num">${x.answered ? x.avgTime + 's' : '—'}</td><td class="num">${k.time == null ? '—' : k.time + 's'}</td><td class="num"><b>${k.pct ?? '—'}</b></td><td>${x.answered ? `<span class="chip ${k.pct >= 75 ? 'c-good' : k.pct >= 40 ? 'c-prog' : 'c-warn'}">${k.band}</span>` : '—'}</td></tr>`).join('')}
  </tbody></table></div><p class="muted sm">Cohort figures update as more pupils in the same year group and exam complete each topic. Percentiles are only shown once your child has answered questions in that topic and, on the live service, once at least 20 real pupils in the same cohort have done it. We never show made-up comparisons.</p></section>`;
}
function cohortNote(c) {
  if (!st.serverMode()) return '<p class="chip c-new">Demo data: comparisons are modelled in this preview.</p>';
  const src = st.cohortSource(c);
  return src.live ? `<p class="chip c-good">Live data: ${src.liveTopics} topic${src.liveTopics > 1 ? 's' : ''} compared with real pupils (${src.size.toLocaleString()} in this cohort).</p>`
    : `<p class="chip c-warn">This cohort has ${src.size} pupil${src.size === 1 ? '' : 's'} so far. Live comparisons start at ${src.min} per topic; until then figures are estimated.</p>`;
}
const percentileBar = p => `<div class="pctbar" aria-label="Percentile ${p}"><div class="pz"><span>Below</span><span>Average</span><span>Above</span><span>Top 10%</span></div><div class="ptrack"><i style="left:${p}%"></i></div></div>`;

function homework(T, c) {
  const all = c.homework.slice().sort((a, b) => b.setAt - a.setAt);
  const onTime = all.filter(h => st.hwStatus(h) === 'On time').length, late = all.filter(h => ['Late', 'Overdue'].includes(st.hwStatus(h))).length;
  T.innerHTML = `<div class="kpis"><div><b>${all.filter(h => h.status !== 'done').length}</b><small>Open</small></div><div><b>${onTime}</b><small>On time</small></div><div><b class="${late ? 'bad' : ''}">${late}</b><small>Late / overdue</small></div><div><b>${all.filter(h => h.withinTime).length}</b><small>Within time limit</small></div></div>
  <section class="card"><div class="row-between"><h3>Homework</h3><button class="btn primary sm" data-new>+ Set homework</button></div><p class="muted sm">KitePrep automatically sets 2 homeworks at a time based on the weakest topics. You can add your own with a deadline and a time limit.</p>
  <div class="scrollx"><table class="ptable"><thead><tr><th>Homework</th><th>Set by</th><th>Due</th><th class="num">Limit</th><th>Status</th><th class="num">Result</th></tr></thead><tbody>${all.map(h => { const s = st.hwStatus(h); return `<tr class="clickrow" data-hwrow="${h.id}" tabindex="0" role="button"><td><b>${esc(h.title)}</b><small class="d muted">${h.topics.map(t => TOPICS[t].title).join(', ')}</small></td><td>${h.setBy === 'parent' ? 'You' : 'KitePrep'}</td><td>${date(h.due, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td class="num">${h.mins} min</td><td><span class="chip ${s === 'On time' ? 'c-good' : s === 'Due' ? 'c-due' : 'c-bad'}">${s}</span></td><td class="num">${h.status === 'done' ? `${h.score}/${h.total} · ${Math.round(h.seconds / 60)}m${h.withinTime ? '' : ' ⏰'}` : '—'}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  $('[data-new]', T).onclick = () => homeworkModal(c, []);
  const openHw = id => { const h = c.homework.find(x => x.id === id); if (h) modal(`<h2>${esc(h.title)}</h2>${homeworkDetailHTML(c, h, { parent: true })}`, { wide: true }); };
  $$('[data-hwrow]', T).forEach(r => { r.onclick = () => openHw(r.dataset.hwrow); r.onkeydown = e => { if (e.key === 'Enter') openHw(r.dataset.hwrow); }; });
}
export function homeworkModal(c, preset) {
  const pr = st.profile(c);
  const m = modal(`<h2>Set homework for ${esc(c.name)}</h2><form class="form" data-f><label>Title<input name="title" required value="${preset.length ? esc(TOPICS[preset[0]].title) : ''}" placeholder="e.g. Fractions practice"></label>
    <fieldset><legend>Topics</legend><div class="topicpick">${pr.subjects.map(s => `<div><b class="s-${s}">${SUBJECTS[s].name}</b>${SYLLABUS[s].filter(t => !t.writing).map(t => `<label class="chk"><input type="checkbox" name="t" value="${t.id}" ${preset.includes(t.id) ? 'checked' : ''}> ${t.title}</label>`).join('')}</div>`).join('')}</div></fieldset>
    <div class="row3"><label>Questions<select name="n">${[5, 10, 15, 20].map(n => `<option ${n === 10 ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Due in<select name="due">${[1, 2, 3, 5, 7].map(n => `<option value="${n}" ${n === 3 ? 'selected' : ''}>${n} day${n > 1 ? 's' : ''} (7pm)</option>`).join('')}</select></label><label>Time limit<select name="mins">${[10, 15, 20, 30, 45].map(n => `<option ${n === 20 ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label>Note for ${esc(c.name)} (optional)<input name="note" maxlength="140"></label><p class="err" hidden></p><button class="btn primary">Set homework</button></form>`, { wide: true });
  const f = m.el.querySelector('[data-f]');
  f.onsubmit = e => { e.preventDefault(); const d = new FormData(f); const topics = d.getAll('t'); if (!topics.length) { const p = f.querySelector('.err'); p.hidden = false; p.textContent = 'Pick at least one topic.'; return; }
    st.setHomework(c, { title: d.get('title'), topics, n: +d.get('n'), dueDays: +d.get('due'), mins: +d.get('mins'), note: d.get('note'), setBy: 'parent' }); m.close(); toast(`📒 Homework set for ${esc(c.name)}`); go(`#/parent/child/${c.id}/homework`); };
}
/* KS2 SATs standard check: start it in the studio for this child, and see their saved KS2 reports. */
function ks2Tab(T, c) {
  T.innerHTML = `${ks2Card(c)}<section class="card"><h3>${esc(c.name)}’s KS2 checks</h3><div data-ks2list></div></section>`;
  mountKs2Reports($('[data-ks2list]', T), c);
}
/** Weekly tests: when the next test and mock are, scores over time, and what the last test found. */
function testsCard(c) {
  const all = (c.plan?.weeks || []).flatMap(w => w.sessions.map(s => ({ ...s, phase: w.phase }))); const today = SCH.ymd(Date.now());
  const next = kind => all.find(s => s.date >= today && s.items.some(i => i.kind === kind));
  const nt = next('weekly'), nm = next('mock'); const when = k => SCH.parseDay(k).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const tests = (c.tests || []).filter(x => x.kind === 'weekly'); const last = tests.at(-1); const sum = last ? PT.testSummary(last) : null; const prev = tests.at(-2);
  const name = id => esc(TOPICS[id]?.title || id); const recent = tests.slice(-12);
  return `<section class="card"><h3>📋 Weekly tests and monthly mocks</h3>
    <p class="muted sm">Every week ends with a ${PT.WEEKLY.minutes}-minute test of ${PT.WEEKLY.questions} questions, with no hints: the topics ${esc(c.name)} learned that week, current gaps, and a few strong topics so they don’t slip. Once a month there is a full mock exam instead, usually on the first Saturday. Topics scoring under 60% get extra practice the following week; strong topics are kept sharp with short reviews.</p>
    <div class="atiles">${nt ? `<div class="atile"><b>${when(nt.date)}</b><span>Next weekly test</span></div>` : ''}${nm ? `<div class="atile"><b>${when(nm.date)}</b><span>Next mock exam</span></div>` : ''}${last ? `<div class="atile"><b>${last.pct}%</b><span>Last weekly test</span><small>${prev ? (last.pct > prev.pct ? `▲ up from ${prev.pct}%` : last.pct < prev.pct ? `▼ down from ${prev.pct}%` : 'same as the test before') : 'the first one'}</small></div>` : ''}</div>
    ${recent.length > 1 ? `<div class="cols" role="img" aria-label="Weekly test scores">${recent.map(t => `<span title="${new Date(t.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}: ${t.pct}%"><i style="height:${Math.max(2, t.pct)}%"></i></span>`).join('')}</div><div class="cols-x"><span>${recent.length} tests ago</span><span>latest</span></div>` : ''}
    ${sum ? `<p>${sum.weak.length ? `<b>🔧 Extra practice this week:</b> ${sum.weak.map(x => `${name(x.id)} (${x.k}/${x.n})`).join(', ')}` : '✅ The last test found no weak spots.'}</p>${sum.strong.length ? `<p><b>💪 Strong:</b> ${sum.strong.map(x => name(x.id)).join(', ')}</p>` : ''}` : `<p class="muted">No weekly tests yet${nt ? `: the first is on ${when(nt.date)}` : ''}.</p>`}
    ${tests.length ? `<details><summary>All weekly tests (${tests.length})</summary><table class="ptable"><thead><tr><th>Date</th><th class="num">Score</th><th class="num">%</th><th>Needed practice</th></tr></thead><tbody>${tests.slice().reverse().map(t => `<tr><td>${date(t.at)}</td><td class="num">${t.correct}/${t.n}</td><td class="num">${t.pct}%</td><td>${PT.testSummary(t).weak.map(x => name(x.id)).join(', ') || '—'}</td></tr>`).join('')}</tbody></table></details>` : ''}</section>`;
}
function mocks(T, c) {
  T.innerHTML = `${testsCard(c)}<section class="card"><h3>Mock exam results</h3>${c.mocks.length ? `<div class="scrollx"><table class="ptable"><thead><tr><th>Date</th><th>Exam</th><th class="num">Score</th><th class="num">%</th><th class="num">Est. standardised</th><th class="num">Percentile</th><th class="num">Time</th></tr></thead><tbody>${c.mocks.map(m => `<tr><td>${date(m.date)}</td><td>${esc(m.examName)}</td><td class="num">${m.correct}/${m.total}</td><td class="num">${m.pct}%</td><td class="num"><b>${m.std}</b></td><td class="num">${m.liveCohort ? m.cohortPct : '<span class="muted" title="Shown once enough pupils have sat this mock">–</span>'}</td><td class="num">${Math.round(m.seconds / 60)}m</td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">${esc(c.name)} hasn't taken a mock yet. Mocks unlock in the pupil's "Mock exams" tab.</p>`}
  <p class="muted sm">LO2 target: three consecutive mocks at or above the target score.</p></section>
  ${mtcParentHTML(c)}
  ${c.writing && c.writing.length ? `<section class="card"><h3>✍️ Writing</h3>${c.writing.map(w => `<details class="rv"><summary><b>${esc(w.title)}</b> · ${w.words} words · ${date(w.date)} · ${w.status}</summary><div class="rv-b"><p class="pre">${esc(w.text)}</p></div></details>`).join('')}</section>` : ''}`;
}
function rewards(T, c) {
  const f = st.family(); const goals = f.rewardGoals.filter(g => g.childId === c.id);
  T.innerHTML = `<div class="two"><section class="card"><h3>🎁 Real-world reward goals</h3><p class="muted sm">Link a treat at home to coins earned in KitePrep. ${esc(c.name)} sees the progress bar on their Rewards page.</p>
    ${goals.map(g => `<div class="goal-row"><b>${esc(g.title)}</b>${bar(c.coins / g.coins * 100)}<small>${Math.min(c.coins, g.coins)} / ${g.coins} coins ${c.coins >= g.coins ? '— <b>Unlocked!</b>' : ''}</small></div>`).join('') || '<p class="muted">No goals yet.</p>'}
    <form class="form inline" data-g><input name="title" placeholder="e.g. Trip to the zoo" required><select name="coins">${[500, 1000, 1500, 2500, 5000].map(n => `<option>${n}</option>`).join('')}</select><button class="btn primary sm">Add goal</button></form></section>
  <section class="card"><h3>${H.houseOf(c).emoji} ${H.houseOf(c).name} House</h3><p class="muted sm">${esc(c.name)} has earned <b>${H.myWeek(c).pts}</b> house points this week (${c.housePoints} all-time). Houses race weekly on <b>average points per pupil</b> and start fresh every Monday, with awards for improvement and taking part, so it stays friendly. Lower places are shown as "climbing", never "last".</p>
    <label class="chk"><input type="checkbox" data-race ${H.showRace(c) ? 'checked' : ''}> Show the house race on ${esc(c.name)}'s dashboard</label>
    <h4>💬 How ${esc(c.name)} feels about their house</h4>${(c.houseVoice || []).length ? `<ul class="prio">${c.houseVoice.slice(0, 6).map(v => { const fe = H.FEELINGS.find(x => x[0] === v.mood) || ['', '', '']; return `<li><span style="font-size:1.4rem">${fe[1]}</span><div><b>${fe[2]}</b> <small class="muted">${date(v.d)}</small>${v.tags.length ? `<p>${v.tags.map(esc).join(' · ')}</p>` : ''}${v.note ? `<p>“${esc(v.note)}”</p>` : ''}</div></li>`; }).join('')}</ul>${c.houseVoice.slice(0, 4).some(v => v.mood === 'sad' || v.tags.includes('The race feels unfair')) ? `<p class="misbox">${esc(c.name)} isn't enjoying the house race at the moment. You could talk about it together, or untick the box above to hide the race. Their points still count either way.</p>` : ''}` : `<p class="muted sm">${esc(c.name)} hasn't shared yet. They're asked once a week on their dashboard, and can say more on their house page.</p>`}
    <h3>🏅 Badges (${c.badges.length}/${st.BADGES.length})</h3><div class="badges sm">${st.BADGES.map(b => `<div class="badge ${c.badges.includes(b.id) ? 'got' : ''}"><span>${b.icon}</span><b>${b.name}</b></div>`).join('')}</div><p>🪙 <b>${c.coins}</b> coins · 🏠 <b>${c.housePoints}</b> house points</p></section></div>`;
  const rc = $('[data-race]', T); if (rc) rc.onchange = () => { H.setShowRace(c, rc.checked); toast(rc.checked ? 'House race shown' : 'House race hidden'); };
  $('[data-g]', T).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target); st.addRewardGoal(f, { childId: c.id, title: d.get('title'), coins: +d.get('coins') }); toast('🎁 Goal added'); rewards(T, c); };
}
function certificates(T, c) {
  T.innerHTML = c.certificates.length ? `<div class="certgrid">${c.certificates.map(x => `<button class="certcard m-${(x.medal || '').toLowerCase()}" data-cert="${x.id}"><span class="cm">${{ Gold: '🥇', Silver: '🥈', Bronze: '🥉' }[x.medal] || '🏅'}</span><b>${esc(x.title)}</b><small>${date(x.date)} · ${x.type}</small></button>`).join('')}</div>` : `<div class="card"><p class="muted">No certificates yet.</p></div>`;
  $$('[data-cert]', T).forEach(b => b.onclick = () => showCert(c.certificates.find(x => x.id === b.dataset.cert)));
}
function settings(T, c) {
  T.innerHTML = `<section class="card">${childForm(c)}</section><section class="card danger-zone"><h3>Remove child</h3><p class="muted sm">This deletes ${esc(c.name)}'s progress permanently.</p><button class="btn danger sm" data-del>Remove ${esc(c.name)}</button></section>`;
  bindChildForm(T, c);
  $('[data-del]', T).onclick = () => ask(`This permanently deletes ${c.name}'s progress, homework, rewards and certificates.`, { title: `Remove ${c.name}?`, ok: 'Remove permanently', danger: true }).then(async y => { if (!y) return; try { await st.removeChild(c.id); toast('Removed'); go('#/parent'); } catch (e) { toast(e.message, 'bad'); } });
}

/* ---------- add / edit child ---------- */
function childForm(c) {
  const ex = c ? c.exams : []; const sch = c ? c.schools : [];
  return `<form class="form childform" data-cf><h2>${c ? 'Edit ' + esc(c.name) : 'Add a child'}</h2>
  <div class="row3"><label>First name<input name="name" required value="${c ? esc(c.name) : ''}" maxlength="30"></label><label>Date of birth (optional)<input type="date" name="dob" value="${c && c.dob ? esc(c.dob) : ''}" max="${new Date().toISOString().slice(0, 10)}"><small class="muted" data-dobhint>Sets the year group automatically and moves it up each September.</small></label><label>School year (now)<select name="year">${[2, 3, 4, 5, 6].map(y => `<option value="${y}" ${(c ? c.year : 4) === y ? 'selected' : ''}>Year ${y}</option>`).join('')}</select></label></div>
  <fieldset><legend>Avatar</legend><div class="avpick">${st.AVATARS.map(a => `<label><input type="radio" name="avatar" value="${a}" ${(c ? c.avatar : st.AVATARS[0]) === a ? 'checked' : ''}><span>${a}</span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Target schools</legend><p class="muted sm">Pick the schools you're considering and we'll match each one to its exam. <b>Not sure yet?</b> Leave this empty and your child gets the All-Rounder plan, which prepares them for any 11+.</p>
    <div class="schoolpick">${SCHOOLS.map(s => `<label class="chk"><input type="checkbox" name="school" value="${esc(s.name)}" data-exam="${s.exam}" ${sch.includes(s.name) ? 'checked' : ''}> ${esc(s.name)} <small class="muted">${EXAMS[s.exam].name}</small></label>`).join('')}</div>
    <label>Other school (type its name)<input name="other" placeholder="e.g. St Olave's Grammar School"></label></fieldset>
  <fieldset><legend>Exams to prepare for</legend><div class="exampick">${Object.entries(EXAMS).map(([id, e]) => `<label class="examopt"><input type="checkbox" name="exam" value="${id}" ${ex.includes(id) ? 'checked' : ''}><span><b>${esc(e.name)}</b><small>${esc(e.board)} · ${e.subjects.map(s => SUBJECTS[s].short).join(', ')}</small></span></label>`).join('')}</div><p class="muted sm" data-exhint></p></fieldset>
  <div class="row3"><label>Child PIN (optional, 4 digits)<input name="pin" inputmode="numeric" maxlength="4" pattern="\\d{4}" value="${c ? esc(c.pin) : ''}" placeholder="Stops siblings logging in as each other"></label><label>Daily goal<select name="daily">${[30, 35, 40, 45].map(m => `<option value="${m}" ${(c ? c.dailyMins : 40) === m ? 'selected' : ''}>${m} minutes</option>`).join('')}</select></label></div>
  <fieldset class="setpick"><legend>Where does your child learn?</legend>${Object.entries(SCH.SETTINGS).map(([k, v]) => `<label class="setopt"><input type="radio" name="setting" value="${k}"${(c ? SCH.scheduleOf(c).setting : 'school') === k ? ' checked' : ''}><span class="seti" aria-hidden="true">${v.icon}</span><b>${v.label}</b><small>${v.blurb}</small></label>`).join('')}</fieldset>
  <p class="err" hidden></p><button class="btn primary">${c ? 'Save changes' : 'Create plan'}</button></form>`;
}
function bindChildForm(root, c) {
  const f = $('[data-cf]', root); const hint = $('[data-exhint]', f);
  const sync = () => { const exs = new Set($$('input[name=exam]:checked', f).map(i => i.value)); $$('input[name=school]:checked', f).forEach(i => exs.add(i.dataset.exam)); exs.delete('universal'); const y = +$('select[name=year]', f).value; hint.innerHTML = (exs.size ? `Plan covers: <b>${[...exs].map(e => EXAMS[e].name).join(' + ')}</b>` : '<b>All-Rounder plan</b>: the best preparation when schools aren\'t decided.') + (y === 6 && !exs.has('sats') ? '<br>📘 <b>Year 6?</b> After the 11+ in September, choose <b>KS2 SATs (Year 6)</b> to prepare for the SATs in May.' : exs.has('sats') && exs.size > 1 ? '<br>Tip: while the 11+ is still ahead, the plan uses the 11+ scale. Once it is done, keep only KS2 SATs.' : ''); };
  $('select[name=year]', f).addEventListener('change', () => sync());
  $$('input[name=school]', f).forEach(i => i.onchange = () => { if (i.checked) $(`input[name=exam][value="${i.dataset.exam}"]`, f).checked = true; sync(); });
  $$('input[name=exam]', f).forEach(i => i.onchange = sync); sync();
  const dob = $('input[name=dob]', f); const dsync = () => { const y = st.yearFromDob(dob.value); const h = $('[data-dobhint]', f); if (!dob.value) { h.textContent = 'Sets the year group automatically and moves it up each September.'; return; }
    if (y >= 2 && y <= 6) { $('select[name=year]', f).value = String(y); h.innerHTML = `Age ${st.ageOf(dob.value)} · <b>Year ${y}</b> this school year. Starts at the ${st.L.levelName(y <= 3 ? 1 : y === 4 ? 2 : 3)}, aiming for 11+ ready by the end of Year 5.`; }
    else h.textContent = y < 2 ? `That's Year ${Math.max(0, y)}: KitePrep starts from Year 2.` : `That's Year ${y}: past the usual 11+ age.`; };
  dob.oninput = dsync; if (dob.value) dsync();
  f.onsubmit = e => {
    e.preventDefault(); const d = new FormData(f); const exs = [...new Set(d.getAll('exam'))]; const schools = d.getAll('school'); if (d.get('other')) schools.push(d.get('other').trim());
    const data = { name: d.get('name'), dob: d.get('dob') || null, year: +d.get('year'), avatar: d.get('avatar'), pin: d.get('pin') || '', exams: exs.length ? exs : ['universal'], schools, dailyMins: +d.get('daily'), schedule: { ...(c?.schedule || {}), setting: d.get('setting') === 'home' ? 'home' : 'school' } };
    if (c) { st.updateChild(c.id, data); c.today = null; c.plan = null; toast('Saved ✓'); return go('#/parent/child/' + c.id); }
    const s = st.seatInfo(); if (s.free <= 0) return siblingUpsell(data);
    const k = st.addChild(data); st.updateChild(k.id, { dailyMins: data.dailyMins, schedule: data.schedule }); toast(`🎉 ${esc(k.name)}'s plan is ready`); go(afterAdd(k));
  };
}
/** New families who came from the welcome page go back there to choose a dashboard. */
function afterAdd(k) { let w = null; try { w = sessionStorage.getItem('kp-after-add'); sessionStorage.removeItem('kp-after-add'); } catch (e) { /* ignore */ } return w === 'welcome' ? '#/welcome' : '#/parent/child/' + k.id; }
export function addChildPage(root) { root.innerHTML = `${nav('add')}<section class="card">${childForm(null)}</section>`; bindChildForm(root, null); }
function siblingUpsell(data) {
  const f = st.family(); const p = f.plan; const cyc = p.cycle;
  const fromSolo = p.tier === 'solo';
  const add = fromSolo ? `Move to the <b>Family plan</b> (${st.money(st.PLANS.family[cyc])}/${cyc === 'yearly' ? 'year' : 'month'}, includes 2 children)` : `Add a sibling for <b>${st.money(st.SIBLING[cyc])}/${cyc === 'yearly' ? 'year' : 'month'}</b>`;
  const m = modal(`<h2>Add ${esc(data.name)} to your family</h2><p>Your plan has ${st.seatInfo().seats} child place${st.seatInfo().seats > 1 ? 's' : ''}, and ${st.seatInfo().seats > 1 ? 'they are' : 'it is'} all in use.</p><p>${add}. ${p.status === 'trial' ? 'You won\'t be charged until your free trial ends.' : 'We\'ll charge the difference pro rata today.'}</p><div class="cta"><button class="btn primary" data-yes>Confirm & add ${esc(data.name)}</button><button class="btn" data-no>Cancel</button></div>`);
  m.el.querySelector('[data-no]').onclick = m.close;
  m.el.querySelector('[data-yes]').onclick = async e => {
    if (st.serverMode()) {
      e.target.disabled = true; e.target.textContent = 'Adding a place…';
      try { await st.addSeat(); } catch (x) { e.target.disabled = false; e.target.textContent = `Confirm & add ${data.name}`; return toast(x.message, 'bad'); }
      const k = st.addChild(data); m.close(); toast(`🎉 ${esc(k.name)} added to your family`); return go(afterAdd(k));
    }
    if (fromSolo) p.tier = 'family'; else { if (p.extraSeats >= st.SIBLING.max) { toast('Maximum family size reached', 'bad'); return; } p.extraSeats++; }
    if (p.status !== 'trial') f.invoices.unshift({ id: 'INV-' + (1001 + f.invoices.length), date: Date.now(), amount: fromSolo ? st.PLANS.family[cyc] - st.PLANS.solo[cyc] : st.SIBLING[cyc], desc: fromSolo ? 'Upgrade to Family plan (pro rata)' : `Sibling seat for ${data.name} (pro rata)`, method: p.method ? p.method.label : '—', status: 'Paid' });
    st.persist(); const k = st.addChild(data); m.close(); toast(`🎉 ${esc(k.name)} added to your family`); go(afterAdd(k));
  };
}

/* ---------- billing ---------- */
export async function billing(root, params = new URLSearchParams()) {
  const ck = params.get('checkout');
  if (ck && st.serverMode()) {
    history.replaceState(null, '', '#/parent/billing');
    root.innerHTML = `${nav('billing')}<div class="card"><p>Updating your plan…</p></div>`;
    try { await st.billingSync(ck.startsWith('cs_') ? ck : null); if (ck.startsWith('cs_')) toast('✅ Payment details confirmed. Thank you!', 'gold'); else if (ck === 'cancelled') toast('Checkout cancelled. You have not been charged.'); }
    catch (e) { toast(e.message, 'bad'); }
  }
  const f = st.family(); const p = f.plan; const s = st.seatInfo(); const server = st.serverMode();
  const STATUS = { trial: ['Free trial', 'c-due'], active: ['Active', 'c-good'], cancelling: ['Cancelled — ends ' + (p.cancelAt ? date(p.cancelAt) : ''), 'c-warn'], past_due: ['Payment overdue', 'c-bad'], incomplete: ['Awaiting payment', 'c-warn'], cancelled: ['Ended', 'c-bad'] };
  const cur = st.quote(p.tier, p.cycle, p.extraSeats, p.addOns);
  root.innerHTML = `${nav('billing')}<div class="page-h"><p class="eyebrow">Plan & billing</p><h1>Your subscription</h1></div>
  <section class="card plan-now"><div><p class="eyebrow">Current plan</p><h2>${st.PLANS[p.tier].name} · ${p.cycle === 'yearly' ? 'Yearly' : 'Monthly'} <span class="chip ${(STATUS[p.status] || STATUS.active)[1]}">${(STATUS[p.status] || STATUS.active)[0]}</span>${f.demo ? ' <span class="chip c-new">Demo account</span>' : ''}</h2>
    <p class="muted">${s.used} of ${s.seats} child place${s.seats > 1 ? 's' : ''} used${p.extraSeats ? ` (includes ${p.extraSeats} extra sibling${p.extraSeats > 1 ? 's' : ''})` : ''} · ${p.status === 'trial' ? `Trial ${p.trialEnds > Date.now() ? 'ends' : 'ended'} ${date(p.trialEnds)}` : p.status === 'cancelled' ? 'No active plan' : `${p.trialEnds > Date.now() ? `Free until ${date(p.trialEnds)}, then renews` : 'Renews'} ${date(p.renews, { day: 'numeric', month: 'long', year: 'numeric' })}`} · ${p.method ? esc(p.method.label) : 'No payment method yet'}</p>
    <p><b>${st.money(cur.base + cur.sib + cur.recurring)}</b> per ${p.cycle === 'yearly' ? 'year' : 'month'}${p.addOns.length ? ` · add-ons: ${p.addOns.map(a => st.ADDONS.find(x => x.id === a).name).join(', ')}` : ''}</p></div>
    <div class="cta">${p.status === 'cancelling' ? '<button class="btn primary" data-resume>Resume plan</button>' : ['active', 'past_due'].includes(p.status) && (!server || p.stripe) ? '<button class="btn ghost" data-cancel>Cancel plan</button>' : ''}${server && p.stripe ? '<button class="btn" data-portal>Payment details & invoices</button>' : ''}</div></section>
  <section class="card"><h3>✉️ Email settings</h3><label class="chk"><input type="checkbox" data-emailon2 ${st.emailReportsOn() ? 'checked' : ''}> Email me each child's monthly report on the 1st of every month (to ${esc(f.email || st.me()?.email || '')})</label></section>
  ${planPicker(p)}
  <section class="card"><h3>Invoices</h3>${f.invoices.length ? `<div class="scrollx"><table class="ptable"><thead><tr><th>Invoice</th><th>Date</th><th>Description</th><th>Method</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>${f.invoices.map(i => `<tr><td>${i.url ? `<a class="link" href="${esc(i.url)}" target="_blank" rel="noopener">${esc(i.id)}</a>` : esc(i.id)}</td><td>${date(i.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td><td>${esc(i.desc)}</td><td>${esc(i.method)}</td><td class="num">${st.money(i.amount)}</td><td><span class="chip ${i.status === 'Paid' ? 'c-good' : i.status === 'Open' ? 'c-warn' : 'c-new'}">${esc(i.status)}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No invoices yet.</p>'}
  <p class="muted sm">✓ Cancel any time in two clicks. ✓ Reminder email 3 days before every renewal. ✓ Full refund within 14 days of any charge. ✓ We never switch you to a yearly plan without your say-so.</p></section>`;
  bindPicker(root, f);
  const eo = $('[data-emailon2]', root); if (eo) eo.onchange = async () => { try { await st.setEmailReports(eo.checked); toast(eo.checked ? '📬 Monthly report emails on' : 'Monthly report emails off'); } catch (x) { toast(x.message, 'bad'); } };
  const c = $('[data-cancel]', root); c && (c.onclick = () => ask('Your children keep full access until the end of the period you have paid for. You will not be charged again.', { title: 'Cancel your plan?', ok: 'Cancel plan', cancel: 'Keep my plan', danger: true }).then(async y => { if (!y) return; try { if (server) await st.billingCancel(); else st.cancelPlan(f); toast('Plan cancelled. No further charges.'); billing(root); } catch (e) { toast(e.message, 'bad'); } }));
  const r = $('[data-resume]', root); r && (r.onclick = async () => { try { if (server) await st.billingResume(); else st.resumePlan(f); toast('Welcome back! Plan resumed.'); billing(root); } catch (e) { toast(e.message, 'bad'); } });
  const pt = $('[data-portal]', root); pt && (pt.onclick = async () => { pt.disabled = true; try { location.href = (await st.billingPortal()).url; } catch (e) { pt.disabled = false; toast(e.message, 'bad'); } });
}
export function planPicker(p) {
  return `<section class="card picker" data-picker><h3>Choose or change your plan</h3>
  <div class="cycle" role="radiogroup" aria-label="Billing cycle"><label><input type="radio" name="cycle" value="monthly" ${p.cycle === 'monthly' ? 'checked' : ''}><span>Monthly</span></label><label><input type="radio" name="cycle" value="yearly" ${p.cycle === 'yearly' ? 'checked' : ''}><span>Yearly <em>save up to 34%</em></span></label></div>
  <div class="tiers">${Object.entries(st.PLANS).map(([id, pl]) => `<label class="tier"><input type="radio" name="tier" value="${id}" ${p.tier === id ? 'checked' : ''}><span><b>${pl.name}</b><span class="price" data-price="${id}"></span><small>${pl.blurb}</small><ul class="ticks sm"><li>All 4 subjects, full syllabus</li><li>Animated lessons & explanations</li><li>Homework, mocks & certificates</li><li>Parent dashboard & cohort comparison</li>${id === 'family' ? '<li><b>Add siblings for ' + st.money(st.SIBLING.monthly) + '/mo</b></li>' : ''}</ul></span></label>`).join('')}</div>
  <div class="sibrow" data-sibrow><label>Extra siblings (beyond 2)<select name="extra">${[0, 1, 2, 3, 4].map(n => `<option value="${n}" ${p.extraSeats === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><span class="muted sm" data-sibprice></span></div>
  <h4>Add-ons (optional)</h4><div class="addons">${st.ADDONS.map(a => `<label class="addon${a.ready ? '' : ' soon'}"><input type="checkbox" name="addon" value="${a.id}" ${a.ready && p.addOns.includes(a.id) ? 'checked' : ''}${a.ready ? '' : ' disabled'}><span><b>${a.name}</b> <em>${st.money(a.price)}${a.per === 'month' ? '/mo' : ' one-off'}</em><small>${a.detail}</small></span></label>`).join('')}</div>
  <div class="summary" data-summary></div><button class="btn primary big-btn" data-checkout>${st.serverMode() && p.stripe && p.status !== 'cancelled' ? 'Change plan' : 'Continue to payment'}</button>${st.serverMode() ? '<p class="muted sm">🔒 Payment is taken on Stripe\'s secure checkout page: card, Apple Pay, Google Pay, PayPal, Direct Debit or Klarna, depending on what your device supports.</p>' : ''}</section>`;
}
export function bindPicker(root, f) {
  const box = $('[data-picker]', root); const get = () => ({ tier: $('input[name=tier]:checked', box).value, cycle: $('input[name=cycle]:checked', box).value, extraSeats: +$('select[name=extra]', box).value, addOns: $$('input[name=addon]:checked', box).map(i => i.value) });
  const upd = () => { const o = get(); const q = st.quote(o.tier, o.cycle, o.extraSeats, o.addOns); const per = o.cycle === 'yearly' ? 'year' : 'month';
    Object.keys(st.PLANS).forEach(id => { $(`[data-price="${id}"]`, box).innerHTML = `${st.money(st.PLANS[id][o.cycle])}<small>/${per}</small>${o.cycle === 'yearly' ? `<em>${st.money(st.PLANS[id].yearly / 12)}/mo equivalent</em>` : ''}`; });
    $('[data-sibrow]', box).hidden = o.tier !== 'family'; $('[data-sibprice]', box).textContent = `${st.money(st.SIBLING[o.cycle])} per extra sibling per ${per}`;
    $('[data-summary]', box).innerHTML = `<div><span>${st.PLANS[o.tier].name} plan (${o.cycle})</span><b>${st.money(q.base)}</b></div>${q.sib ? `<div><span>${o.extraSeats} extra sibling${o.extraSeats > 1 ? 's' : ''}</span><b>${st.money(q.sib)}</b></div>` : ''}${q.recurring ? `<div><span>Monthly add-ons${o.cycle === 'yearly' ? ' × 12' : ''}</span><b>${st.money(q.recurring)}</b></div>` : ''}${q.oneOff ? `<div><span>One-off add-ons</span><b>${st.money(q.oneOff)}</b></div>` : ''}<div class="tot"><span>Total today${f && f.plan.status === 'trial' ? ' (after free trial)' : ''}</span><b>${st.money(q.total)}</b></div>${q.saving > 0 ? `<p class="good sm">You save ${st.money(q.saving)} a year compared with monthly.</p>` : ''}<p class="muted sm">Places for ${q.seats} child${q.seats > 1 ? 'ren' : ''}.</p>`; };
  box.addEventListener('change', upd); upd();
  $('[data-checkout]', box).onclick = async () => { const o = get(); if (f && st.quote(o.tier, o.cycle, o.extraSeats).seats < f.children.length) return toast(`You have ${f.children.length} children: choose a plan with enough places.`, 'bad');
    if (!st.serverMode()) return checkout(o, f);
    const btn = $('[data-checkout]', box); const q = st.quote(o.tier, o.cycle, o.extraSeats, o.addOns);
    try {
      if (f.plan.stripe && f.plan.status !== 'cancelled') {
        const yes = await ask(`Your plan will change to ${st.PLANS[o.tier].name} (${o.cycle}) at ${st.money(q.base + q.sib + q.recurring)} per ${o.cycle === 'yearly' ? 'year' : 'month'}${q.oneOff ? `, plus ${st.money(q.oneOff)} for one-off extras` : ''}. We'll charge or credit the difference today, pro rata, to your saved payment method.`, { title: 'Change your plan?', ok: 'Confirm change', cancel: 'Go back' });
        if (!yes) return; btn.disabled = true; btn.textContent = 'Updating your plan…'; await st.billingChange(o); toast('✅ Plan updated', 'gold'); return go('#/parent/billing');
      }
      btn.disabled = true; btn.textContent = 'Opening secure checkout…'; location.href = (await st.billingCheckout(o)).url;
    } catch (e) { btn.disabled = false; btn.textContent = 'Continue to payment'; toast(e.message, 'bad'); }
  };
}
const luhn = n => { const d = n.replace(/\D/g, ''); if (d.length < 13) return false; let s = 0; for (let i = 0; i < d.length; i++) { let x = +d[d.length - 1 - i]; if (i % 2) { x *= 2; if (x > 9) x -= 9; } s += x; } return s % 10 === 0; };
export function checkout(o, f) {
  const q = st.quote(o.tier, o.cycle, o.extraSeats, o.addOns);
  const m = modal(`<h2>Secure checkout</h2><p class="muted">${st.PLANS[o.tier].name} plan, ${o.cycle} · <b>${st.money(q.total)}</b>${f.plan.status === 'trial' ? ' (first charge after your free trial)' : ''}</p>
  <div class="paymethods" role="radiogroup">${st.PAY_METHODS.filter(pm => pm.id !== 'klarna' || o.cycle === 'yearly').map((pm, i) => `<label class="pm"><input type="radio" name="pm" value="${pm.id}" ${i === 0 ? 'checked' : ''}><span><b>${pm.name}</b><small>${pm.icons}</small></span></label>`).join('')}</div>
  <form class="form" data-pay><div data-card><label>Name on card<input name="cn" autocomplete="cc-name" required></label><label>Card number<input name="num" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" required></label><div class="row3"><label>Expiry<input name="exp" placeholder="MM/YY" autocomplete="cc-exp" required></label><label>CVC<input name="cvc" inputmode="numeric" maxlength="4" autocomplete="cc-csc" required></label><label>Postcode<input name="pc" autocomplete="postal-code" required></label></div></div>
  <div data-dd hidden><label>Account holder<input name="ah"></label><div class="row3"><label>Sort code<input name="sc" placeholder="00-00-00"></label><label>Account number<input name="an" inputmode="numeric" maxlength="8"></label></div><p class="muted sm">Protected by the Direct Debit Guarantee.</p></div>
  <div data-wallet hidden><p class="muted">You'll confirm in the ${'<span data-wname></span>'} window.</p></div>
  <p class="err" hidden></p><button class="btn primary big-btn">Pay ${st.money(q.total)}${f.plan.status === 'trial' ? ' after trial' : ''}</button><p class="muted sm">🔒 Payments are processed by Stripe. KitePrep never stores full card numbers. Preview mode: no real payment is taken. Use 4242 4242 4242 4242.</p></form>`);
  const el = m.el; const form = el.querySelector('[data-pay]');
  const sync = () => { const v = el.querySelector('input[name=pm]:checked').value; el.querySelector('[data-card]').hidden = v !== 'card'; el.querySelector('[data-dd]').hidden = v !== 'dd'; el.querySelector('[data-wallet]').hidden = ['card', 'dd'].includes(v); el.querySelector('[data-wname]').textContent = st.PAY_METHODS.find(x => x.id === v).name; $$('[data-card] input', el).forEach(i => i.required = v === 'card'); $$('[data-dd] input', el).forEach(i => i.required = v === 'dd'); };
  el.addEventListener('change', e => e.target.name === 'pm' && sync()); sync();
  form.onsubmit = async e => {
    e.preventDefault(); const d = new FormData(form); const v = el.querySelector('input[name=pm]:checked').value; const err = form.querySelector('.err'); err.hidden = true; let label;
    if (v === 'card') { if (!luhn(d.get('num'))) { err.hidden = false; err.textContent = 'That card number doesn\'t look right.'; return; } if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(d.get('exp'))) { err.hidden = false; err.textContent = 'Expiry should look like 08/28.'; return; } label = `Card •••• ${d.get('num').replace(/\D/g, '').slice(-4)}`; }
    else if (v === 'dd') { if (!/^\d{2}-?\d{2}-?\d{2}$/.test(d.get('sc')) || !/^\d{8}$/.test(d.get('an'))) { err.hidden = false; err.textContent = 'Please check the sort code and 8-digit account number.'; return; } label = `Direct Debit ••${d.get('an').slice(-4)}`; }
    else label = st.PAY_METHODS.find(x => x.id === v).name;
    // Real deployments: POST to /api/checkout which creates a Stripe Checkout Session (see server/server.js).
    st.subscribe(f, { ...o, method: { type: v, label } }); m.close(); toast('✅ Payment confirmed — thank you!', 'gold'); go('#/parent/billing');
  };
}

/* "Ask a tutor" requests from the last 30 days, so a parent sees what their child said they found hard. */
const HELP_NEED = { idea: "didn't get the idea", steps: 'got stuck on the steps', mistakes: 'kept making mistakes', time: 'ran out of time', other: 'wrote their own message' };
const HELP_GOT = { learn: 'watched the lesson again', worked: 'went through a worked example step by step', fix: 'fixed a mix-up', guided: 'practised with hints', timed: 'did timed practice' };
function helpCard(c) {
  const since = Date.now() - 30 * 864e5; const l = (c.helpLog || []).filter(h => h.t >= since && TOPICS[h.topic]).slice(-8).reverse();
  if (!l.length) return '';
  return `<section class="card"><h3>🙋 Asked a tutor for help</h3><p class="muted sm">${esc(c.name)} asked for help ${l.length === 1 ? 'once' : `${l.length} times`} in the last 30 days. A quick chat about these topics can help.</p><ul class="prio">${l.map(h => `<li class="s-${TOPICS[h.topic].subject}"><span class="sdot"></span><div><b>${esc(TOPICS[h.topic].title)}</b><p>${new Date(h.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · asked ${esc(CREW[h.tutor]?.name || 'Pip')}: ${HELP_NEED[h.need] || HELP_NEED.other}${h.text ? `: “${esc(h.text)}”` : ''}, then ${HELP_GOT[h.help] || 'got help'}</p></div></li>`).join('')}</ul></section>`;
}

/** Practice papers: question and answer booklets (PDF) for each subject. Paper 1 is free; the rest need a live trial or plan (checked again by the server). */
export function papersPage(root) {
  const f = st.family(), p = f.plan;
  const live = f.access !== false && (f.demo || ['active', 'cancelling', 'past_due'].includes(p.status) || (p.status === 'trial' && p.trialEnds > Date.now()));
  const offline = !st.serverMode();
  const link = (s, no, ans) => `<a class="btn sm${ans ? ' ghost' : ''}" href="${paperUrl(s.key, no, ans)}" target="_blank" rel="noopener" download>${ans ? 'Answers' : 'Questions'}</a>`;
  root.innerHTML = `${nav('papers')}<div class="page-h"><p class="eyebrow">Download and print</p><h1>📄 11+ practice papers</h1>
    <p class="muted">Ten full papers for each subject, written by KitePrep in the style of 11+ tests. Each has a question booklet and a separate answer booklet with worked solutions or explanations. Print them on A4, and time your child to get used to exam conditions.</p></div>
    ${offline ? '<div class="banner"><div>Downloads work on the live KitePrep site. In this preview the links will not open a file.</div></div>' : ''}
    ${live ? '' : '<div class="banner"><div><b>Paper 1 in each subject is free.</b> Papers 2 to 10 are included with every plan and during the free trial.</div><a class="btn primary sm" href="#/parent/billing">Choose a plan</a></div>'}
    ${PAPER_SUBJECTS.map(s => `<section class="card"><h2>${s.icon} ${s.name}</h2><p class="muted">${s.time} · ${s.format}. Answer booklet: ${s.answers.toLowerCase()}.</p>
      <div class="scrollx"><table class="ptable"><tbody>${Array.from({ length: PAPER_COUNT }, (_, i) => i + 1).map(no => { const open = live || isFreePaper(no);
        return `<tr><td><b>Paper ${no}</b>${isFreePaper(no) ? ' <span class="chip">Free</span>' : ''}</td><td style="text-align:right">${open ? `${link(s, no, false)} ${link(s, no, true)}` : '<a class="btn sm ghost" href="#/parent/billing" aria-label="Locked: choose a plan to unlock">🔒 Unlock with a plan</a>'}</td></tr>`; }).join('')}</tbody></table></div></section>`).join('')}
    <p class="muted small">These are original practice papers. They are not past papers and are not linked to any school or exam board. Scores are a guide to strengths and gaps, not a prediction of any exam result.</p>`;
}
