// Account pages: forgotten password, reset link, confirm-email link, and the parent's Account page
// (details, change password, download your data, delete the account, legal documents).
import { esc } from './util.js';
import * as st from './store.js';
import { $, go, toast, modal } from './ui.js';
import { nav } from './parent.js';
import { BRAND } from './brand.js';
import { voicePicker } from './tutor.js';

const formErr = (form, msg) => { const e = $('.err', form); e.hidden = !msg; e.textContent = msg || ''; };
const busy = (btn, on, label) => { btn.disabled = on; if (label) btn.textContent = label; };

/* ---------- forgotten password ---------- */
export function forgotPage(m) {
  m.innerHTML = `<section class="card auth-card"><h1>Forgotten your password?</h1><p class="muted">Enter the email address you signed up with. If it matches an account, we'll email you a link to choose a new password. The link works for 1 hour.</p>
    <form class="form" data-forgot><label>Email<input name="email" type="email" autocomplete="email" required></label><p class="err" hidden></p><button class="btn primary big-btn">Email me a reset link</button></form>
    <p class="sm"><a class="link" href="#/login">Back to log in</a></p></section>`;
  const f = $('[data-forgot]', m);
  f.onsubmit = async e => { e.preventDefault(); const b = $('button', f); busy(b, true, 'Sending…');
    try { await st.forgotPassword(new FormData(f).get('email'));
      m.innerHTML = `<section class="card auth-card"><h1>📬 Check your inbox</h1><p>If there's a Studywise account for that address, we've sent a link to reset your password. It works for 1 hour.</p><p class="muted sm">Nothing arrived after a few minutes? Check your spam folder, or write to <a class="link" href="mailto:${BRAND.support}">${BRAND.support}</a>.</p><p><a class="btn" href="#/login">Back to log in</a></p></section>`; }
    catch (x) { busy(b, false, 'Email me a reset link'); formErr(f, x.message); } };
}

/* ---------- reset link from the email ---------- */
export function resetPage(m, token) {
  m.innerHTML = `<section class="card auth-card"><h1>Choose a new password</h1><p class="muted">Use at least 8 characters. Every other device will be signed out.</p>
    <form class="form" data-reset><label>New password<input name="pw" type="password" autocomplete="new-password" minlength="8" required></label><label>Type it again<input name="pw2" type="password" autocomplete="new-password" minlength="8" required></label><p class="err" hidden></p><button class="btn primary big-btn">Save my new password</button></form></section>`;
  const f = $('[data-reset]', m);
  f.onsubmit = async e => { e.preventDefault(); const d = new FormData(f); if (d.get('pw') !== d.get('pw2')) return formErr(f, 'The two passwords don\'t match.');
    const b = $('button', f); busy(b, true, 'Saving…');
    try { await st.resetPassword(token, d.get('pw')); toast('🔑 Password changed. You\'re signed in.', 'gold'); go('#/parent'); }
    catch (x) { busy(b, false, 'Save my new password'); formErr(f, x.message); if (/expired|already been used/.test(x.message)) f.insertAdjacentHTML('beforeend', '<p class="sm"><a class="link" href="#/forgot">Send me a new link</a></p>'); } };
}

/* ---------- confirm-email link ---------- */
export async function verifyPage(m, token) {
  m.innerHTML = '<section class="card auth-card"><p>Confirming your email…</p></section>';
  try { const r = await st.confirmEmail(token);
    m.innerHTML = `<section class="card auth-card"><h1>✅ Email confirmed</h1><p>Thank you. We'll send ${esc(r.email)} your child's progress summaries and reports.</p><p><a class="btn primary" href="${st.me() ? '#/parent' : '#/login'}">${st.me() ? 'Go to my dashboard' : 'Log in'}</a></p></section>`; }
  catch (x) { m.innerHTML = `<section class="card auth-card"><h1>That link didn't work</h1><p class="muted">${esc(x.message)}</p><p>${st.me() ? '<a class="btn primary" href="#/parent/account">Send a new link</a>' : '<a class="btn primary" href="#/login">Log in to send a new link</a>'}</p></section>`; }
}

/* ---------- "please confirm your email" banner on the parent dashboard ---------- */
export const verifyBanner = () => st.emailVerified() ? '' : `<div class="banner" data-vbanner><div><b>📧 Please confirm your email address.</b> We sent a link to ${esc(st.me()?.email || '')}. Until it's confirmed, we can't email you your child's progress reports.</div><button class="btn sm" data-resend>Send the link again</button></div>`;
export function bindVerifyBanner(root) {
  const b = $('[data-resend]', root); if (!b) return;
  b.onclick = async () => { busy(b, true, 'Sending…'); try { const r = await st.resendVerify(); if (r.already) { $('[data-vbanner]', root)?.remove(); return toast('Your email is already confirmed ✓'); } toast(r.sent ? `📬 Sent to ${r.to}. Check your inbox (and spam folder).` : 'We couldn\'t send the email just now. Please try again later.', r.sent ? '' : 'bad'); b.textContent = 'Sent ✓'; } catch (x) { busy(b, false, 'Send the link again'); toast(x.message, 'bad'); } };
}

/* ---------- Account page ---------- */
export function accountPage(root) {
  const u = st.me(); const f = st.family(); const server = st.serverMode();
  root.innerHTML = `${nav('account')}${verifyBanner()}<div class="page-h"><p class="eyebrow">Account</p><h1>Your account and your data</h1></div>
  <section class="card"><h3>👤 Your details</h3><dl class="kv"><dt>Name</dt><dd>${esc(f.parentName)}</dd><dt>Email</dt><dd>${esc(u.email)} ${st.emailVerified() ? '<span class="chip c-good">confirmed</span>' : '<span class="chip c-warn">not confirmed yet</span>'}</dd><dt>Member since</dt><dd>${new Date(f.created || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</dd></dl>
    <p class="muted sm">Need to change your email address? Write to <a class="link" href="mailto:${BRAND.support}">${BRAND.support}</a> from your current address.</p></section>
  <section class="card"><h3>🔑 Change password</h3><form class="form" data-chpw><div class="row3"><label>Current password<input name="cur" type="password" autocomplete="current-password" required></label><label>New password<input name="pw" type="password" autocomplete="new-password" minlength="8" required></label><label>New password again<input name="pw2" type="password" autocomplete="new-password" minlength="8" required></label></div><p class="err" hidden></p><button class="btn primary">Change password</button></form>
    <p class="muted sm">Changing your password signs out every other device.</p></section>
  <section class="card"><h3>🗣️ Pip's voice on this device</h3><p class="muted">Choose the voice Pip uses in lessons, and how fast Pip talks.</p><div data-voice></div></section>
  <section class="card"><h3>📦 Your data</h3><p>Download a copy of everything ${BRAND.name} holds about your family: your account, each child's progress, answers, mock results, reports, whiteboards and reading records.</p><button class="btn" data-export>⬇️ Download my data</button>
    <p class="muted sm">How we use and protect it: <a class="link" href="privacy.html" target="_blank" rel="noopener">privacy policy</a> · <a class="link" href="terms.html" target="_blank" rel="noopener">terms and refunds</a>. Questions about your data: <a class="link" href="mailto:${BRAND.support}">${BRAND.support}</a>.</p></section>
  <section class="card danger-zone"><h3>🗑️ Delete your account</h3><p>This permanently deletes your account and <b>all</b> your children's learning data. ${server ? 'Any subscription is cancelled straight away and you won\'t be charged again. ' : ''}It can't be undone, so download your data first if you want to keep it.</p>
    ${f.demo ? '<p class="muted sm">The demo family can\'t be deleted.</p>' : '<button class="btn danger" data-del>Delete my account…</button>'}</section>`;
  voicePicker($('[data-voice]', root));
  // change password
  const cf = $('[data-chpw]', root);
  cf.onsubmit = async e => { e.preventDefault(); const d = new FormData(cf); if (d.get('pw') !== d.get('pw2')) return formErr(cf, 'The two new passwords don\'t match.');
    const b = $('button', cf); busy(b, true, 'Saving…'); try { await st.changePassword(d.get('cur'), d.get('pw')); cf.reset(); formErr(cf, ''); toast('🔑 Password changed'); } catch (x) { formErr(cf, x.message); } busy(b, false, 'Change password'); };
  // export
  $('[data-export]', root).onclick = async e => { const b = e.currentTarget; busy(b, true, 'Preparing…');
    try { const blob = await st.exportData(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `studywise-data-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast('📦 Your data is downloading'); }
    catch (x) { toast(x.message, 'bad'); } busy(b, false, '⬇️ Download my data'); };
  // delete
  const del = $('[data-del]', root); if (del) del.onclick = () => {
    const md = modal(`<h2>Delete your account?</h2><p>This deletes your account and all of ${st.kids().map(k => esc(k.name)).join(' and ') || 'your children'}'s data for good.${server ? ' Your subscription is cancelled straight away.' : ''}</p>
      <form class="form" data-delf><label>Type <b>DELETE</b> to confirm<input name="confirm" autocomplete="off" required></label><label>Your password<input name="pw" type="password" autocomplete="current-password" required></label><p class="err" hidden></p><button class="btn danger">Delete everything</button></form>`);
    const df = md.el.querySelector('[data-delf]');
    df.onsubmit = async e => { e.preventDefault(); const d = new FormData(df); if (String(d.get('confirm')).trim() !== 'DELETE') return formErr(df, 'Please type DELETE in capitals.');
      const b = $('button', df); busy(b, true, 'Deleting…');
      try { await st.deleteAccount(d.get('pw')); md.close(); toast('Your account has been deleted. Goodbye, and thank you for trying Studywise.'); go('#/login'); }
      catch (x) { busy(b, false, 'Delete everything'); formErr(df, x.message); } };
  };
}
