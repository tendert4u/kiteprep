// KS2 SATs standard check in the members' area (app.html). The check itself runs in the Kite Club Studio
// (skills.html): these links open it with the child chosen and their school year set, so the report is saved to the
// family's account against that child. This module draws the start card and lists the child's saved KS2 reports.
// Reports are rebuilt from their seed and answers (skills.js), like the studio does.
import { esc } from './util.js';
import { call } from './api.js';
import { buildAssessment, analyse, SUBJECTS, SATS_YEARS } from './skills.js';
import { SATS_OUTCOMES, scaledLabel } from './sats-check.js';

export const ks2Year = c => SATS_YEARS.includes(+c.year) ? +c.year : null;
const range = x => x.lo === x.hi ? scaledLabel(x.lo) : x.hi < 80 ? 'below 80' : `${scaledLabel(x.lo)} to ${scaledLabel(x.hi)}`;
export const SNAPSHOT = 'Each check is just a snapshot from a short assessment. One check is not enough information to make a definite conclusion about a child’s actual level: the picture develops over time, as more checks build up enough information to determine their level.';

/** The start card: two buttons that open the studio check for this child. For a pupil (kid) or a parent. */
export function ks2Card(c, { kid = false } = {}) {
  const y = ks2Year(c);
  if (!y) return `<section class="card ks2card"><h3>📏 KS2 SATs standard check</h3><p class="muted sm">The KS2 check is for Years 3 to 6. ${esc(c.name)} is in Year ${esc(c.year)}, so it isn’t available yet.</p></section>`;
  const link = s => `skills.html#start/sats-${s}/${encodeURIComponent(c.id)}`;
  return `<section class="card ks2card"><div class="row-between"><h3>📏 KS2 SATs standard check</h3><span class="chip">Year ${y} standard</span></div>
    <p class="muted sm">${kid ? `A short timed check like the SATs tests, at the level expected by the end of Year ${y}. Your tutor tells you when to start and when time is nearly up. Ask your grown-up before you start.`
      : `A short timed check set out like the KS2 tests, at the standard expected by the end of Year ${y}${y === 6 ? ' (the end of KS2)' : ''}. The report shows a likely range on the 80 to 120 SATs scale, where 100 meets the expected standard${y < 6 ? ' (a guide only: there are no official tests in Year ' + y + ')' : ''}. It opens in the Kite Club Studio and is saved here under ${esc(c.name)}.`}</p>
    <div class="ks2-go"><a class="btn primary" href="${link('maths')}">🔢 KS2 maths check</a><a class="btn primary" href="${link('english')}">📖 KS2 English check</a></div></section>`;
}

/** Fills el with this child's saved KS2 reports (newest first), with the estimated ranges and links to each report. */
export async function mountKs2Reports(el, c, { kid = false } = {}) {
  el.innerHTML = '<p class="muted sm">Loading KS2 reports…</p>';
  let list;
  try { list = (await call('GET', 'api/skills/reports')).reports.filter(r => r.standard === 'sats' && r.childId === c.id); }
  catch (e) {
    // No KitePrep server (the static preview): the studio keeps reports in this browser, without a link to a child.
    if (e.status === 401) { el.innerHTML = '<p class="muted sm">Log in again to see saved KS2 reports.</p>'; return; }
    try { list = (JSON.parse(localStorage.getItem('kp-studio-reports')) || []).filter(r => r.standard === 'sats' && (r.childId === c.id || (!r.childId && r.name && r.name.toLowerCase() === String(c.name).toLowerCase()))); } catch { list = []; }
  }
  const rows = list.map(r => { try { return { r, a: analyse({ assessment: buildAssessment({ subject: r.subject, year: r.year, seed: r.seed, standard: 'sats' }), responses: r.responses, timing: r.timing }) }; } catch { return null; } }).filter(Boolean).sort((x, y) => y.r.at - x.r.at);
  if (!rows.length) { el.innerHTML = `<p class="muted sm">${kid ? 'No KS2 checks yet. When you finish one, it shows here.' : `No KS2 checks saved for ${esc(c.name)} yet. Finished checks appear here, newest first.`}</p>`; return; }
  el.innerHTML = `<div class="scrollx"><table class="ptable ks2table"><thead><tr><th>Date</th><th>Check</th><th>Likely range on the SATs scale</th><th class="num">Correct</th><th></th></tr></thead><tbody>${rows.map(({ r, a }) => `<tr>
      <td>${new Date(r.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td><td>${SUBJECTS[r.subject].name}, Year ${r.year}</td>
      <td>${a.sats.map(x => `<span class="ks2r">${esc(x.key === 'gps' ? 'Grammar, punctuation, spelling' : x.name)}: <b>${range(x)}</b> <small class="muted">${esc(SATS_OUTCOMES[x.outcome].name)}</small></span>`).join('')}</td>
      <td class="num">${a.correct}/${a.total}</td><td><a class="link" href="skills.html#report/${encodeURIComponent(r.id)}">Open report</a></td></tr>`).join('')}</tbody></table></div>
    ${kid ? '' : `<p class="muted sm">${rows.length >= 3 ? 'Look at the pattern across these checks rather than any single result.' : 'A few checks, some weeks apart, give a much clearer picture than one.'} ${SNAPSHOT}</p>`}`;
}
