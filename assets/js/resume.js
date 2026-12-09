// Keeps a pupil's place in unfinished work (practice, homework, tests, mock papers and lesson videos), so a closed
// window, a reload or a dropped connection never loses it. The pupil comes back to the same question, with the same
// answers so far and the same time left on any clock (the clock stops while the window is closed).
// Saved on this device only (localStorage), one piece of work per child; cleared when the work is finished or stopped.
const KEY = id => 'kp-resume-' + id;
const MAX_AGE = 7 * 24 * 3600 * 1000;

export function saveResume(child, snap) {
  if (!child) return;
  try { localStorage.setItem(KEY(child.id), JSON.stringify({ ...snap, at: Date.now() })); } catch (e) { /* storage full or blocked: work carries on unsaved */ }
}
export function getResume(child) {
  if (!child) return null;
  try {
    const s = JSON.parse(localStorage.getItem(KEY(child.id)) || 'null');
    if (s && s.sig && s.go && Date.now() - (s.at || 0) < MAX_AGE) return s;
    if (s) localStorage.removeItem(KEY(child.id));
  } catch (e) { /* unreadable: ignore */ }
  return null;
}
/** The saved place for this piece of work (same signature), or null. */
export const takeResume = (child, sig) => { const s = getResume(child); return s && s.sig === sig ? s : null; };
/** Forget the saved place; with a signature, only if it is that piece of work. */
export function clearResume(child, sig) {
  if (!child) return; const s = getResume(child); if (sig && s && s.sig !== sig) return;
  try { localStorage.removeItem(KEY(child.id)); } catch (e) { /* ignore */ }
}
/** A short description for the "carry on" card. */
export function resumeLabel(s) {
  if (s.kind === 'video') return { title: s.title, where: `scene ${(s.scene || 0) + 1}` };
  if (s.kind === 'paper') return { title: s.title, where: `${Object.keys(s.given || {}).length} of ${s.all.length} answered · ${Math.max(1, Math.round(s.left / 60))} min left` };
  const n = s.idx + (s.answers?.[s.idx] ? 2 : 1);
  return { title: s.title, where: `question ${Math.min(n, s.plan.length)} of ${s.plan.length}` };
}
