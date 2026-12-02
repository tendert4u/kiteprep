// Admin dashboard (#/admin): sign-ups, trial funnel, conversion, revenue, pupil activity, readiness levels,
// AI usage and cost, email delivery, families to contact. Server mode: live data for ADMIN_EMAILS users.
// Local demo mode: the same dashboard computed from the families stored in this browser.
import { esc } from './util.js';
import * as st from './store.js';
import * as api from './api.js';
import { adminMetrics } from './admin.js';
import { READINESS_LEVELS } from './trial.js';
import { date, rel, toast } from './ui.js';
import { adminTabs } from './librarypage.js';

const money = v => '£' + (Math.round(v * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
const tile = (v, l, sub = '') => `<div class="atile"><b>${v}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
/** Horizontal bars, one series (one hue), value labels in text ink, hover title on each bar, and a table underneath. */
function hbars(rows, { of = null } = {}) {
  const max = Math.max(1, ...rows.map(r => r.n)); const top = of ?? rows[0]?.n ?? 0;
  return `<div class="hbars" role="table">${rows.map(r => `<div class="hb" role="row" title="${esc(r.label)}: ${r.n}${top ? ` (${Math.round(r.n / Math.max(1, top) * 100)}% of ${of != null ? 'total' : 'sign-ups'})` : ''}">
    <span class="hb-l" role="cell">${r.dot ? `<i class="dot" style="background:${r.dot}"></i>` : ''}${esc(r.label)}</span><span class="hb-t" role="cell"><i style="width:${r.n / max * 100}%"></i></span><b role="cell">${r.n}${top && r.pct !== false ? ` <small>${Math.round(r.n / Math.max(1, top) * 100)}%</small>` : ''}</b></div>`).join('')}</div>`;
}
/** Sign-ups per day: a single-series column chart with a hover title per day. */
function columns(days) {
  const max = Math.max(1, ...days.map(d => d.n));
  return `<div class="cols" aria-label="Sign-ups per day, last 30 days">${days.map(d => `<span title="${new Date(d.day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}: ${d.n} sign-up${d.n === 1 ? '' : 's'}"><i style="height:${d.n / max * 100}%"></i></span>`).join('')}</div>
    <div class="cols-x"><span>${date(days[0].day)}</span><span>today</span></div>`;
}
function localInput() {
  const S = st.state(); const famIds = Object.keys(S.families || {});
  return { families: famIds.map(id => { const f = S.families[id]; const u = Object.values(S.users || {}).find(x => x.familyId === id); return { id, name: f.parentName, email: f.email || u?.email || '', created: f.created || Date.now(), demo: false, plan: { ...f.plan }, extraSeats: f.plan.extraSeats || 0, addOns: f.plan.addOns || [] }; }),
    children: Object.values(S.children || {}).map(c => ({ id: c.id, familyId: c.familyId, name: c.name, year: c.year, created: c.created, doc: c })), emails: [], checks: [], invoices: famIds.flatMap(id => (S.families[id].invoices || []).map(i => ({ amount: i.amount, status: String(i.status).toLowerCase(), at: i.date }))) };
}
export async function adminPage(root) {
  root.innerHTML = '<p class="muted">Loading the admin dashboard…</p>';
  let m, emails = [], errs = { errors: [], week: [] }, leads = null, local = !st.serverMode();
  try { if (local) m = adminMetrics(localInput()); else { m = await api.call('GET', 'api/admin/overview'); emails = (await api.call('GET', 'api/admin/emails')).emails; errs = await api.call('GET', 'api/admin/errors').catch(() => errs); leads = await api.call('GET', 'api/admin/leads').catch(() => null); } }
  catch (e) { root.innerHTML = `<div class="card"><h2>Admin dashboard</h2><p class="bad">${esc(e.message)}</p><p class="muted">The admin dashboard is for the email addresses listed in <code>ADMIN_EMAILS</code> on the server.</p></div>`; return; }
  const k = m.kpis; const lvl = l => READINESS_LEVELS.find(x => x.lvl === l);
  root.innerHTML = `${adminTabs('')}<div class="page-h"><p class="eyebrow">Admin</p><h1>Studywise dashboard</h1><p class="muted">${local ? '<b>Local preview:</b> computed from the families stored in this browser (demo families are included here, but excluded on the live server). On the server this shows every family.' : `Live data · updated ${new Date(m.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. A summary is emailed to admins at 8am, and each new sign-up sends an alert.`}</p></div>
  <section class="atiles">${tile(k.signupsToday, 'Sign-ups today', `${k.signups7} this week · ${k.signups30} in 30 days`)}${tile(k.trialsActive, 'In free trial', `${k.trialsEndedUnpaid} ended without paying`)}${tile(k.paying, 'Paying families', k.conversion == null ? 'conversion: not enough data' : `${k.conversion}% of trials convert`)}${tile(money(k.mrr), 'Monthly recurring revenue', `${money(k.revenue30)} paid in 30 days`)}
    ${tile(k.pupils, 'Pupils', `${k.activeToday} learned today`)}${tile(k.active7, 'Active pupils (7 days)', `${k.minsPerActivePupil7} min each on average`)}${tile(m.ai.ai7, 'AI checks (7 days)', `about $${m.ai.estCostUsd7}`)}${tile(m.email.sent7, 'Emails sent (7 days)', m.email.failed7 ? `<span class="bad">${m.email.failed7} failed</span>` : 'none failed')}</section>
  <div class="two">
    <section class="card"><h3>Trial funnel <small class="muted">families who signed up in the last 30 days</small></h3>${hbars(m.funnel)}</section>
    <section class="card"><h3>Readiness levels <small class="muted">from trial readiness reports</small></h3>${hbars(m.levels.map(x => ({ label: `Level ${x.lvl}: ${lvl(x.lvl).name}`, n: x.n, dot: lvl(x.lvl).colour, pct: false })))}<p class="muted sm">${m.levels.reduce((t, x) => t + x.n, 0)} report${m.levels.reduce((t, x) => t + x.n, 0) === 1 ? '' : 's'} so far.</p></section>
  </div>
  <div class="two">
    <section class="card"><h3>Sign-ups per day <small class="muted">last 30 days</small></h3>${columns(m.signups)}</section>
    <section class="card"><h3>Paying plans</h3>${hbars(m.plans.map(p => ({ label: p.plan, n: p.n, pct: false })))}</section>
  </div>
  <section class="card"><h3>📞 Families to contact <small class="muted">${m.atRisk.length}</small></h3>${m.atRisk.length ? `<table class="atable"><thead><tr><th>Family</th><th>Email</th><th>Why</th></tr></thead><tbody>${m.atRisk.map(r => `<tr><td>${esc(r.family)}</td><td><a class="link" href="mailto:${esc(r.email)}">${esc(r.email)}</a></td><td>${esc(r.why)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Nobody needs a nudge right now.</p>'}</section>
  <section class="card"><h3>Recent families</h3><div class="scrollx"><table class="atable"><thead><tr><th>Signed up</th><th>Parent</th><th>Status</th><th>Plan</th><th>Children</th><th>Last learned</th></tr></thead><tbody>
    ${m.recent.map(f => `<tr><td>${date(f.created)}</td><td><b>${esc(f.name)}</b><br><small class="muted">${esc(f.email)}</small></td><td>${esc(f.status)}${f.trialDay ? ` · day ${f.trialDay}` : ''}</td><td>${esc(f.plan)}${f.mrr ? `<br><small class="muted">${money(f.mrr)}/mo</small>` : ''}</td>
      <td>${f.kids.map(c => `${esc(c.name)} <small class="muted">Y${c.year} · ${c.answers} answers</small>${c.level ? ` <span class="chip" style="background:${lvl(c.level).colour};color:#fff">L${c.level}</span>` : ''}`).join('<br>') || '<span class="muted">none yet</span>'}</td>
      <td>${f.kids.some(c => c.lastActive) ? rel(Math.max(...f.kids.map(c => c.lastActive || 0))) : '—'}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No families yet.</td></tr>'}</tbody></table></div></section>
  ${leads ? `<section class="card"><h3>🧭 Free readiness check <small class="muted">parents who asked for their report by email</small></h3><section class="atiles">${tile(leads.total, 'Reports emailed', `${leads.last30} in the last 30 days`)}${tile(leads.signedUp, 'Then started a trial', leads.total ? `${Math.round(leads.signedUp / leads.total * 100)}% of them` : '')}${tile(leads.tips, 'Want 11+ tips', 'opted in to occasional emails')}</section>${leads.recent.length ? `<div class="scrollx"><table class="atable"><thead><tr><th>When</th><th>Email</th><th>Year</th><th>Test</th><th>Result</th><th>Tips</th></tr></thead><tbody>${leads.recent.map(l => `<tr><td>${rel(l.created_at)}</td><td>${esc(l.email)}</td><td>${l.year}</td><td>${esc(l.exam)}</td><td>${esc(l.overall)}</td><td>${l.tips ? '✓' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}</section>` : ''}
  ${local ? '' : `<section class="card"><h3>🐞 Errors <small class="muted">last 7 days: ${errs.week.map(w => `${w.n} ${esc(w.source)}`).join(' · ') || 'none'}</small></h3>${errs.errors.length ? `<div class="scrollx"><table class="atable"><thead><tr><th>When</th><th>Where</th><th>Error</th><th>Page</th></tr></thead><tbody>${errs.errors.slice(0, 30).map(e => `<tr><td>${rel(e.created_at)}</td><td>${esc(e.source)}</td><td><details><summary>${esc(e.message)}</summary><pre class="sm">${esc(e.detail || '')}</pre></details></td><td>${esc(e.url || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No errors recorded. 🎉</p>'}</section>`}
  ${local ? '' : `<section class="card"><h3>✉️ Email log <small class="muted">last 100</small></h3><div class="scrollx"><table class="atable"><thead><tr><th>When</th><th>Type</th><th>To</th><th>Subject</th><th>Status</th></tr></thead><tbody>${emails.map(e => `<tr><td>${rel(e.created_at)}</td><td>${esc(e.kind)}</td><td>${esc(e.to_addr)}</td><td>${esc(e.subject)}</td><td>${e.status === 'sent' ? '✓ sent' : `<span class="bad">${esc(e.status)}</span>`}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No emails yet.</td></tr>'}</tbody></table></div>
    <p class="muted sm">By type this week: ${m.email.byKind.map(x => `${esc(x.kind)} ${x.sent}${x.failed ? ` (${x.failed} failed)` : ''}`).join(' · ') || 'none'}. "not-configured" means RESEND_API_KEY isn't set on the server.</p></section>`}
  <p class="muted sm">Revenue is estimated from plan prices (yearly plans spread over 12 months); Stripe is the source of truth for payments. AI cost is estimated at $0.04 per working check.</p>`;
  void toast;
}
