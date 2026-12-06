// Admin dashboard (#/admin/...). Server mode: live data for ADMIN_EMAILS users. Local preview: computed from the families in this browser.
//   Overview      needs-your-attention list, headline numbers, trends (weeks and months), funnel, plans, readiness levels
//   Members       every family, new and old: search, filter, sort, spreadsheet export; one family in full, with support actions
//   Learning      subjects, weakest and busiest topics, when pupils learn, year groups, target tests, main vs home school
//   Health        services switched on, speed, errors, backups, database, sign-ins
//   Emails & leads  every email sent and why any failed; free readiness check leads
import { esc } from './util.js';
import * as st from './store.js';
import * as api from './api.js';
import { adminMetrics } from './admin.js';
import { members, trends, learning, attention, membersCsv, STATUS_LABEL } from './adminops.js';
import { READINESS_LEVELS } from './trial.js';
import { date, rel, toast, ask, $, $$ } from './ui.js';
import { adminTabs } from './librarypage.js';
import { sampleInput, sampleHealth } from './admin-sample.js';
import { CAST, MODEL } from './voice-cast.js';
import { CREW } from './crew.js';
import { sayAs } from './voices.js';

const SAMPLE_KEY = 'kp-admin-sample';
const sampleOn = () => { try { return localStorage.getItem(SAMPLE_KEY) === '1'; } catch { return false; } };

const money = v => '£' + (Math.round(v * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
const tile = (v, l, sub = '') => `<div class="atile"><b>${v}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
const delta = (n, unit = '') => n > 0 ? `<span class="up">▲ ${n}${unit}</span> on last week` : n < 0 ? `<span class="down">▼ ${-n}${unit}</span> on last week` : 'same as last week';
const lvl = l => READINESS_LEVELS.find(x => x.lvl === l);
const card = (title, body, sub = '') => `<section class="card"><h3>${title}${sub ? ` <small class="muted">${sub}</small>` : ''}</h3>${body}</section>`;
const download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); };

/** Horizontal bars: one series, value labels, hover title on each bar. */
function hbars(rows, { of = null, fmt = n => n } = {}) {
  if (!rows.length) return '<p class="muted">Nothing yet.</p>';
  const max = Math.max(1, ...rows.map(r => r.n)); const top = of ?? rows[0]?.n ?? 0;
  return `<div class="hbars" role="table">${rows.map(r => `<div class="hb" role="row" title="${esc(r.label)}: ${fmt(r.n)}">
    <span class="hb-l" role="cell">${r.dot ? `<i class="dot" style="background:${r.dot}"></i>` : ''}${esc(r.label)}</span><span class="hb-t" role="cell"><i style="width:${r.n / max * 100}%"></i></span><b role="cell">${fmt(r.n)}${top && r.pct !== false ? ` <small>${Math.round(r.n / Math.max(1, top) * 100)}%</small>` : ''}${r.note ? ` <small>${r.note}</small>` : ''}</b></div>`).join('')}</div>`;
}
/** Column chart: one series; each column has a hover title; first and last labels underneath. */
function columns(points, { name, fmt = n => n, first, last } = {}) {
  const max = Math.max(1, ...points.map(d => d.n)); const total = points.reduce((t, d) => t + d.n, 0);
  return `<div class="cols" role="img" aria-label="${esc(name)}">${points.map(d => `<span title="${esc(d.label)}: ${fmt(d.n)}"><i style="height:${d.n / max * 100}%"></i></span>`).join('')}</div>
    <div class="cols-x"><span>${esc(first ?? points[0]?.label ?? '')}</span><span>${esc(last ?? points.at(-1)?.label ?? '')}</span></div>${total ? '' : '<p class="muted sm">No activity in this period yet.</p>'}`;
}
const wk = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/* ---------- data ---------- */
function localInput() {
  const S = st.state(); const famIds = Object.keys(S.families || {});
  return { families: famIds.map(id => { const f = S.families[id]; const u = Object.values(S.users || {}).find(x => x.familyId === id); return { id, name: f.parentName, email: f.email || u?.email || '', created: f.created || Date.now(), demo: false, plan: { ...f.plan }, extraSeats: f.plan.extraSeats || 0, addOns: f.plan.addOns || [], verified: true, lastSeen: null, cancelAt: f.plan.cancelAt || null }; }),
    children: Object.values(S.children || {}).map(c => ({ id: c.id, familyId: c.familyId, name: c.name, year: c.year, created: c.created, doc: c })), emails: [], checks: [], invoices: famIds.flatMap(id => (S.families[id].invoices || []).map(i => ({ amount: i.amount, status: String(i.status).toLowerCase(), at: i.date }))) };
}
let cache = null; // { at, data } so moving between tabs doesn't reload everything
async function load(force) {
  if (!force && cache && Date.now() - cache.at < 60e3) return cache.data;
  let data;
  if (!st.serverMode()) { const sample = sampleOn(); const input = sample ? sampleInput() : localInput(); const health = sample ? sampleHealth() : null; const m = adminMetrics(input); const list = members(input); data = { local: true, sample, m, list, health, trends: trends(input), learning: learning(input), flags: attention({ m, list, health }) }; }
  else data = await api.call('GET', 'api/admin/all');
  cache = { at: Date.now(), data }; return data;
}

export async function adminPage(root, tab = '', arg = null) {
  root.innerHTML = `${adminTabs(tab)}<p class="muted">Loading the admin dashboard…</p>`;
  let d; try { d = await load(); }
  catch (e) { root.innerHTML = `${adminTabs(tab)}<div class="card"><h2>Admin dashboard</h2><p class="bad">${esc(e.message)}</p><p class="muted">The admin dashboard is for the email addresses listed in <code>ADMIN_EMAILS</code> on the server.</p></div>`; return; }
  const head = (t, sub) => `${adminTabs(tab)}<div class="page-h adminh"><div><p class="eyebrow">Admin</p><h1>${t}</h1><p class="muted sm">${sub ?? (d.local ? (d.sample ? '<b>Example data:</b> 10 made-up families, to show what the dashboard looks like in use. Nothing here is real.' : '<b>Preview:</b> numbers from the families stored in this browser. On the live site this shows every family.') : `Live data · updated ${new Date(cache.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`)}</p></div><div class="cta">${d.local ? `<label class="chk samplechk"><input type="checkbox" data-sample${d.sample ? ' checked' : ''}> Show example data (10 made-up families)</label>` : ''}<button class="btn sm ghost" data-refresh>↻ Refresh</button></div></div>`;
  const pages = { '': overview, attention: attentionAll, members: arg ? member : membersPage, learning: learningPage, health, comms, voices };
  await (pages[tab] || overview)(root, d, head, arg);
  const sw = $('[data-sample]', root); if (sw) sw.onchange = async () => { try { localStorage.setItem(SAMPLE_KEY, sw.checked ? '1' : '0'); } catch { /* private mode */ } cache = null; await adminPage(root, tab, tab === 'members' ? null : arg); };
  const r = $('[data-refresh]', root); if (r) r.onclick = async () => { cache = null; await adminPage(root, tab, arg); toast('Updated'); };
}

/* ---------- overview ---------- */
function flagList(flags, max = 50) {
  if (!flags.length) return '<p class="good">✅ Nothing needs your attention right now.</p>';
  const ico = { urgent: '🔴', warn: '🟠', info: '🔵' };
  return `<ul class="flags">${flags.slice(0, max).map(f => `<li class="flag f-${f.level}"><span class="fi" aria-hidden="true">${ico[f.level]}</span><div><b>${esc(f.title)}</b> <small class="muted">${esc(f.area)}</small><br><span class="sm">${esc(f.detail)}</span></div>${f.link ? `<a class="btn sm ghost" href="${esc(f.link.href)}">${esc(f.link.label)}</a>` : ''}</li>`).join('')}</ul>${flags.length > max ? `<p class="muted sm">…and ${flags.length - max} more.</p>` : ''}`;
}
function overview(root, d, head) {
  const { m, trends: t, flags } = d; const k = m.kpis; const n = l => flags.filter(f => f.level === l).length;
  root.innerHTML = `${head('KitePrep dashboard')}
  <section class="card attn"><h2>Needs your attention <small class="muted">${n('urgent')} urgent · ${n('warn')} to look at · ${n('info')} for information</small></h2>${flagList(flags, 12)}${flags.length > 12 ? '<p><a class="link" href="#/admin/attention">See everything that needs attention</a></p>' : ''}</section>
  <section class="atiles">${tile(k.signupsToday, 'Sign-ups today', `${k.signups7} this week · ${delta(t.change.signups)}`)}${tile(k.trialsActive, 'In free trial', `${k.trialsEndedUnpaid} ended without paying`)}${tile(k.paying, 'Paying families', k.conversion == null ? 'conversion: not enough data yet' : `${k.conversion}% of trials convert`)}${tile(money(k.mrr), 'Monthly recurring revenue', `${money(k.revenue30)} paid in the last 30 days`)}
    ${tile(k.pupils, 'Pupils', `${k.activeToday} learned today`)}${tile(k.active7, 'Active pupils (7 days)', delta(t.change.active))}${tile(t.retention.pct == null ? '—' : t.retention.pct + '%', 'Still learning after 4 weeks', `${t.retention.active} of ${t.retention.base} families who joined 4+ weeks ago`)}${tile(t.churn.cancelled30, 'Cancelled (30 days)', t.churn.pct == null ? '' : `${t.churn.pct}% of paying families`)}</section>
  <div class="two">${card('New sign-ups', columns(t.weeks.map(w => ({ label: `Week of ${wk(w.start)}`, n: w.signups })), { name: 'Sign-ups per week, last 12 weeks', first: '12 weeks ago', last: 'this week' }), 'per week')}
    ${card('Active pupils', columns(t.weeks.map(w => ({ label: `Week of ${wk(w.start)}`, n: w.active })), { name: 'Pupils who learned each week', first: '12 weeks ago', last: 'this week' }), 'who learned each week')}</div>
  <div class="two">${card('Learning time', columns(t.weeks.map(w => ({ label: `Week of ${wk(w.start)}`, n: w.hours })), { name: 'Hours of learning per week', fmt: h => `${h} hours`, first: '12 weeks ago', last: 'this week' }), 'hours per week, all pupils')}
    ${card('Revenue', columns(t.months.map(x => ({ label: x.label, n: x.revenue })), { name: 'Payments received per month', fmt: money }), 'payments received per month')}</div>
  <div class="two">${card('Trial funnel', hbars(m.funnel), 'families who signed up in the last 30 days')}${card('Families by status', hbars(t.statuses.map(s => ({ label: s.label, n: s.n })), { of: m.kpis.families }))}</div>
  <div class="two">${card('Paying plans', hbars(m.plans.map(p => ({ label: p.plan, n: p.n, pct: false }))))}${card('Readiness levels', hbars(m.levels.map(x => ({ label: `Level ${x.lvl}: ${lvl(x.lvl).name}`, n: x.n, dot: lvl(x.lvl).colour, pct: false }))), 'from trial readiness reports')}</div>
  <p class="muted sm">Revenue is estimated from plan prices (yearly plans spread over 12 months); Stripe is the source of truth for payments. AI cost is estimated at $0.04 per working check (${m.ai.ai7} this week, about $${m.ai.estCostUsd7}).</p>`;
}

/* ---------- members ---------- */
const mstate = { q: '', status: '', activity: '', sort: 'new' };
const statusChip = s => `<span class="chip st-${s.replace(/\s/g, '-')}">${esc(STATUS_LABEL[s] || s)}</span>`;
function membersPage(root, d, head) {
  const all = d.list; const now = Date.now();
  const draw = () => {
    const q = mstate.q.trim().toLowerCase();
    let list = all.filter(x => (!q || `${x.name} ${x.email} ${x.kids.map(k => k.name).join(' ')}`.toLowerCase().includes(q)) && (!mstate.status || (mstate.status === 'new30' ? x.days <= 30 : mstate.status === 'old90' ? x.days > 90 : x.status === mstate.status)) && (!mstate.activity || x.activity === mstate.activity));
    const sorts = { new: (a, b) => b.created - a.created, old: (a, b) => a.created - b.created, active: (a, b) => (b.lastLearned || 0) - (a.lastLearned || 0), seen: (a, b) => (b.lastSeen || 0) - (a.lastSeen || 0), mrr: (a, b) => b.mrr - a.mrr, time: (a, b) => b.mins30 - a.mins30 };
    list = list.slice().sort(sorts[mstate.sort]);
    $('[data-mlist]', root).innerHTML = `<p class="muted sm">${list.length} of ${all.length} families</p><div class="scrollx"><table class="atable mtable"><thead><tr><th>Joined</th><th>Parent</th><th>Status</th><th>Children</th><th>Last learned</th><th>30 days</th><th></th></tr></thead><tbody>
      ${list.map(x => `<tr data-open="${x.id}" tabindex="0"><td>${date(x.created)}<br><small class="muted">${x.days === 0 ? 'today' : `${x.days} day${x.days === 1 ? '' : 's'} ago`}</small></td><td><b>${esc(x.name)}</b>${x.verified ? '' : ' <span class="chip c-due" title="Email not confirmed">unconfirmed</span>'}<br><small class="muted">${esc(x.email)}</small></td>
        <td>${statusChip(x.status)}${x.plan ? `<br><small class="muted">${esc(x.plan)}${x.mrr ? ` · ${money(x.mrr)}/mo` : ''}</small>` : x.status === 'trial' ? `<br><small class="muted">ends ${rel(x.trialEnds)}</small>` : ''}</td>
        <td>${x.kids.map(k => `${esc(k.name)} <small class="muted">Y${k.year}</small>`).join('<br>') || '<span class="muted">none yet</span>'}</td>
        <td>${x.lastLearned ? rel(x.lastLearned) : '—'}<br><small class="act a-${x.activity.replace(/\s/g, '-')}">${esc(x.activity)}</small></td><td>${x.mins30} min</td><td><a class="btn sm ghost" href="#/admin/members/${x.id}">Open</a></td></tr>`).join('') || '<tr><td colspan="7" class="muted">No families match.</td></tr>'}</tbody></table></div>`;
    $$('[data-open]', root).forEach(r => { const go = () => { location.hash = `#/admin/members/${r.dataset.open}`; }; r.onclick = e => { if (!e.target.closest('a')) go(); }; r.onkeydown = e => { if (e.key === 'Enter') go(); }; });
  };
  const c = s => all.filter(x => x.status === s).length;
  root.innerHTML = `${head('Members')}
    <section class="atiles">${tile(all.length, 'Families', `${all.reduce((t, x) => t + x.kids.length, 0)} children`)}${tile(all.filter(x => x.days < 7).length, 'New this week', `${all.filter(x => x.days <= 30).length} in 30 days`)}${tile(c('active') + c('cancelling') + c('past_due'), 'Paying', `${c('past_due')} payment failing · ${c('cancelling')} cancelling`)}${tile(c('trial'), 'In free trial', `${c('trial ended')} trials ended unpaid · ${c('cancelled')} cancelled`)}</section>
    <section class="card"><div class="mfilters form"><label>Search<input type="search" data-q placeholder="Name, email or child" value="${esc(mstate.q)}"></label>
      <label>Show<select data-status><option value="">Everyone</option><option value="new30">New (last 30 days)</option><option value="old90">Members for over 90 days</option>${Object.entries(STATUS_LABEL).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <label>Activity<select data-activity><option value="">Any</option><option value="active">Active (learned this week)</option><option value="quiet">Quiet (8 to 30 days)</option><option value="inactive">Inactive (over 30 days)</option><option value="not started">Child not started</option><option value="no child">No child added</option></select></label>
      <label>Sort<select data-sort><option value="new">Newest first</option><option value="old">Oldest first</option><option value="active">Last learned</option><option value="seen">Last signed in</option><option value="mrr">Monthly revenue</option><option value="time">Learning time (30 days)</option></select></label>
      <button class="btn sm" data-csv>⬇ Download spreadsheet</button></div><div data-mlist></div></section>`;
  for (const [sel, key] of [['[data-status]', 'status'], ['[data-activity]', 'activity'], ['[data-sort]', 'sort']]) { const el = $(sel, root); el.value = mstate[key]; el.onchange = () => { mstate[key] = el.value; draw(); }; }
  $('[data-q]', root).oninput = e => { mstate.q = e.target.value; draw(); };
  $('[data-csv]', root).onclick = () => download(`kiteprep-members-${new Date(now).toISOString().slice(0, 10)}.csv`, membersCsv(all));
  draw();
}
async function member(root, d, head, id) {
  const x = d.list.find(m => m.id === id);
  let full = null; if (!d.local) { try { full = await api.call('GET', `api/admin/family/${encodeURIComponent(id)}`); } catch (e) { root.innerHTML = `${adminTabs('members')}<div class="card"><p class="bad">${esc(e.message)}</p><a class="link" href="#/admin/members">Back to members</a></div>`; return; } }
  if (!x && !full) { root.innerHTML = `${adminTabs('members')}<div class="card"><p>That family wasn’t found.</p><a class="link" href="#/admin/members">Back to members</a></div>`; return; }
  const f = full?.family; const mm = full?.member || x; const kids = full?.children || x.kids.map(k => ({ ...k, mins: null, correct: null }));
  const flags = d.flags.filter(fl => fl.link?.href === `#/admin/members/${id}`);
  const row = (k, v) => v === '' || v == null ? '' : `<tr><th>${k}</th><td>${v}</td></tr>`;
  root.innerHTML = `${head(`${esc(mm.name)}`, `<a class="link" href="#/admin/members">← All members</a> · ${esc(mm.email)}`)}
    ${flags.length ? `<section class="card attn">${flagList(flags.map(({ link, ...fl }) => fl))}</section>` : ''}
    <div class="two"><section class="card"><h3>Account</h3><table class="kvt">${row('Status', statusChip(mm.status))}${row('Plan', mm.plan ? `${esc(mm.plan)}${mm.mrr ? ` · ${money(mm.mrr)}/month` : ''}` : '')}${row('Joined', `${date(mm.created)} (${mm.days} day${mm.days === 1 ? '' : 's'} ago)`)}
      ${row('Free trial', mm.status === 'trial' ? `ends ${date(mm.trialEnds)} (${rel(mm.trialEnds)})` : '')}${row('Renews', f?.renewsAt && !f.cancelAt && mm.plan ? date(f.renewsAt) : '')}${row('Cancels', mm.cancelAt ? date(mm.cancelAt) : '')}${row('Card', f?.payment ? esc(f.payment) : '')}
      ${row('Email', `${esc(mm.email)} ${mm.verified ? '<span class="chip c-good">confirmed</span>' : '<span class="chip c-due">not confirmed</span>'}`)}${row('Last signed in', mm.lastSeen ? rel(mm.lastSeen) : '—')}${row('Last learned', mm.lastLearned ? rel(mm.lastLearned) : '—')}${row('Learning (30 days)', `${mm.mins30} min`)}${row('Skills Studio reports', full ? full.skillReports : '')}</table></section>
    <section class="card"><h3>Support actions</h3>${d.local ? '<p class="muted">Available on the live site.</p>' : `<div class="actlist">
      <a class="btn sm" href="mailto:${esc(mm.email)}">✉️ Email ${esc(mm.name.split(' ')[0])}</a>
      <button class="btn sm" data-act="reset-link">🔑 Send a password reset link</button>
      ${mm.verified ? '' : '<button class="btn sm" data-act="verify-link">📧 Resend the confirm-email link</button>'}
      ${mm.status === 'trial' ? '<button class="btn sm" data-act="extend-trial" data-days="3">⏳ Extend the free trial by 3 days</button><button class="btn sm" data-act="extend-trial" data-days="7">⏳ Extend by 7 days</button>' : ''}</div>
      <p class="muted sm">Passwords are never shown to anyone, including admins. A reset link lets the parent choose a new one; it works for 1 hour.</p>`}</section></div>
    ${card('Children', `<div class="scrollx"><table class="atable"><thead><tr><th>Name</th><th>Year</th><th>Questions</th><th>Accuracy</th><th>Time</th><th>Last learned</th><th>Setting</th><th>Readiness</th></tr></thead><tbody>${kids.map(k => `<tr><td><b>${esc(k.name)}</b></td><td>${k.year}</td><td>${k.answers}</td><td>${k.correct != null && k.answers ? Math.round(k.correct / k.answers * 100) + '%' : '—'}</td><td>${k.mins != null ? k.mins + ' min' : '—'}</td><td>${k.last ? rel(k.last) : '—'}</td><td>${k.setting === 'home' ? 'Home school' : k.setting === 'school' ? 'Main school' : '—'}</td><td>${k.level ? `L${k.level.lvl || k.level}` : '—'}</td></tr>`).join('') || '<tr><td colspan="8" class="muted">No children added.</td></tr>'}</tbody></table></div>`)}
    ${full ? `<div class="two">${card('Payments', full.invoices.length ? `<table class="atable"><tbody>${full.invoices.map(i => `<tr><td>${date(i.created_at)}</td><td>${esc(i.description || i.number || '')}</td><td>${money(i.amount_pence / 100)}</td><td>${esc(i.status)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No payments yet.</p>')}
      ${card('Emails sent', full.emails.length ? `<table class="atable"><tbody>${full.emails.map(e => `<tr><td>${rel(e.created_at)}</td><td>${esc(e.subject)}</td><td>${e.status === 'sent' ? '✓' : `<span class="bad">${esc(e.status)}</span>`}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">None yet.</p>')}</div>
      ${full.errors.length ? card('Errors this family hit', `<table class="atable"><tbody>${full.errors.map(e => `<tr><td>${rel(e.created_at)}</td><td>${esc(e.source)}</td><td>${esc(e.message)}</td><td>${esc(e.url || '')}</td></tr>`).join('')}</tbody></table>`) : ''}` : ''}`;
  $$('[data-act]', root).forEach(b => b.onclick = async () => {
    const act = b.dataset.act; const days = +b.dataset.days || 0;
    const msg = { 'reset-link': `Email ${mm.email} a link to choose a new password?`, 'verify-link': `Email ${mm.email} a new link to confirm their email address?`, 'extend-trial': `Give ${mm.name} ${days} more days of free trial?` }[act];
    if (!(await ask(msg, { ok: 'Yes, do it', title: 'Please confirm' }))) return;
    b.disabled = true; try { const r = await api.call('POST', `api/admin/family/${encodeURIComponent(id)}/${act}`, days ? { days } : {}); toast(act === 'extend-trial' ? `Trial now ends ${date(r.trialEnds)} ✓` : r.already ? 'Already confirmed' : r.sent ? `Sent to ${r.to} ✓` : 'Logged, but email isn’t set up on the server', r.sent || act === 'extend-trial' || r.already ? '' : 'bad'); cache = null; if (act === 'extend-trial') await adminPage(root, 'members', id); }
    catch (e) { toast(e.message, 'bad'); } finally { b.disabled = false; } });
}

/* ---------- learning ---------- */
function learningPage(root, d, head) {
  const L = d.learning; const h = d.health;
  root.innerHTML = `${head('Learning')}
    <section class="atiles">${tile(L.answers30.toLocaleString('en-GB'), 'Questions answered', 'last 30 days')}${tile(L.pupils30, 'Pupils learning', 'last 30 days')}${tile(L.subjects.reduce((t, s) => t + s.hours, 0).toFixed(1), 'Hours of learning', 'last 30 days')}${h ? tile(h.skillReports30, 'Skills Studio checks saved', 'last 30 days') : ''}</section>
    <div class="two">${card('Subjects', hbars(L.subjects.map(s => ({ label: s.label, n: s.n, pct: false, note: s.acc == null ? '' : `${s.acc}% right · ${s.hours} h` })), { fmt: n => n.toLocaleString('en-GB') }), 'questions answered, last 30 days')}
      ${card('When pupils learn', columns(L.hours.map(x => ({ label: `${String(x.h).padStart(2, '0')}:00 to ${String((x.h + 1) % 24).padStart(2, '0')}:00`, n: x.n })), { name: 'Questions answered by hour of the day', first: 'midnight', last: '11pm' }), 'questions by hour of the day')}</div>
    <div class="two">${card('Hardest topics', L.weakest.length ? hbars(L.weakest.map(t => ({ label: `${t.subject}: ${t.title}`, n: t.acc, pct: false, note: `of ${t.n}` })), { fmt: n => n + '% right' }) : '<p class="muted">Shown once a topic has 20 or more answers.</p>', 'lowest share right (20+ answers) · worth a new video or more practice')}
      ${card('Most practised topics', hbars(L.busiest.map(t => ({ label: `${t.subject}: ${t.title}`, n: t.n, pct: false, note: t.acc == null ? '' : `${t.acc}% right` }))), 'last 30 days')}</div>
    <div class="three">${card('Year groups', hbars(L.years.map(y => ({ ...y, pct: false }))))}${card('Target tests', hbars(L.exams.map(y => ({ ...y, pct: false }))))}${card('School setting', hbars(L.settings.map(y => ({ ...y, pct: false }))))}</div>`;
}

/* ---------- health ---------- */
async function health(root, d, head) {
  if (d.local && !d.sample) { root.innerHTML = `${head('Health')}<section class="card"><p>Server health (speed, errors, backups, email and payment set-up) is shown on the live site. This preview runs in your browser without a server.</p></section>`; return; }
  const h = d.health; const errs = d.local ? { errors: [{ created_at: Date.now() - 5 * 3600e3, source: 'browser', message: 'Example: TypeError on the timetable page', detail: 'Example error (made up)', url: '#/kid' }], week: [{ source: 'browser', n: 1 }] } : await api.call('GET', 'api/admin/errors').catch(() => ({ errors: [], week: [] }));
  const ok = (v, yes, no) => `<li class="${v ? 'good' : 'bad'}">${v ? '✅' : '⚠️'} ${v ? yes : no}</li>`;
  const up = s => s > 86400 ? `${Math.floor(s / 86400)} days` : s > 3600 ? `${Math.floor(s / 3600)} hours` : `${Math.floor(s / 60)} minutes`;
  root.innerHTML = `${head('Health')}
    <section class="atiles">${tile(h.requests.n, 'Requests (last hour)', `${h.requests.errors} failed`)}${tile(`${h.requests.avg} ms`, 'Average response', `1 in 20 slower than ${h.requests.p95} ms`)}${tile(h.errors24.server + h.errors24.browser, 'Errors (24 hours)', `${h.errors24.server} server · ${h.errors24.browser} in browsers`)}${tile(h.backup.last ? rel(h.backup.last) : 'none', 'Last backup', `${h.backup.count} kept${h.backup.enabled ? '' : ' · nightly backups run on the live server'}`)}</section>
    <div class="two"><section class="card"><h3>Services</h3><ul class="okl">${ok(h.integrations.email, 'Email sending is on', 'Email is off: set RESEND_API_KEY (welcome, password reset and report emails are only logged)')}${ok(h.integrations.stripe, 'Payments (Stripe) are on', 'Payments are off: set STRIPE_SECRET_KEY')}${ok(h.integrations.ai, 'AI helper is on', 'AI helper is off: set ANTHROPIC_API_KEY (built-in fallbacks are used)')}${ok(h.integrations.publicUrl, 'Public web address is set', 'PUBLIC_URL isn’t set: links in scheduled emails can’t be made')}${ok(h.integrations.admins, `${h.integrations.admins} admin${h.integrations.admins === 1 ? ' gets' : 's get'} the daily summary`, 'No ADMIN_EMAILS set')}</ul></section>
      <section class="card"><h3>Server</h3><table class="kvt"><tr><th>Running for</th><td>${up(h.uptimeS)}</td></tr><tr><th>Memory</th><td>${h.memMB} MB</td></tr><tr><th>Database</th><td>${h.dbMB} MB</td></tr><tr><th>Node.js</th><td>${esc(h.node)}</td></tr><tr><th>Signed in now</th><td>${h.sessions} session${h.sessions === 1 ? '' : 's'} · ${h.signins24} sign-in${h.signins24 === 1 ? '' : 's'} in 24 hours</td></tr>
        <tr><th>Stored</th><td>${h.tables.families} families · ${h.tables.children} children · ${h.tables.answers.toLocaleString('en-GB')} answers · ${h.tables.boards} whiteboards · ${h.tables.emails} emails</td></tr><tr><th>Question library</th><td>${h.library.live} live · ${h.library.draft} draft</td></tr></table></section></div>
    ${card('🐞 Errors', errs.errors.length ? `<div class="scrollx"><table class="atable"><thead><tr><th>When</th><th>Where</th><th>Error</th><th>Page</th></tr></thead><tbody>${errs.errors.slice(0, 50).map(e => `<tr><td>${rel(e.created_at)}</td><td>${esc(e.source)}</td><td><details><summary>${esc(e.message)}</summary><pre class="sm">${esc(e.detail || '')}</pre></details></td><td>${esc(e.url || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No errors recorded. 🎉</p>', `last 7 days: ${errs.week.map(w => `${w.n} ${esc(w.source)}`).join(' · ') || 'none'}`)}
    <p class="muted sm">Speed figures cover the last hour since the server last started. Backups are copies of the database made every night; copy the backups folder off the server too (see docs/DEPLOY.md).</p>`;
}

/* ---------- voices: each tutor's fixed ElevenLabs voice ---------- */
const SAMPLE = { pip: 'Hello! I’m Pip. Let’s plan today’s lessons together.', amara: 'Hi, I’m Amara. Let’s find the quickest way to solve this, and show our working.', kai: 'Hello, I’m Kai. What a brilliant word! Let’s read the passage again.', aisha: 'Hi, I’m Aisha. Can you spot the pattern? Let’s crack the code.', rosa: 'Hello, I’m Rosa. Take your time. Turn the shape in your head, step by step.' };
async function voices(root, d, head) {
  const log = d.local ? { enabled: false, model: MODEL, cacheMB: 0, cast: Object.entries(CAST).map(([id, c]) => ({ id, ...c, voiceId: null, fingerprint: '—', lines: 0, ready: false })) } : await api.call('GET', 'api/admin/voices');
  const n = log.cast.filter(c => c.ready).length;
  root.innerHTML = `${head('Voices', 'Each tutor has one fixed voice. Every line is made once and saved, so a tutor always sounds exactly the same.')}
    <section class="atiles">${tile(`${n} of ${log.cast.length}`, 'Tutors with their own voice', log.enabled ? 'the rest use the device voice' : 'ElevenLabs isn’t connected yet')}${tile(log.cast.reduce((t, c) => t + c.lines, 0).toLocaleString('en-GB'), 'Lines saved', `${log.cacheMB} MB on the server`)}${tile(esc(log.model), 'Voice model', 'fixed, so voices never drift')}</section>
    ${log.enabled ? '' : `<section class="card"><h3>⚠️ Not connected yet</h3><p>Tutors are using the device’s own voices. To give each tutor their ElevenLabs voice, set these on the server (never in the website code):</p><ul><li><code>ELEVENLABS_API_KEY</code>: your ElevenLabs API key</li><li><code>ELEVENLABS_VOICE_PIP</code>, <code>_AMARA</code>, <code>_KAI</code>, <code>_AISHA</code>, <code>_ROSA</code>: the voice ID you choose for each tutor in the ElevenLabs voice library</li></ul><p class="muted sm">See docs/DEPLOY.md. Once set, each tutor below shows ✅ and a “Play sample” button.</p></section>`}
    <section class="card"><h3>🎙️ Voice log</h3><div class="scrollx"><table class="atable"><thead><tr><th>Tutor</th><th>Character</th><th>Voice ID</th><th>Settings (locked)</th><th class="num">Lines saved</th><th>Version</th><th></th></tr></thead><tbody>
    ${log.cast.map(c => `<tr><td><b>${esc(c.name)}</b><br><span class="muted sm">${esc(c.role)}</span></td><td class="sm">${esc(c.brief)}</td><td>${c.voiceId ? `<code>${esc(c.voiceId)}</code>` : '<span class="muted">not chosen</span>'}</td>
      <td class="sm">stability ${c.settings.stability} · similarity ${c.settings.similarity_boost} · style ${c.settings.style} · speed ${c.settings.speed} · seed ${c.seed}</td><td class="num">${c.lines}</td><td><code>${esc(c.fingerprint)}</code></td>
      <td>${c.ready ? `<button class="btn sm" data-play="${c.id}">▶ Play sample</button>` : '<span class="muted sm">device voice</span>'}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted sm">“Version” is a fingerprint of the voice ID, model and settings. If any of them is changed, the tutor gets a new version and new lines are made; nothing changes otherwise.</p></section>`;
  root.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { const w = b.dataset.play; b.disabled = true; sayAs(w, SAMPLE[w] || `Hello, I’m ${CREW[w]?.name || w}.`, { onend: () => { b.disabled = false; }, device: () => { b.disabled = false; toast('That voice couldn’t be played.', 'bad'); } }); });
}

/* ---------- emails & leads ---------- */
async function comms(root, d, head) {
  const m = d.m;
  if (d.local) { root.innerHTML = `${head('Emails & leads')}<section class="card"><p>The email log and free readiness check leads are shown on the live site.</p></section>`; return; }
  const [emails, leads] = await Promise.all([api.call('GET', 'api/admin/emails').then(r => r.emails).catch(() => []), api.call('GET', 'api/admin/leads').catch(() => null)]);
  root.innerHTML = `${head('Emails & leads')}
    <section class="atiles">${tile(m.email.sent7, 'Emails sent (7 days)', m.email.failed7 ? `<span class="bad">${m.email.failed7} not sent</span>` : 'none failed')}${leads ? `${tile(leads.total, 'Free checks emailed', `${leads.last30} in 30 days`)}${tile(leads.signedUp, 'Then started a trial', leads.total ? `${Math.round(leads.signedUp / leads.total * 100)}% of them` : '')}${tile(leads.tips, 'Want 11+ tips', 'opted in to occasional emails')}` : ''}</section>
    ${card('Emails by type', hbars(m.email.byKind.map(x => ({ label: x.kind, n: x.sent, pct: false, note: x.failed ? `${x.failed} not sent` : '' }))), 'last 7 days · "not-configured" means RESEND_API_KEY isn’t set')}
    ${card('✉️ Email log', `<div class="scrollx"><table class="atable"><thead><tr><th>When</th><th>Type</th><th>To</th><th>Subject</th><th>Status</th></tr></thead><tbody>${emails.map(e => `<tr><td>${rel(e.created_at)}</td><td>${esc(e.kind)}</td><td>${esc(e.to_addr)}</td><td>${esc(e.subject)}</td><td>${e.status === 'sent' ? '✓ sent' : `<span class="bad">${esc(e.status)}</span>`}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No emails yet.</td></tr>'}</tbody></table></div>`, 'last 100')}
    ${leads?.recent?.length ? card('🧭 Free readiness check leads', `<div class="scrollx"><table class="atable"><thead><tr><th>When</th><th>Email</th><th>Year</th><th>Test</th><th>Result</th><th>Tips</th></tr></thead><tbody>${leads.recent.map(l => `<tr><td>${rel(l.created_at)}</td><td>${esc(l.email)}</td><td>${l.year}</td><td>${esc(l.exam)}</td><td>${esc(l.overall)}</td><td>${l.tips ? '✓' : ''}</td></tr>`).join('')}</tbody></table></div>`, 'parents who asked for their report by email') : ''}`;
}

/* ---------- everything that needs attention ---------- */
async function attentionAll(root, d, head) { root.innerHTML = `${head('Needs your attention')}<section class="card attn">${flagList(d.flags, 500)}</section>`; }
