// The whiteboard's operating modes and what each one allows. The board component reads these;
// the server repeats the checks that matter (e.g. no AI checking in assessment mode).
export const ALL_TOOLS = ['select', 'hand', 'pen', 'highlighter', 'eraser', 'line', 'arrow', 'rect', 'ellipse', 'triangle', 'text'];

export const MODES = {
  practice:   { label: 'Independent practice', status: 'built', tools: ALL_TOOLS, draw: true, upload: true, export: true, pages: true, aiCheck: false, hints: true },
  ai:         { label: 'AI-assisted tutoring', status: 'built', tools: ALL_TOOLS, draw: true, upload: true, export: true, pages: true, aiCheck: true, hints: true },
  assessment: { label: 'Formal assessment', status: 'partial', tools: ALL_TOOLS.filter(t => t !== 'highlighter'), draw: true, upload: false, export: false, pages: true, aiCheck: false, hints: false, lockOnSubmit: true },
  live:       { label: 'Live tutoring', status: 'planned', tools: ALL_TOOLS, draw: true, upload: true, export: true, pages: true, aiCheck: false, hints: true, realtime: true },
  review:     { label: 'Read-only review', status: 'built', tools: ['hand'], draw: false, upload: false, export: true, pages: false, aiCheck: false, hints: false, readOnly: true }
};
// Roles (Phase 1: parent and pupil share a family login; tutor is planned with classrooms).
export const ROLES = {
  pupil:  { modes: ['practice', 'ai', 'assessment'], deleteBoards: true },
  parent: { modes: ['review'], deleteBoards: true },
  tutor:  { modes: ['live', 'review', 'assessment'], deleteBoards: false, planned: true }
};
export const modeOf = m => MODES[m] || MODES.practice;
/** Can this role do `action` in this mode? action: draw | upload | export | pages | aiCheck | hints | tool:<name> */
export function can(mode, action, role = 'pupil') {
  const M = modeOf(mode); const R = ROLES[role];
  if (!R || (!R.modes.includes(mode) && mode !== 'review')) return action === 'export' ? !!M.export : false;
  if (action.startsWith('tool:')) return M.tools.includes(action.slice(5));
  return !!M[action];
}
