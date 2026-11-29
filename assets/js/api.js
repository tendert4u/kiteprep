// Thin client for the Studywise server API. Relative URLs so the app works under any path.
const H = { 'Content-Type': 'application/json', 'X-Studywise': '1' };
export async function call(method, path, body, { keepalive = false } = {}) {
  let r;
  try { r = await fetch(path, { method, headers: H, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'same-origin', keepalive, cache: 'no-store' }); }
  catch (e) { const x = new Error('You seem to be offline. Your work is saved on this device and will sync when you reconnect.'); x.offline = true; throw x; }
  let j = null; try { j = await r.json(); } catch (e) { /* empty body */ }
  if (!r.ok) { const e = new Error((j && j.error) || `Request failed (${r.status})`); e.status = r.status; throw e; }
  return j;
}
/** Is a Studywise server behind this page? Static hosting (or the preview) returns nothing usable. */
export async function probe() {
  try { const r = await fetch('api/health', { cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return j && j.ok ? j : null; } catch (e) { return null; }
}
