// Email templates (email-safe HTML with inline styles). Used by the server; also previewable in the app.
import { esc } from './util.js';
import { BRAND, liveSocial } from './brand.js';
import { TRIAL_DAYS, DAY_PLAN, READINESS_LEVELS } from './trial.js';

const C = { ink: '#18203A', muted: '#5A6482', line: '#DDE3F0', soft: '#F4F6FB', brand: '#3B5BDB' };
const fmt = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const p = t => `<p style="font-size:15px;line-height:1.55;margin:8px 0;color:${C.ink}">${t}</p>`;
const btn = (href, label) => href ? `<p style="margin:18px 0 6px"><a href="${esc(href)}" style="display:inline-block;background:${C.brand};color:#fff;text-decoration:none;font-weight:800;padding:12px 18px;border-radius:12px">${esc(label)}</a></p>` : '';
/** Footer for every email: support address and the social accounts that are live. */
export const footer = () => `<div style="max-width:640px;margin:12px auto 0;font-family:Nunito,Segoe UI,Arial,sans-serif;font-size:12px;color:${C.muted};text-align:center;line-height:1.6">
  ${BRAND.name} · ${BRAND.slogan} · <a href="mailto:${BRAND.support}" style="color:${C.muted}">${BRAND.support}</a>
  ${liveSocial().length ? `<br>Follow us: ${liveSocial().map(s => `<a href="${esc(s.url)}" style="color:${C.muted}">${esc(s.name)}</a>`).join(' · ')}` : ''}
  <br>You're receiving this because you have a ${BRAND.name} account. We never share your child's data.</div>`;
const shell = (eyebrow, title, body) => `<div style="font-family:Nunito,Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;color:${C.ink};border:1px solid ${C.line};border-radius:16px;overflow:hidden">
  <div style="background:${C.brand};color:#fff;padding:20px 24px"><div style="font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.85">${eyebrow}</div><div style="font-size:24px;font-weight:800;margin-top:4px">${title}</div></div>
  <div style="padding:20px 24px">${body}</div></div>`;
export const withFooter = html => html + footer();

/* ---------- welcome ---------- */
/** The sign-in details box for the welcome email. Never contains the password. */
export function loginBox({ email = '', loginUrl = '', forgotUrl = '' }) {
  const row = (k, v) => `<tr><td style="padding:4px 12px 4px 0;font-size:14px;color:${C.muted};white-space:nowrap;vertical-align:top">${k}</td><td style="padding:4px 0;font-size:14px">${v}</td></tr>`;
  return `<div style="background:${C.soft};border:1px solid ${C.line};border-radius:12px;padding:14px 16px;margin:18px 0">
    <div style="font-size:16px;font-weight:800;margin-bottom:6px">🔑 Your login details: keep this email</div>
    <table role="presentation" style="border-collapse:collapse">
      ${row('Sign in at', loginUrl ? `<a href="${esc(loginUrl)}" style="color:${C.brand};font-weight:700">${esc(loginUrl.replace(/^https?:\/\//, '').replace(/#.*$/, ''))}</a>` : 'the KitePrep website')}
      ${email ? row('Your email', `<b>${esc(email)}</b>`) : ''}
      ${row('Your password', 'The one you chose when you signed up. For your security we never send passwords by email.')}
      ${row('Forgotten it?', forgotUrl ? `<a href="${esc(forgotUrl)}" style="color:${C.brand};font-weight:700">Reset your password here</a>: we\'ll email you a link that works for 1 hour.` : 'Choose “Forgotten your password?” on the sign-in page.')}
      ${row('Children', 'Children don\'t need a password. They open their school from your account and enter the 4-digit PIN you set for them. You can change a PIN at any time in your parent area.')}
    </table></div>`;
}
export function welcomeEmail({ parentName, trialEnds, appUrl = '', verifyUrl = '', email = '', loginUrl = '', forgotUrl = '' }) {
  const first = esc(String(parentName || '').split(' ')[0] || 'there');
  const rows = [1, 2, 3].map(d => `<tr><td style="padding:8px 10px 8px 0;vertical-align:top;font-weight:800;color:${C.brand};white-space:nowrap">Day ${d}</td><td style="padding:8px 0;font-size:14px"><b>${esc(DAY_PLAN[d].title.split(': ')[1])}</b><br><span style="color:${C.muted}">${esc(DAY_PLAN[d].parent)}</span></td></tr>`).join('');
  const html = shell('Welcome to KitePrep', `Welcome, ${first}! 👋`, `
    ${verifyUrl ? `${p('<b>First, please confirm your email address.</b> We only send your child\'s progress reports to a confirmed address.')}${btn(verifyUrl, 'Confirm my email')}` : ''}
    ${p(`Thank you for starting your <b>${TRIAL_DAYS}-day free trial</b>. No card is needed. Your trial runs until <b>${fmt(trialEnds - 1)}</b> at midnight.`)}
    <h2 style="font-size:17px;margin:20px 0 6px">Get started in 3 steps</h2>
    <ol style="font-size:15px;line-height:1.6;padding-left:20px;margin:6px 0">
      <li><b>Add your child</b>: their year group, and your target schools if you know them. Not sure yet? The All-Rounder plan prepares them for any 11+.</li>
      <li><b>Set a 4-digit PIN</b> so brothers and sisters can't sign in as each other.</li>
      <li><b>Open their school</b> and let them start the check-up with Pip. It takes about 10 minutes a subject, with no marks shown.</li></ol>
    <h2 style="font-size:17px;margin:20px 0 6px">Your 3 days</h2><table role="presentation" style="width:100%;border-collapse:collapse">${rows}</table>
    <h2 style="font-size:17px;margin:20px 0 6px">What you'll receive</h2>
    <ul style="font-size:15px;line-height:1.6;padding-left:20px;margin:6px 0"><li>This evening: <b>how your child got on</b>, with their check-up results and the first gaps we find.</li><li>After the day-3 test: the <b>readiness report</b>, with their level, the effort needed and a plan to the exam.</li><li>Every month: a progress report.</li></ul>
    ${btn(appUrl, 'Add your child')}
    ${loginBox({ email, loginUrl, forgotUrl })}
    ${p(`Any questions? Just reply to this email.`)}<p style="font-size:15px;margin:8px 0">The KitePrep team</p>`);
  return { subject: 'Welcome to KitePrep: your 3-day free trial has started', html: withFooter(html), text: `Welcome to KitePrep, ${parentName}! Your ${TRIAL_DAYS}-day free trial runs until ${fmt(trialEnds - 1)}. Add your child, set a PIN, and let them start the check-up with Pip.${appUrl ? `\n\n${appUrl}` : ''}\n\nYOUR LOGIN DETAILS (keep this email)\nSign in at: ${loginUrl || 'the KitePrep website'}\nYour email: ${email}\nYour password: the one you chose (we never send passwords by email).\nForgotten it? ${forgotUrl || 'Choose "Forgotten your password?" on the sign-in page.'}\nChildren sign in from your account with their 4-digit PIN.` };
}

/* ---------- key-date reminders ---------- */
export function dateReminderEmail({ parentName, childName, event: e, appUrl = '' }) {
  const first = esc(String(parentName || '').split(' ')[0] || 'there'); const when = new Date(e.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const lead = e.kind === 'deadline' ? `<b>${esc(e.title)}</b> is coming up on <b>${when}</b> (${e.days === 0 ? 'today' : `in ${e.days} day${e.days === 1 ? '' : 's'}`}).` : `<b>${esc(e.title)}</b> for ${esc(childName)} is on <b>${when}</b> (${e.days === 0 ? 'today' : `in ${e.days} day${e.days === 1 ? '' : 's'}`}).`;
  const html = shell(`Reminder · ${esc(childName)}`, `${e.kind === 'deadline' ? '⏰' : '📝'} ${esc(e.title)}`, `${p(`Hello ${first},`)}${p(lead)}
    ${e.detail ? p(esc(e.detail)) : ''}${e.action ? p(`👉 <b>${esc(e.action)}</b>${e.link ? `: <a href="${esc(e.link.url)}">${esc(e.link.text)}</a>` : ''}`) : ''}
    ${e.confirmed ? '' : p(`<span style="color:${C.muted}">This date is estimated from the usual pattern (${esc(e.usual)}). Please check the official date, and enter it in Key dates so our reminders are exact.</span>`)}
    ${e.kind === 'deadline' ? p('Already done? Tick it off in Key dates and we\'ll stop reminding you.') : ''}${btn(appUrl, 'Open key dates')}`);
  return { subject: `${e.kind === 'deadline' ? 'Deadline' : 'Coming up'}: ${e.title} (${new Date(e.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })})`, html: withFooter(html), text: `${e.title}: ${when}. ${e.action || ''}` };
}

/* ---------- admin ---------- */
export function adminSignupEmail({ parentName, email, at, totalFamilies }) {
  const html = shell('KitePrep admin', 'New sign-up 🎉', `${p(`<b>${esc(parentName)}</b> (${esc(email)}) started a free trial at ${new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}.`)}${p(`That's family number <b>${totalFamilies}</b>.`)}`);
  return { subject: `New KitePrep sign-up: ${parentName}`, html, text: `${parentName} (${email}) started a free trial. Family number ${totalFamilies}.` };
}
export function adminDailyEmail(m, { appUrl = '', flags = [] } = {}) {
  const need = flags.filter(x => x.level !== 'info'); const ico = { urgent: '🔴', warn: '🟠' };
  const k = m.kpis; const cell = (v, l) => `<td style="padding:5px;width:25%"><div style="background:${C.soft};border-radius:12px;padding:10px;text-align:center"><div style="font-size:20px;font-weight:800">${v}</div><div style="font-size:12px;color:${C.muted};font-weight:700">${l}</div></div></td>`;
  const html = shell('KitePrep admin · daily summary', new Date(m.at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), `
    ${need.length ? `<div style="border:1px solid #F1C40F;background:#FFF8E1;border-radius:12px;padding:10px 14px;margin:0 0 12px"><div style="font-weight:800;font-size:16px">Needs your attention (${need.length})</div>${need.slice(0, 12).map(x => `<div style="font-size:14px;margin:6px 0">${ico[x.level]} <b>${esc(x.title)}</b><br><span style="color:${C.muted}">${esc(x.detail)}</span></div>`).join('')}${need.length > 12 ? `<div style="font-size:13px;color:${C.muted}">…and ${need.length - 12} more on the dashboard.</div>` : ''}</div>` : p('✅ Nothing urgent needs your attention today.')}
    <table role="presentation" style="width:100%;border-collapse:collapse"><tr>${cell(k.signupsToday, 'Sign-ups today')}${cell(k.trialsActive, 'In trial')}${cell(k.paying, 'Paying families')}${cell('£' + k.mrr.toFixed(0), 'Monthly revenue')}</tr>
    <tr>${cell(k.conversion == null ? '—' : k.conversion + '%', 'Trial → paid (60 days)')}${cell(k.active7, 'Pupils active (7 days)')}${cell(k.minsPerActivePupil7 + ' min', 'Per active pupil')}${cell('$' + m.ai.estCostUsd7, 'AI cost (7 days)')}</tr></table>
    <h2 style="font-size:17px;margin:18px 0 6px">Trial funnel (last 30 days)</h2><table role="presentation" style="width:100%;border-collapse:collapse">${m.funnel.map(f => `<tr><td style="padding:4px 0;font-size:14px">${esc(f.label)}</td><td style="padding:4px 0;font-size:14px;text-align:right"><b>${f.n}</b></td></tr>`).join('')}</table>
    ${m.atRisk.length ? `<h2 style="font-size:17px;margin:18px 0 6px">Families to contact</h2>${m.atRisk.slice(0, 10).map(r => p(`<b>${esc(r.family)}</b> (${esc(r.email)}): ${esc(r.why)}`)).join('')}` : ''}
    ${m.email.failed7 ? p(`⚠️ ${m.email.failed7} email${m.email.failed7 > 1 ? 's' : ''} failed this week. Check the email log on the admin dashboard.`) : ''}
    ${btn(appUrl, 'Open the admin dashboard')}`);
  return { subject: `${need.some(x => x.level === 'urgent') ? '🔴 ' : ''}KitePrep today: ${k.signupsToday} sign-up${k.signupsToday === 1 ? '' : 's'}, ${k.paying} paying, £${k.mrr.toFixed(0)}/month`, html, text: `Sign-ups today ${k.signupsToday}; in trial ${k.trialsActive}; paying ${k.paying}; MRR £${k.mrr.toFixed(0)}.` };
}
export const LEVEL_NAMES = Object.fromEntries(READINESS_LEVELS.map(l => [l.lvl, l.name]));

/* ---------- account emails ---------- */
const hello = n => p(`Hello ${esc(String(n || '').split(' ')[0] || 'there')},`);
export function verifyEmail({ name, url }) {
  const html = shell('KitePrep account', 'Confirm your email address', `${hello(name)}${p('Please confirm this is your email address. We only send progress reports about your child to a confirmed address.')}${btn(url, 'Confirm my email')}${p(`<span style="color:${C.muted}">The link works for 7 days. If you didn't create a KitePrep account, you can ignore this email.</span>`)}`);
  return { subject: 'Confirm your email for KitePrep', html: withFooter(html), text: `Confirm your email for KitePrep: ${url}\nThe link works for 7 days. If you didn't create an account, ignore this email.` };
}
export function resetEmail({ name, url }) {
  const html = shell('KitePrep account', 'Reset your password', `${hello(name)}${p('Someone (hopefully you) asked to reset the password for your KitePrep account.')}${btn(url, 'Choose a new password')}${p(`<span style="color:${C.muted}">The link works for 1 hour and can be used once. If you didn't ask for this, ignore this email: your password hasn't changed.</span>`)}`);
  return { subject: 'Reset your KitePrep password', html: withFooter(html), text: `Reset your KitePrep password: ${url}\nThe link works for 1 hour. If you didn't ask for this, ignore this email.` };
}
export function passwordChangedEmail({ name }) {
  const html = shell('KitePrep account', 'Your password was changed', `${hello(name)}${p('The password for your KitePrep account has just been changed, and every other device has been signed out.')}${p(`If this wasn't you, reply to this email straight away or write to <a href="mailto:${BRAND.support}">${BRAND.support}</a>.`)}`);
  return { subject: 'Your KitePrep password was changed', html: withFooter(html), text: `Your KitePrep password was changed. If this wasn't you, contact ${BRAND.support} straight away.` };
}
export function accountDeletedEmail({ name }) {
  const html = shell('KitePrep account', 'Your account has been deleted', `${hello(name)}${p('As you asked, we have deleted your KitePrep account and all your children\'s learning data: progress, answers, reports, whiteboards and reading records. Any subscription has been cancelled and you won\'t be charged again.')}${p('Payment records are kept by our payment provider, Stripe, for as long as the law requires (usually 6 years). This email is the last one we\'ll send you.')}${p('Thank you for trying KitePrep.')}`);
  return { subject: 'Your KitePrep account has been deleted', html, text: 'Your KitePrep account and all your children\'s data have been deleted. Any subscription has been cancelled.' };
}
export function renewalReminderEmail({ name, planName, amount, renews, cycle, appUrl = '' }) {
  const when = new Date(renews).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const html = shell('KitePrep · plan reminder', 'Your plan renews soon', `${hello(name)}${p(`Your <b>${esc(planName)}</b> plan renews on <b>${when}</b>, and we'll take <b>£${Number(amount).toFixed(2)}</b> (${cycle === 'yearly' ? 'yearly' : 'monthly'}).`)}${p('Nothing to do if you\'re staying with us. If you want to change or cancel your plan, you can do it in two clicks before then.')}${btn(appUrl, 'Manage my plan')}${p(`<span style="color:${C.muted}">Changed your mind after a charge? You can have a full refund within 14 days of any payment.</span>`)}`);
  return { subject: `Your KitePrep plan renews on ${new Date(renews).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`, html: withFooter(html), text: `Your ${planName} plan renews on ${when} (£${Number(amount).toFixed(2)}). Manage or cancel it in KitePrep: ${appUrl}` };
}
/** Sent the day before a free trial ends (automatically, or by an admin). No card is held, so nothing is charged. */
export function trialEndingEmail({ name, ends, appUrl = '' }) {
  const when = new Date(ends).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  const html = shell('KitePrep · free trial', 'Your free trial ends soon', `${hello(name)}${p(`Your KitePrep free trial ends on <b>${when}</b>.`)}${p('If your child hasn\'t taken the day-3 readiness test yet, there\'s still time: it takes about 25 minutes, and you\'ll get their readiness report straight after.')}${p('To keep learning after the trial, choose a plan in KitePrep. We don\'t hold any card details, so nothing is charged unless you choose a plan, and all your child\'s progress is kept either way.')}${btn(appUrl, 'Open KitePrep')}`);
  return { subject: `Your KitePrep free trial ends ${new Date(ends).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`, html: withFooter(html), text: `Your KitePrep free trial ends on ${when}. Choose a plan in KitePrep to keep learning (nothing is charged unless you choose one): ${appUrl}` };
}
export function adminSetupEmail({ url }) {
  const html = shell('KitePrep admin', 'Set your admin password', `${p('Someone asked to set the password for this KitePrep admin account. If it was you, use the button below within an hour.')}${btn(url, 'Set my admin password')}${p('If it wasn\'t you, ignore this email: nothing changes.')}`);
  return { subject: 'Set your KitePrep admin password', html, text: `Set your KitePrep admin password (link works for 1 hour): ${url}` };
}
export function inactiveWarningEmail({ name, appUrl = '' }) {
  const html = shell('KitePrep account', 'We\'ll delete your account in 30 days', `${hello(name)}${p('Nobody has signed in to your KitePrep account for 2 years. To protect your family\'s data, we\'ll delete the account and your children\'s learning records in 30 days.')}${p('Want to keep it? Just sign in before then.')}${btn(appUrl, 'Sign in to keep my account')}`);
  return { subject: 'Your KitePrep account will be deleted in 30 days', html: withFooter(html), text: `Nobody has signed in to your KitePrep account for 2 years. Sign in within 30 days to keep it: ${appUrl}` };
}

/* ---------- free readiness check report ---------- */
export function checkReportEmail(r, { steps = [], focus = [], appUrl = '', checkUrl = '', unsubUrl = '' } = {}) {
  const row = x => `<tr><td style="padding:8px 10px 8px 0;font-weight:800">${esc(x.name)}</td><td style="padding:8px 0;font-size:14px">${esc(x.label)}<br><span style="color:${C.muted}">${x.correct} of ${x.total} correct</span></td></tr>`;
  const html = shell(`Free readiness check · Year ${r.year}`, `${esc(r.overallLabel)} for Year ${r.year}`, `
    ${p(`Here are the results of the readiness check: <b>${r.correct} of ${r.total}</b> questions correct, with each answer compared with what's expected in Year ${r.year} (${esc(r.examName)}).`)}
    <table role="presentation" style="width:100%;border-collapse:collapse;border-top:1px solid ${C.line}">${r.subjects.map(row).join('')}</table>
    <h2 style="font-size:17px;margin:20px 0 6px">What to do next</h2><ul style="font-size:15px;line-height:1.6;padding-left:20px;margin:6px 0">${steps.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    ${focus.length ? `<h2 style="font-size:17px;margin:20px 0 6px">Topics to work on</h2><ul style="font-size:15px;line-height:1.6;padding-left:20px;margin:6px 0">${focus.map(f => `<li><b>${esc(f.title)}</b>: ${esc(f.tip)}</li>`).join('')}</ul>` : ''}
    ${p(`<span style="color:${C.muted}">This was a 12-question snapshot, so treat it as a guide. The check-up in the KitePrep free trial covers every topic and ends with a full readiness report and study plan.</span>`)}
    ${btn(appUrl, 'Start the 3-day free trial')}${checkUrl ? p(`<a href="${esc(checkUrl)}" style="color:${C.brand}">Take the check again</a>`) : ''}`);
  const foot = `<div style="max-width:640px;margin:12px auto 0;font-family:Nunito,Segoe UI,Arial,sans-serif;font-size:12px;color:${C.muted};text-align:center;line-height:1.6">You asked for this report on the KitePrep website. ${unsubUrl ? `<a href="${esc(unsubUrl)}" style="color:${C.muted}">Don't email me again</a>` : ''}<br>${BRAND.name} · ${BRAND.support}</div>`;
  return { subject: `Your child's 11+ readiness check: ${r.overallLabel.toLowerCase()} for Year ${r.year}`, html: html + foot, text: `Readiness check, Year ${r.year}: ${r.overallLabel}. ${r.correct} of ${r.total} correct.\n\n${r.subjects.map(x => `${x.name}: ${x.label} (${x.correct}/${x.total})`).join('\n')}\n\nNext steps:\n- ${steps.join('\n- ')}\n\nStart the free trial: ${appUrl}${unsubUrl ? `\nDon't email me again: ${unsubUrl}` : ''}` };
}
