// Parent area: 📅 Calendar. For each child: main school or home school, usual study start times (and changes for
// particular weekdays or single days), term dates and days off, the family's own important dates, and a 12-month
// calendar showing all of it with the key 11+ / SATs dates, mocks and homework. The rules are in schedule.js.
import { esc } from './util.js';
import * as st from './store.js';
import { $, $$, toast } from './ui.js';
import * as S from './schedule.js';

const WEEK = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']];
const view = { month: 0, day: null }; // month: index into the 12 months shown; day: the selected day
const longDate = k => S.parseDay(k).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = k => S.parseDay(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function calendarPage(root, childId, nav) {
  const kids = st.kids();
  if (!kids.length) { root.innerHTML = `${nav}<section class="card"><h2>📅 Calendar</h2><p>Add a child first, then set their school times and term dates here.</p><a class="btn primary" href="#/parent/add">Add a child</a></section>`; return; }
  const c = kids.find(k => k.id === childId) || kids[0];
  const save = (schedule, msg = 'Saved ✓') => { st.updateChild(c.id, { schedule }); c.today = null; st.refreshPlan(c, true); toast(msg); draw(); };
  const draw = () => {
    const s = S.scheduleOf(c); const months = S.calendarMonths(); view.month = Math.max(0, Math.min(11, view.month));
    const { year, month } = months[view.month]; const grid = S.monthGrid(c, year, month); const sum = S.monthSummary(grid); const studied = S.studiedOn(c);
    const termLabel = s.setting === 'home' ? 'Learning days' : 'School days (after school)';
    root.innerHTML = `${nav}<div class="page-h"><p class="eyebrow">Family calendar</p><h1>📅 ${esc(c.name)}’s calendar and study times</h1>
      <p class="muted">Tell KitePrep whether ${esc(c.name)} goes to school or learns at home, and enter the term dates. The daily timetable then starts at the right time: after school in term time, and more flexibly at weekends and in the holidays.</p></div>
      ${kids.length > 1 ? `<div class="chips calkids" role="group" aria-label="Choose a child">${kids.map(k => `<a class="chip${k.id === c.id ? ' on' : ''}" href="#/parent/calendar/${k.id}" aria-current="${k.id === c.id}">${esc(k.name)}</a>`).join('')}</div>` : ''}
      ${!s.chosen ? `<div class="banner"><div><b>Start here:</b> choose main school or home school for ${esc(c.name)}. Until then, KitePrep assumes main school, with lessons from ${S.fmtTime(s.times.term)} on school days.</div></div>` : ''}

      <section class="card"><h2>Where does ${esc(c.name)} learn?</h2><div class="setpick" role="radiogroup" aria-label="School setting">${Object.entries(S.SETTINGS).map(([k, v]) => `<label class="setopt${s.chosen && s.setting === k ? ' on' : ''}"><input type="radio" name="setting" value="${k}"${s.chosen && s.setting === k ? ' checked' : ''}><span class="seti" aria-hidden="true">${v.icon}</span><b>${v.label}</b><small>${v.blurb}</small></label>`).join('')}</div></section>

      <section class="card"><h2>🕒 Study start times</h2><p class="muted sm">KitePrep’s suggested times are filled in. Change any of them to suit ${esc(c.name)}: clubs, activities, travel or family routines.${s.setting === 'school' ? ` On school days lessons can’t start before ${S.fmtTime(S.SCHOOL_ENDS)}, because ${esc(c.name)} is at school.` : ''}</p>
        <form class="form" data-times><div class="row3">
          <label>${termLabel}<input type="time" name="term" value="${s.times.term}" required></label>
          <label>Weekends<input type="time" name="weekend" value="${s.times.weekend}" required></label>
          <label>${s.setting === 'home' ? 'Breaks' : 'School holidays'}<input type="time" name="holiday" value="${s.times.holiday}" required></label></div>
          <details class="weekx"${Object.keys(s.week).length ? ' open' : ''}><summary>Different times on particular days of the week</summary>
            <p class="muted sm">For example, football on Wednesdays until 6pm. “No study” takes that day out of the plan.</p>
            <div class="weekgrid">${WEEK.map(([d, n]) => { const w = s.week[d]; const mode = w === 'off' ? 'off' : S.validTime(w) ? 'time' : 'usual';
              return `<div class="weekrow"><b>${n}</b><select name="wmode-${d}" aria-label="${n}"><option value="usual"${mode === 'usual' ? ' selected' : ''}>Usual time</option><option value="time"${mode === 'time' ? ' selected' : ''}>Start at…</option><option value="off"${mode === 'off' ? ' selected' : ''}>No study</option></select><input type="time" name="wtime-${d}" value="${S.validTime(w) ? w : ''}" aria-label="${n} start time"${mode === 'time' ? '' : ' hidden'}></div>`; }).join('')}</div></details>
          <label>Extra lessons<select name="extra">${Object.entries(S.EXTRA).map(([k, v]) => `<option value="${k}"${s.extra === k ? ' selected' : ''}>${v}</option>`).join('')}</select><small class="muted">When ${esc(c.name)} can add more lessons after the day’s plan. After ${S.fmtMins(S.STUDY_LIMIT_MINS)} of learning in a day, KitePrep reminds ${esc(c.name)} (and you) to take a proper rest.</small></label>
          <p class="formerr" data-terr role="alert"></p>
          <div class="cta"><button class="btn primary">Save study times</button></div></form></section>

      <section class="card"><h2>🏫 ${s.setting === 'home' ? 'Terms and breaks' : 'Term dates'}</h2>
        <p class="muted sm">${s.setting === 'home' ? 'Set your own terms if you follow them. If you leave this empty, every weekday is a learning day.' : `Enter the first and last day of each term for ${esc(c.name)}’s school. Your school’s website, or your local council’s, lists them. Days between terms count as holidays.`}</p>
        ${s.terms.length ? `<ul class="callist">${s.terms.map(t => `<li><b>${esc(t.name)}</b><span>${shortDate(t.start)} to ${shortDate(t.end)}</span><button class="btn sm ghost" data-del="terms:${t.id}" aria-label="Remove ${esc(t.name)}">Remove</button></li>`).join('')}</ul>` : '<p class="muted">No terms added yet.</p>'}
        <form class="form calform" data-term><div class="row3"><label>Name<input name="name" list="termnames" placeholder="Autumn term" maxlength="40" required></label><label>First day<input type="date" name="start" required></label><label>Last day<input type="date" name="end" required></label></div>
          <datalist id="termnames"><option>Autumn term</option><option>Autumn term 1</option><option>Autumn term 2</option><option>Spring term</option><option>Spring term 1</option><option>Spring term 2</option><option>Summer term</option><option>Summer term 1</option><option>Summer term 2</option></datalist>
          <button class="btn">Add term</button></form>
        <h3>Days off in term time</h3><p class="muted sm">INSET (teacher training) days, bank holidays, half-term if it isn’t between your terms, or family days off.</p>
        ${s.closures.length ? `<ul class="callist">${s.closures.map(x => `<li><b>${esc(x.title)}</b><span>${shortDate(x.date)}${x.end ? ` to ${shortDate(x.end)}` : ''}</span><button class="btn sm ghost" data-del="closures:${x.id}" aria-label="Remove ${esc(x.title)}">Remove</button></li>`).join('')}</ul>` : ''}
        <form class="form calform" data-closure><div class="row3"><label>What<input name="title" placeholder="INSET day" maxlength="60" required></label><label>Date<input type="date" name="date" required></label><label>Until (optional)<input type="date" name="end"></label></div><button class="btn">Add day off</button></form>
        ${kids.length > 1 ? `<p class="sm">Same school? <span class="copyto">${kids.filter(k => k.id !== c.id).map(k => `<button class="btn sm ghost" data-copy="${k.id}">Copy these dates to ${esc(k.name)}</button>`).join(' ')}</span></p>` : ''}
        <p class="formerr" data-cerr role="alert"></p></section>

      <section class="card"><h2>⭐ Our important dates</h2><p class="muted sm">Anything else you want on the calendar: open days, a mock test at a centre, a holiday away. KitePrep adds the main 11+ and SATs dates for ${esc(c.name)} by itself (📌).</p>
        ${s.events.length ? `<ul class="callist">${s.events.map(x => `<li><b>${esc(x.title)}</b><span>${shortDate(x.date)}</span><button class="btn sm ghost" data-del="events:${x.id}" aria-label="Remove ${esc(x.title)}">Remove</button></li>`).join('')}</ul>` : ''}
        <form class="form calform" data-event><div class="row3"><label>What<input name="title" placeholder="Open evening" maxlength="80" required></label><label>Date<input type="date" name="date" required></label><span></span></div><button class="btn">Add date</button></form>
        <p class="formerr" data-eerr role="alert"></p></section>

      <section class="card calcard"><div class="calhead"><button class="btn sm ghost" data-mon="-1" aria-label="Previous month"${view.month === 0 ? ' disabled' : ''}>‹</button>
          <select data-monsel aria-label="Month">${months.map((x, i) => `<option value="${i}"${i === view.month ? ' selected' : ''}>${new Date(x.year, x.month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</option>`).join('')}</select>
          <button class="btn sm ghost" data-mon="1" aria-label="Next month"${view.month === 11 ? ' disabled' : ''}>›</button></div>
        <h2 class="caltitle">${grid.title}</h2>
        <p class="muted sm">${sum.term} ${s.setting === 'home' ? 'learning' : 'school'} days · ${sum.holiday} holiday day${sum.holiday === 1 ? '' : 's'} · ${sum.weekend} weekend days${sum.events ? ` · ${sum.events} date${sum.events > 1 ? 's' : ''} to note` : ''}${s.terms.length ? '' : ` · <b>No term dates yet</b>, so every weekday shows as a ${s.setting === 'home' ? 'learning' : 'school'} day`}</p>
        <div class="calgrid" role="grid" aria-label="${grid.title}"><div class="calrow calwk" role="row">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span role="columnheader">${d}</span>`).join('')}</div>
          ${grid.weeks.map(w => `<div class="calrow" role="row">${w.map(d => `<button type="button" role="gridcell" class="calday t-${d.info.type}${d.inMonth ? '' : ' out'}${d.today ? ' today' : ''}${d.past ? ' past' : ''}${view.day === d.key ? ' sel' : ''}${d.info.off ? ' off' : ''}" data-day="${d.key}" aria-label="${esc(longDate(d.key))}: ${esc(d.info.label)}${d.info.off ? ', no study' : `, study from ${S.fmtTime(d.info.start)}`}${d.events.length ? `, ${d.events.map(e => esc(e.title)).join(', ')}` : ''}">
            <span class="dn">${d.day}</span><span class="dt">${d.info.off ? 'off' : S.fmtTime(d.info.start)}</span><span class="dev">${d.events.slice(0, 3).map(e => `<i title="${esc(e.title)}">${e.icon}</i>`).join('')}${d.events.length > 3 ? `<small>+${d.events.length - 3}</small>` : ''}</span></button>`).join('')}</div>`).join('')}</div>
        <ul class="callegend"><li><span class="sw t-term"></span>${s.setting === 'home' ? 'Learning day' : 'School day'}</li><li><span class="sw t-weekend"></span>Weekend</li><li><span class="sw t-holiday"></span>${s.setting === 'home' ? 'Break' : 'Holiday or day off'}</li><li>📌 11+ / SATs date</li><li>🏫 Term starts or ends</li><li>⭐ Your date</li><li>📝 Mock</li><li>📒 Homework due</li><li>🕒 Time changed</li></ul>
        <div data-daypanel>${view.day ? dayPanel(c, view.day) : `<p class="muted sm">Choose a day to see it in full or change ${esc(c.name)}’s study time for that day.</p>`}</div></section>

      <section class="card"><h3>⏱️ Learning time</h3><p>${studied ? `${esc(c.name)} has spent <b>${S.fmtMins(studied)}</b> learning on KitePrep today.` : `No learning recorded for ${esc(c.name)} today yet.`} ${studied >= S.STUDY_LIMIT_MINS ? `<b>That’s over ${S.fmtMins(S.STUDY_LIMIT_MINS)}.</b> ${S.REST_MESSAGE}` : `After ${S.fmtMins(S.STUDY_LIMIT_MINS)} in a day, ${esc(c.name)} sees a reminder to take a proper rest.`}</p></section>`;
    bind();
  };
  const err = (sel, msg) => { const e = $(sel, root); if (e) e.textContent = msg; };
  const bind = () => {
    $$('input[name=setting]', root).forEach(r => r.onchange = () => {
      const setting = r.value; const sch = S.withSchedule(c, { setting });
      // switching to main school: term-day times before school ends are moved to the after-school default
      if (setting === 'school') { const tm = sch.times || {}; if (tm.term && S.timeProblem({ schedule: sch }, 'term', tm.term)) sch.times = { ...tm, term: '16:30' }; const wk = { ...(sch.week || {}) }; for (const d of [1, 2, 3, 4, 5]) if (S.validTime(wk[d]) && S.timeProblem({ schedule: sch }, 'term', wk[d])) delete wk[d]; sch.week = wk; }
      if (setting === 'home' && !c.schedule?.times?.term) sch.times = { ...(sch.times || {}), term: '09:30' };
      save(sch, `${S.SETTINGS[setting].label} saved ✓`); });
    const tf = $('[data-times]', root);
    $$('select[name^=wmode-]', tf).forEach(sel => sel.onchange = () => { const i = $(`input[name=wtime-${sel.name.slice(6)}]`, tf); i.hidden = sel.value !== 'time'; if (!i.hidden && !i.value) i.focus(); });
    tf.onsubmit = e => { e.preventDefault(); const d = new FormData(tf); const probe = { name: c.name, schedule: S.withSchedule(c, {}) };
      const times = { term: d.get('term'), weekend: d.get('weekend'), holiday: d.get('holiday') };
      for (const k of Object.keys(times)) { const p = S.timeProblem(probe, k, times[k], c.name); if (p) return err('[data-terr]', p); }
      const week = {}; for (const [n, name] of WEEK) { const mode = d.get(`wmode-${n}`); if (mode === 'off') week[n] = 'off'; else if (mode === 'time') { const t = d.get(`wtime-${n}`); const p = S.timeProblem(probe, n === 0 || n === 6 ? 'weekend' : 'term', t, c.name); if (p) return err('[data-terr]', `${name}: ${p}`); week[n] = t; } }
      save(S.withSchedule(c, { times, week, extra: d.get('extra') }), 'Study times saved ✓'); };
    const tryForm = (sel, errSel, fn, msg) => { const f = $(sel, root); f.onsubmit = e => { e.preventDefault(); try { save(fn(Object.fromEntries(new FormData(f))), msg); } catch (x) { err(errSel, x.message); } }; };
    tryForm('[data-term]', '[data-cerr]', v => S.addTerm(c, v), 'Term added ✓');
    tryForm('[data-closure]', '[data-cerr]', v => S.addClosure(c, v), 'Day off added ✓');
    tryForm('[data-event]', '[data-eerr]', v => S.addEvent(c, v), 'Date added ✓');
    $$('[data-del]', root).forEach(b => b.onclick = () => { const [list, id] = b.dataset.del.split(':'); save(S.removeItem(c, list, id), 'Removed'); });
    $$('[data-copy]', root).forEach(b => b.onclick = () => { const k = st.child(b.dataset.copy); const src = c.schedule || {};
      st.updateChild(k.id, { schedule: { ...(k.schedule || {}), terms: (src.terms || []).map(t => ({ ...t })), closures: (src.closures || []).map(x => ({ ...x })) } }); k.today = null; st.refreshPlan(k, true); toast(`Term dates copied to ${esc(k.name)} ✓`); });
    $$('[data-mon]', root).forEach(b => b.onclick = () => { view.month += +b.dataset.mon; view.day = null; draw(); $('.calcard', root)?.scrollIntoView({ block: 'start' }); });
    $('[data-monsel]', root).onchange = e => { view.month = +e.target.value; view.day = null; draw(); $('.calcard', root)?.scrollIntoView({ block: 'start' }); };
    $$('[data-day]', root).forEach(b => b.onclick = () => { view.day = b.dataset.day; draw(); $('[data-daypanel]', root)?.scrollIntoView({ block: 'nearest' }); $('[data-daypanel] input, [data-daypanel] button', root)?.focus({ preventScroll: true }); });
    const dp = $('[data-dayform]', root);
    if (dp) {
      dp.onsubmit = e => { e.preventDefault(); try { save(S.setOverride(c, view.day, { start: new FormData(dp).get('start') }), 'Study time changed for that day ✓'); } catch (x) { err('[data-derr]', x.message); } };
      const off = $('[data-dayoff]', root); if (off) off.onclick = () => save(S.setOverride(c, view.day, { off: true }), 'No study that day ✓');
      const rs = $('[data-dayreset]', root); if (rs) rs.onclick = () => save(S.setOverride(c, view.day, null), 'Back to the usual time ✓');
    }
  };
  draw();
}

function dayPanel(c, key) {
  const d = S.dayInfo(c, S.parseDay(key)); const ev = S.eventsBetween(c, S.parseDay(key), S.parseDay(key))[key] || [];
  const plan = (c.plan?.weeks || []).flatMap(w => w.sessions).find(s => s.date === key); const past = key < S.ymd(Date.now());
  return `<div class="daypanel"><h3>${esc(longDate(key))}</h3><p><span class="sk-pill t-${d.type}">${esc(d.label)}</span> ${d.off ? '<b>No study</b> planned.' : `${d.flexible ? 'Flexible day. Suggested start' : 'Study starts at'} <b>${S.fmtTime(d.start)}</b>${d.custom ? ' (changed for this day)' : ''}.`}</p>
    ${ev.length ? `<ul class="dayev">${ev.map(e => `<li>${e.icon} ${esc(e.title)}</li>`).join('')}</ul>` : ''}
    ${plan?.items.length && !d.off ? `<p class="sm muted">In the plan: ${plan.items.filter(i => i.kind !== 'revision').map(i => ({ learn: 'learn', practice: 'practise', check: 'mastery check', review: 'review', stretch: 'stretch', timed: 'timed practice', mock: 'mock test', writing: 'writing' }[i.kind] || i.kind)).join(', ')}, then revision (about ${plan.items.reduce((n, i) => n + (i.mins || 0), 0)} min).</p>` : ''}
    ${past ? '' : `<form class="form dayform" data-dayform><label>Change the start time for this day<input type="time" name="start" value="${d.start}" required></label>
      <div class="cta"><button class="btn primary sm">Save for this day</button>${d.off ? '' : '<button type="button" class="btn sm ghost" data-dayoff>No study this day</button>'}${d.custom ? '<button type="button" class="btn sm ghost" data-dayreset>Back to the usual time</button>' : ''}</div><p class="formerr" data-derr role="alert"></p></form>`}</div>`;
}
