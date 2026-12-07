// Parent area: 📅 Calendar. Two views for each child:
//  • Set up (first visit, or "Make changes"): main school or home school, study start times, term dates, days off and the
//    family's own dates. Everything is collected first and saved together with one button.
//  • Calendar (after saving): a clean, full-page monthly calendar for the next 12 months with every important date. Click a
//    day to see it or change that one day's study time. The rules are in schedule.js.
import { esc } from './util.js';
import * as st from './store.js';
import { $, $$, toast, modal, ask } from './ui.js';
import * as S from './schedule.js';

const WEEK = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']];
// month: index into the 12 months shown; mode/draft/fresh/copyTo: the set-up view's unsaved changes, kept per child
const view = { month: 0, child: null, mode: null, draft: null, fresh: new Set(), copyTo: new Set(), dirty: false };
const longDate = k => S.parseDay(k).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = k => S.parseDay(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const clone = x => JSON.parse(JSON.stringify(x || {}));
/** Has the parent finished setting up this child's calendar? */
export const isSetUp = c => { const sc = c.schedule || {}; return !!sc.setupDone || (!!sc.setting && ((sc.terms || []).length > 0 || sc.setting === 'home')); };

export function calendarPage(root, childId, nav) {
  const kids = st.kids();
  if (!kids.length) { root.innerHTML = `${nav}<section class="card"><h2>📅 Calendar</h2><p>Add a child first, then set their school times and term dates here.</p><a class="btn primary" href="#/parent/add">Add a child</a></section>`; return; }
  const c = kids.find(k => k.id === childId) || kids[0];
  if (view.child !== c.id) Object.assign(view, { child: c.id, mode: isSetUp(c) ? 'cal' : 'edit', draft: null, fresh: new Set(), copyTo: new Set(), dirty: false, month: 0 });
  const chips = kids.length > 1 ? `<div class="chips calkids" role="group" aria-label="Choose a child">${kids.map(k => `<a class="chip${k.id === c.id ? ' on' : ''}" href="#/parent/calendar/${k.id}" aria-current="${k.id === c.id}">${esc(k.name)}</a>`).join('')}</div>` : '';
  const draw = () => { if (view.mode === 'edit') drawEdit(root, c, kids, nav, chips, draw); else drawCal(root, c, nav, chips, draw); };
  draw();
}

/* ---------- the calendar (full page) ---------- */
function drawCal(root, c, nav, chips, draw) {
  const s = S.scheduleOf(c); const months = S.calendarMonths(); view.month = Math.max(0, Math.min(11, view.month));
  const { year, month } = months[view.month]; const grid = S.monthGrid(c, year, month); const sum = S.monthSummary(grid); const studied = S.studiedOn(c);
  const home = s.setting === 'home';
  root.innerHTML = `${nav}<div class="calpage">
    <div class="calpage-h"><div><p class="eyebrow">Family calendar</p><h1>📅 ${esc(c.name)}’s calendar</h1>
      <p class="muted sm">${S.SETTINGS[s.setting].icon} ${S.SETTINGS[s.setting].label} · ${home ? 'Learning days' : 'School days'} from <b>${S.fmtTime(s.times.term)}</b> · Weekends <b>${S.fmtTime(s.times.weekend)}</b> · ${home ? 'Breaks' : 'Holidays'} <b>${S.fmtTime(s.times.holiday)}</b>${studied ? ` · ${S.fmtMins(studied)} learned today` : ''}</p></div>
      <button class="btn primary" data-edit>✏️ Make changes or add dates</button></div>
    ${chips}
    <section class="card calcard calbig"><div class="calhead"><button class="btn ghost" data-mon="-1" aria-label="Previous month"${view.month === 0 ? ' disabled' : ''}>‹</button>
        <h2 class="caltitle">${grid.title}</h2>
        <button class="btn ghost" data-mon="1" aria-label="Next month"${view.month === 11 ? ' disabled' : ''}>›</button>
        <select data-monsel aria-label="Go to month">${months.map((x, i) => `<option value="${i}"${i === view.month ? ' selected' : ''}>${new Date(x.year, x.month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</option>`).join('')}</select></div>
      <p class="muted sm calsum">${sum.term} ${home ? 'learning' : 'school'} days · ${sum.holiday} ${home ? 'break' : 'holiday'} day${sum.holiday === 1 ? '' : 's'} · ${sum.weekend} weekend days${sum.events ? ` · ${sum.events} date${sum.events > 1 ? 's' : ''} to note` : ''}${s.terms.length || home ? '' : ` · <b>No term dates yet</b>: add them with “Make changes”`}</p>
      <div class="calgrid" role="grid" aria-label="${grid.title}"><div class="calrow calwk" role="row">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span role="columnheader">${d}</span>`).join('')}</div>
        ${grid.weeks.map(w => `<div class="calrow" role="row">${w.map(d => `<button type="button" role="gridcell" class="calday t-${d.info.type}${d.inMonth ? '' : ' out'}${d.today ? ' today' : ''}${d.past ? ' past' : ''}${d.info.off ? ' off' : ''}" data-day="${d.key}" aria-label="${esc(longDate(d.key))}: ${esc(d.info.label)}${d.info.off ? ', no study' : `, study from ${S.fmtTime(d.info.start)}`}${d.events.length ? `, ${d.events.map(e => esc(e.title)).join(', ')}` : ''}">
          <span class="dn">${d.day}</span><span class="dt">${d.info.off ? 'no study' : S.fmtTime(d.info.start)}</span>
          <span class="dev">${d.events.slice(0, 2).map(e => `<span class="evl" title="${esc(e.title)}"><i>${e.icon}</i><em>${esc(e.title)}</em></span>`).join('')}${d.events.length > 2 ? `<small>+${d.events.length - 2} more</small>` : ''}</span></button>`).join('')}</div>`).join('')}</div>
      <ul class="callegend"><li><span class="sw t-term"></span>${home ? 'Learning day' : 'School day'}</li><li><span class="sw t-weekend"></span>Weekend</li><li><span class="sw t-holiday"></span>${home ? 'Break' : 'Holiday or day off'}</li><li>📌 11+ / SATs date</li><li>🏫 Term starts or ends</li><li>⭐ Your date</li><li>📝 Mock exam</li><li>📋 Weekly test</li><li>📒 Homework due</li><li>🕒 Time changed</li></ul>
      <p class="muted sm">Click a day to see it in full, or to change ${esc(c.name)}’s study time for just that day.</p></section></div>`;
  $('[data-edit]', root).onclick = () => { view.mode = 'edit'; draw(); window.scrollTo(0, 0); };
  $$('[data-mon]', root).forEach(b => b.onclick = () => { view.month += +b.dataset.mon; draw(); });
  $('[data-monsel]', root).onchange = e => { view.month = +e.target.value; draw(); };
  $$('[data-day]', root).forEach(b => b.onclick = () => openDay(c, b.dataset.day, draw));
}

/** One day, in a pop-up: what's on, the plan, and changing the study time for that day only (saved straight away). */
function openDay(c, key, draw) {
  const d = S.dayInfo(c, S.parseDay(key)); const ev = S.eventsBetween(c, S.parseDay(key), S.parseDay(key))[key] || [];
  const plan = (c.plan?.weeks || []).flatMap(w => w.sessions).find(s => s.date === key); const past = key < S.ymd(Date.now());
  const m = modal(`<div class="daypanel"><h2>${esc(longDate(key))}</h2><p><span class="sk-pill t-${d.type}">${esc(d.label)}</span> ${d.off ? '<b>No study</b> planned.' : `${d.flexible ? 'Flexible day. Suggested start' : 'Study starts at'} <b>${S.fmtTime(d.start)}</b>${d.custom ? ' (changed for this day)' : ''}.`}</p>
    ${ev.length ? `<ul class="dayev">${ev.map(e => `<li>${e.icon} ${esc(e.title)}</li>`).join('')}</ul>` : ''}
    ${plan?.items.length && !d.off ? `<p class="sm muted">In the plan: ${plan.items.filter(i => i.kind !== 'revision').map(i => ({ learn: 'learn', practice: 'practice', check: 'mastery check', review: 'review', stretch: 'stretch', timed: 'timed practice', mock: 'mock exam (about 45 min)', weekly: 'weekly test (20 min)', writing: 'writing' }[i.kind] || i.kind)).join(', ')}, then revision (about ${plan.items.reduce((n, i) => n + (i.mins || 0), 0)} min).</p>` : ''}
    ${past ? '' : `<form class="form dayform" data-dayform><label>Change the start time for this day only<input type="time" name="start" value="${d.start}" required></label>
      <div class="cta"><button class="btn primary sm">Save for this day</button>${d.off ? '' : '<button type="button" class="btn sm ghost" data-dayoff>No study this day</button>'}${d.custom ? '<button type="button" class="btn sm ghost" data-dayreset>Back to the usual time</button>' : ''}</div><p class="formerr" data-derr role="alert"></p></form>`}</div>`);
  const save = (sch, msg) => { st.updateChild(c.id, { schedule: sch }); c.today = null; st.refreshPlan(c, true); toast(msg); m.close(); draw(); };
  const f = $('[data-dayform]', m.el); if (!f) return;
  f.onsubmit = e => { e.preventDefault(); try { save(S.setOverride(c, key, { start: new FormData(f).get('start') }), 'Study time changed for that day ✓'); } catch (x) { $('[data-derr]', m.el).textContent = x.message; } };
  const off = $('[data-dayoff]', m.el); if (off) off.onclick = () => save(S.setOverride(c, key, { off: true }), 'No study that day ✓');
  const rs = $('[data-dayreset]', m.el); if (rs) rs.onclick = () => save(S.setOverride(c, key, null), 'Back to the usual time ✓');
  $('input', f).focus();
}

/* ---------- set up / make changes: collect everything, then save it all together ---------- */
function drawEdit(root, c, kids, nav, chips, draw) {
  view.draft ||= clone(c.schedule); const dc = { ...c, schedule: view.draft }; const s = S.scheduleOf(dc); const first = !isSetUp(c);
  const home = s.setting === 'home'; const isNew = id => view.fresh.has(id) ? ' <span class="chip c-due">new</span>' : '';
  const item = (list, x, what, when) => `<li><b>${esc(what)}${isNew(x.id)}</b><span>${when}</span><button type="button" class="btn sm ghost" data-del="${list}:${x.id}" aria-label="Remove ${esc(what)}">Remove</button></li>`;
  root.innerHTML = `${nav}<div class="page-h"><p class="eyebrow">Family calendar · ${first ? 'set up' : 'make changes'}</p><h1>📅 ${first ? `Set up ${esc(c.name)}’s calendar` : `Change ${esc(c.name)}’s calendar`}</h1>
      <p class="muted">${first ? `Fill in each part below, then press <b>Save and open the calendar</b> at the bottom. Nothing is saved until you do.` : `Add or change anything below, then press <b>Save changes</b>. Nothing changes until you do.`}</p></div>
    ${chips}
    <section class="card"><h2>1. Where does ${esc(c.name)} learn?</h2><div class="setpick" role="radiogroup" aria-label="School setting">${Object.entries(S.SETTINGS).map(([k, v]) => `<label class="setopt${s.chosen && s.setting === k ? ' on' : ''}"><input type="radio" name="setting" value="${k}"${s.chosen && s.setting === k ? ' checked' : ''}><span class="seti" aria-hidden="true">${v.icon}</span><b>${v.label}</b><small>${v.blurb}</small></label>`).join('')}</div></section>

    <section class="card"><h2>2. 🕒 Study start times</h2><p class="muted sm">KitePrep’s suggested times are filled in. Change any of them to suit ${esc(c.name)}: clubs, activities, travel or family routines.${home ? '' : ` On school days lessons can’t start before ${S.fmtTime(S.SCHOOL_ENDS)}, because ${esc(c.name)} is at school.`}</p>
      <form class="form" data-times onsubmit="return false"><div class="row3">
        <label>${home ? 'Learning days' : 'School days (after school)'}<input type="time" name="term" value="${s.times.term}" required></label>
        <label>Weekends<input type="time" name="weekend" value="${s.times.weekend}" required></label>
        <label>${home ? 'Breaks' : 'School holidays'}<input type="time" name="holiday" value="${s.times.holiday}" required></label></div>
        <details class="weekx"${Object.keys(s.week).length ? ' open' : ''}><summary>Different times on particular days of the week</summary>
          <p class="muted sm">For example, football on Wednesdays until 6pm. “No study” takes that day out of the plan.</p>
          <div class="weekgrid">${WEEK.map(([d, n]) => { const w = s.week[d]; const mode = w === 'off' ? 'off' : S.validTime(w) ? 'time' : 'usual';
            return `<div class="weekrow"><b>${n}</b><select name="wmode-${d}" aria-label="${n}"><option value="usual"${mode === 'usual' ? ' selected' : ''}>Usual time</option><option value="time"${mode === 'time' ? ' selected' : ''}>Start at…</option><option value="off"${mode === 'off' ? ' selected' : ''}>No study</option></select><input type="time" name="wtime-${d}" value="${S.validTime(w) ? w : ''}" aria-label="${n} start time"${mode === 'time' ? '' : ' hidden'}></div>`; }).join('')}</div></details>
        <label>Extra lessons<select name="extra">${Object.entries(S.EXTRA).map(([k, v]) => `<option value="${k}"${s.extra === k ? ' selected' : ''}>${v}</option>`).join('')}</select><small class="muted">When ${esc(c.name)} can add more lessons after the day’s plan. After ${S.fmtMins(S.STUDY_LIMIT_MINS)} of learning in a day, KitePrep reminds ${esc(c.name)} (and you) to take a proper rest.</small></label></form></section>

    <section class="card"><h2>3. 🏫 ${home ? 'Terms and breaks' : 'Term dates'}</h2>
      <p class="muted sm">${home ? 'Set your own terms if you follow them. If you leave this empty, every weekday is a learning day.' : `Enter the first and last day of each term for ${esc(c.name)}’s school. Your school’s website, or your local council’s, lists them. Days between terms count as holidays.`}</p>
      ${s.terms.length ? `<ul class="callist">${s.terms.map(t => item('terms', t, t.name, `${shortDate(t.start)} to ${shortDate(t.end)}`)).join('')}</ul>` : '<p class="muted">No terms added yet.</p>'}
      <form class="form calform" data-term><div class="row3"><label>Name<input name="name" list="termnames" placeholder="Autumn term" maxlength="40" required></label><label>First day<input type="date" name="start" required></label><label>Last day<input type="date" name="end" required></label></div>
        <datalist id="termnames"><option>Autumn term</option><option>Autumn term 1</option><option>Autumn term 2</option><option>Spring term</option><option>Spring term 1</option><option>Spring term 2</option><option>Summer term</option><option>Summer term 1</option><option>Summer term 2</option></datalist>
        <button class="btn">➕ Add this term</button><p class="formerr" data-terr2 role="alert"></p></form>
      <h3>Days off in term time</h3><p class="muted sm">INSET (teacher training) days, bank holidays, half-term if it isn’t between your terms, or family days off.</p>
      ${s.closures.length ? `<ul class="callist">${s.closures.map(x => item('closures', x, x.title, `${shortDate(x.date)}${x.end ? ` to ${shortDate(x.end)}` : ''}`)).join('')}</ul>` : ''}
      <form class="form calform" data-closure><div class="row3"><label>What<input name="title" placeholder="INSET day" maxlength="60" required></label><label>Date<input type="date" name="date" required></label><label>Until (optional)<input type="date" name="end"></label></div><button class="btn">➕ Add this day off</button><p class="formerr" data-cerr role="alert"></p></form>
      ${kids.length > 1 ? `<div class="copyto"><p class="sm"><b>Same school?</b> Use these term dates and days off for:</p>${kids.filter(k => k.id !== c.id).map(k => `<label class="chk"><input type="checkbox" data-copy="${k.id}"${view.copyTo.has(k.id) ? ' checked' : ''}> ${esc(k.name)}</label>`).join('')}</div>` : ''}</section>

    <section class="card"><h2>4. ⭐ Our important dates <small class="muted">(optional)</small></h2><p class="muted sm">Anything else you want on the calendar: open days, a mock test at a centre, a holiday away. KitePrep adds the main 11+ and SATs dates for ${esc(c.name)} by itself (📌).</p>
      ${s.events.length ? `<ul class="callist">${s.events.map(x => item('events', x, x.title, shortDate(x.date))).join('')}</ul>` : ''}
      <form class="form calform" data-event><div class="row3"><label>What<input name="title" placeholder="Open evening" maxlength="80" required></label><label>Date<input type="date" name="date" required></label><span></span></div><button class="btn">➕ Add this date</button><p class="formerr" data-eerr role="alert"></p></form></section>

    <div class="savebar" role="region" aria-label="Save"><p class="formerr" data-serr role="alert"></p><div class="savebar-in"><span class="muted sm">${view.dirty ? '<b>You have changes that aren’t saved yet.</b>' : first ? 'Fill in the parts above, then save.' : 'No changes yet.'}</span>
      <div class="cta">${first ? '' : '<button type="button" class="btn ghost" data-cancel>Cancel</button>'}<button type="button" class="btn primary big-b" data-saveall>${first ? '💾 Save and open the calendar' : '💾 Save changes'}</button></div></div></div>`;
  bindEdit(root, c, draw);
}

function bindEdit(root, c, draw) {
  const tf = $('[data-times]', root); const err = (sel, msg) => { $$('.formerr', root).forEach(e => { e.textContent = ''; }); const e = $(sel, root); if (e) { e.textContent = msg; e.scrollIntoView({ block: 'nearest' }); } };
  const dc = () => ({ ...c, schedule: view.draft });
  // keep what's typed in the times form when the page redraws (checked only when saving)
  const capture = () => { const d = new FormData(tf); const week = {};
    for (const [n] of WEEK) { const mode = d.get(`wmode-${n}`); if (mode === 'off') week[n] = 'off'; else if (mode === 'time' && d.get(`wtime-${n}`)) week[n] = d.get(`wtime-${n}`); }
    view.draft = { ...view.draft, times: { term: d.get('term'), weekend: d.get('weekend'), holiday: d.get('holiday') }, week, extra: d.get('extra') }; };
  const changed = () => { view.dirty = true; };
  const redraw = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
  $$('input', tf).forEach(i => i.oninput = () => { changed(); $('.savebar-in .muted', root).innerHTML = '<b>You have changes that aren’t saved yet.</b>'; });
  $$('select', tf).forEach(sel => sel.onchange = () => { changed(); if (sel.name.startsWith('wmode-')) { const i = $(`input[name=wtime-${sel.name.slice(6)}]`, tf); i.hidden = sel.value !== 'time'; if (!i.hidden && !i.value) i.focus(); } });
  $$('input[name=setting]', root).forEach(r => r.onchange = () => { capture(); const setting = r.value; const sch = { ...view.draft, setting };
    // switching to main school: term-day times before school ends move to the after-school default
    if (setting === 'school') { const tm = sch.times || {}; if (tm.term && S.timeProblem({ schedule: sch }, 'term', tm.term)) sch.times = { ...tm, term: '16:30' }; const wk = { ...(sch.week || {}) }; for (const d of [1, 2, 3, 4, 5]) if (S.validTime(wk[d]) && S.timeProblem({ schedule: sch }, 'term', wk[d])) delete wk[d]; sch.week = wk; }
    if (setting === 'home' && (!c.schedule?.times?.term || sch.times?.term === '16:30')) sch.times = { ...(sch.times || {}), term: '09:30' };
    view.draft = sch; changed(); redraw(); });
  const addForm = (sel, errSel, fn, list) => { const f = $(sel, root); f.onsubmit = e => { e.preventDefault(); capture();
    try { const before = new Set((view.draft[list] || []).map(x => x.id)); view.draft = fn(dc(), Object.fromEntries(new FormData(f))); (view.draft[list] || []).forEach(x => { if (!before.has(x.id)) view.fresh.add(x.id); }); changed(); redraw(); $(sel, root)?.querySelector('input')?.focus({ preventScroll: true }); }
    catch (x) { err(errSel, x.message); } }; };
  addForm('[data-term]', '[data-terr2]', (k, v) => S.addTerm(k, v), 'terms');
  addForm('[data-closure]', '[data-cerr]', (k, v) => S.addClosure(k, v), 'closures');
  addForm('[data-event]', '[data-eerr]', (k, v) => S.addEvent(k, v), 'events');
  $$('[data-del]', root).forEach(b => b.onclick = () => { capture(); const [list, id] = b.dataset.del.split(':'); view.draft = S.removeItem(dc(), list, id); changed(); redraw(); });
  $$('[data-copy]', root).forEach(b => b.onchange = () => { b.checked ? view.copyTo.add(b.dataset.copy) : view.copyTo.delete(b.dataset.copy); changed(); });
  const cancel = $('[data-cancel]', root);
  if (cancel) cancel.onclick = async () => { if (view.dirty && !(await ask('Your changes haven’t been saved. Leave without saving them?', { title: 'Cancel changes?', ok: 'Leave without saving', cancel: 'Keep editing' }))) return;
    Object.assign(view, { mode: 'cal', draft: null, fresh: new Set(), copyTo: new Set(), dirty: false }); draw(); window.scrollTo(0, 0); };
  $('[data-saveall]', root).onclick = () => { capture(); const sch = view.draft; const probe = { name: c.name, schedule: sch };
    if (!sch.setting) return err('[data-serr]', `Choose main school or home school for ${c.name} (part 1).`);
    for (const k of ['term', 'weekend', 'holiday']) { if (!S.validTime(sch.times[k])) return err('[data-serr]', 'Fill in all three study start times (part 2).'); const p = S.timeProblem(probe, k, sch.times[k], c.name); if (p) return err('[data-serr]', `Study start times: ${p}`); }
    for (const [n, name] of WEEK) { const w = (sch.week || {})[n]; if (w && w !== 'off') { const p = S.timeProblem(probe, n === 0 || n === 6 ? 'weekend' : 'term', w, c.name); if (p) return err('[data-serr]', `${name}: ${p}`); } }
    if ([...$$('select[name^=wmode-]', root)].some(s => s.value === 'time' && !$(`input[name=wtime-${s.name.slice(6)}]`, root).value)) return err('[data-serr]', 'Choose a start time for each day set to “Start at…” (part 2).');
    const schedule = { ...sch, setupDone: true };
    st.updateChild(c.id, { schedule }); c.today = null; st.refreshPlan(c, true);
    const copied = [...view.copyTo].map(id => st.child(id)).filter(Boolean);
    for (const k of copied) { st.updateChild(k.id, { schedule: { ...(k.schedule || {}), terms: clone(schedule.terms || []), closures: clone(schedule.closures || []) } }); k.today = null; st.refreshPlan(k, true); }
    Object.assign(view, { mode: 'cal', draft: null, fresh: new Set(), copyTo: new Set(), dirty: false });
    toast(`📅 Calendar saved${copied.length ? `, and term dates copied to ${copied.map(k => k.name).join(' and ')}` : ''} ✓`); draw(); window.scrollTo(0, 0); };
}
