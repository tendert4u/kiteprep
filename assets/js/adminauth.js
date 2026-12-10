// Admin sign-in (#/admin). Admin accounts are separate from parent accounts: their own page, password and session
// (an HttpOnly cookie sent only to /api/admin). Only addresses listed in ADMIN_EMAILS on the server can have one, and the
// first password is set from a one-hour link emailed to that address. Nothing about admin access lives in the browser.
import { esc } from './util.js';
import * as api from './api.js';
import { toast, go, $ } from './ui.js';

let who = null; // { email } once signed in on this page load
export const adminWho = () => who;
/** Is this browser signed in as an admin? (asks the server; parent sessions never count) */
export async function adminCheck() { try { who = (await api.call('GET', 'api/admin/me')).admin; } catch (e) { who = null; } return who; }
export async function adminSignOut() { try { await api.call('POST', 'api/admin/logout', {}); } catch (e) { /* signed out anyway */ } who = null; go('#/admin'); }

const shell = (title, body) => `<section class="card adminauth"><p class="eyebrow">🔒 KitePrep admin</p><h1>${title}</h1>${body}</section>
  <p class="muted sm adminauth-note">This page is for the KitePrep team only. Parents and pupils sign in on the <a class="link" href="#/login">family log-in page</a>.</p>`;

/** Sign in, or ask for a set-password link (first time, or forgotten password). */
export function adminSignIn(root, { onIn }) {
  root.innerHTML = shell('Admin sign-in', `
    <form data-in class="stack"><label>Admin email<input name="email" type="email" autocomplete="username" required></label>
      <label>Admin password<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn primary">Sign in</button><p class="bad sm" data-err hidden></p></form>
    <details class="adminauth-more"><summary>First time here, or forgotten the admin password?</summary>
      <form data-setup class="stack"><p class="muted sm">Enter your admin email. If it's on the admin list, we'll email you a link to set a password. The link works for one hour.</p>
        <label>Admin email<input name="email" type="email" autocomplete="username" required></label><button class="btn">Email me a link</button><p class="muted sm" data-done hidden></p></form></details>`);
  const f = $('[data-in]', root); const err = $('[data-err]', root);
  f.onsubmit = async e => { e.preventDefault(); err.hidden = true; const b = f.querySelector('button'); b.disabled = true;
    try { who = (await api.call('POST', 'api/admin/login', { email: f.email.value.trim(), password: f.password.value })).admin; onIn(); }
    catch (x) { err.textContent = x.message; err.hidden = false; f.password.value = ''; } finally { b.disabled = false; } };
  const s = $('[data-setup]', root);
  s.onsubmit = async e => { e.preventDefault(); const b = s.querySelector('button'); b.disabled = true;
    try { await api.call('POST', 'api/admin/setup', { email: s.email.value.trim() }); const d = $('[data-done]', s); d.textContent = 'If that address is on the admin list, a link is on its way. Check the inbox (and spam) for "Set your KitePrep admin password".'; d.hidden = false; }
    catch (x) { toast(x.message, 'bad'); } finally { b.disabled = false; } };
  setTimeout(() => f.email.focus(), 30);
}
/** From the emailed link: choose the admin password (12+ characters). */
export function adminSetPassword(root, token) {
  root.innerHTML = shell('Set your admin password', `<form data-set class="stack"><p class="muted">Use at least 12 characters. A short phrase is easy to remember and hard to guess. This password is only for the admin dashboard.</p>
    <label>New admin password<input name="p1" type="password" autocomplete="new-password" minlength="12" required></label>
    <label>Type it again<input name="p2" type="password" autocomplete="new-password" minlength="12" required></label>
    <button class="btn primary">Save and sign in</button><p class="bad sm" data-err hidden></p></form>`);
  const f = $('[data-set]', root); const err = $('[data-err]', root);
  f.onsubmit = async e => { e.preventDefault(); err.hidden = true;
    if (f.p1.value !== f.p2.value) { err.textContent = 'The two passwords are different.'; err.hidden = false; return; }
    const b = f.querySelector('button'); b.disabled = true;
    try { who = (await api.call('POST', 'api/admin/set-password', { token, password: f.p1.value })).admin; history.replaceState(null, '', '#/admin'); toast('Admin password saved ✓'); go('#/admin'); }
    catch (x) { err.textContent = x.message; err.hidden = false; } finally { b.disabled = false; } };
}
/** On the static website (no KitePrep server) there is no admin: say so, and show nothing else. */
export function adminNeedsServer(root) {
  root.innerHTML = shell('Admin needs the KitePrep server', `<p>The admin dashboard shows real families, emails and payments, so it only works when KitePrep runs on its server, with your admin address set in <code>ADMIN_EMAILS</code>.</p>
    <p class="muted">This copy of the website is running without the server, so there is nothing to sign in to here. See <code>docs/DEPLOY.md</code> for how to run the server.</p>`);
}
export const adminBar = () => `<div class="adminbar"><span>🔒 Signed in as admin${who ? `: <b>${esc(who.email)}</b>` : ''}</span><button class="btn sm ghost" data-adminout>Sign out</button></div>`;
