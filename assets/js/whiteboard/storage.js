// Storage adapters. Both have the same interface, so the board doesn't know (or care) where it is saved:
//   list(childId) · create({childId, title, mode, context, doc}) · load(id) · save(board) → {version}
//   remove(id) · putAsset(boardId, blob) → src · assetUrl(boardId, src) → url
const blobToDataUrl = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
const summary = b => ({ id: b.id, childId: b.childId, title: b.title, mode: b.mode, context: b.context || {}, thumb: b.thumb || null, created: b.created, updated: b.updated, pages: b.doc?.pages?.length || b.pages || 1 });

/* ---------- this device only (IndexedDB) ---------- */
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open('studywise-boards', 1); r.onupgradeneeded = () => { const s = r.result.createObjectStore('boards', { keyPath: 'id' }); s.createIndex('child', 'childId'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function tx(mode, fn) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('boards', mode); const s = t.objectStore('boards'); let out; Promise.resolve(fn(s)).then(v => { out = v; }); t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); }
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export const localStorageAdapter = {
  kind: 'local',
  async list(childId) { const all = await tx('readonly', s => req(s.index('child').getAll(childId))); return all.map(summary).sort((a, b) => b.updated - a.updated); },
  async create({ childId, title, mode, context = {}, doc }) { const now = Date.now(); const b = { id: 'b_' + now.toString(36) + Math.random().toString(36).slice(2, 7), childId, title, mode, context, doc, thumb: null, version: 1, created: now, updated: now }; await tx('readwrite', s => req(s.put(b))); return b; },
  async load(id) { const b = await tx('readonly', s => req(s.get(id))); if (!b) throw Object.assign(new Error('Board not found'), { status: 404 }); return b; },
  async save(b) { const cur = await tx('readonly', s => req(s.get(b.id))); const next = { ...(cur || {}), ...b, version: (cur?.version || 0) + 1, updated: Date.now() }; await tx('readwrite', s => req(s.put(next))); return { version: next.version, updated: next.updated }; },
  async remove(id) { await tx('readwrite', s => req(s.delete(id))); },
  async putAsset(_boardId, blob) { return blobToDataUrl(blob); }, // stored inline in the board
  assetUrl: (_boardId, src) => src
};

/* ---------- Studywise server (/api/boards) ---------- */
const H = { 'X-Studywise': '1' };
async function call(method, path, body, raw = false) {
  let r; try { r = await fetch(path, { method, credentials: 'same-origin', cache: 'no-store', headers: raw ? { ...H, 'Content-Type': body.type } : body === undefined ? H : { ...H, 'Content-Type': 'application/json' }, body: raw ? body : body === undefined ? undefined : JSON.stringify(body) }); }
  catch (e) { throw Object.assign(new Error('You seem to be offline.'), { offline: true }); }
  let j = null; try { j = await r.json(); } catch (e) { /* no body */ }
  if (!r.ok) throw Object.assign(new Error((j && j.error) || `Request failed (${r.status})`), { status: r.status });
  return j;
}
export const serverStorageAdapter = {
  kind: 'server',
  async list(childId) { return (await call('GET', `api/boards?childId=${encodeURIComponent(childId)}`)).boards.map(summary); },
  async create(b) { return (await call('POST', 'api/boards', b)).board; },
  async load(id) { return (await call('GET', `api/boards/${encodeURIComponent(id)}`)).board; },
  async save(b) { return call('PUT', `api/boards/${encodeURIComponent(b.id)}`, { doc: b.doc, thumb: b.thumb, context: b.context, title: b.title, version: b.version }); },
  async remove(id) { await call('DELETE', `api/boards/${encodeURIComponent(id)}`); },
  async putAsset(boardId, blob) { const j = await call('POST', `api/boards/${encodeURIComponent(boardId)}/assets`, blob, true); return `asset:${j.id}`; },
  assetUrl: (boardId, src) => src.startsWith('asset:') ? `api/boards/${encodeURIComponent(boardId)}/assets/${src.slice(6)}` : src
};
