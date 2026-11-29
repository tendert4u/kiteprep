# Studywise interactive whiteboard: architecture and plan

This document covers the whiteboard before and during Phase 1: what exists in the repository today, how the whiteboard fits into it, the target architecture for later phases, and what Phase 1 delivers. Anything not built yet is marked **Planned** or **Not connected**.

---

## 0. What the repository looks like today (inspection)

| Area | Today | Notes for the whiteboard |
|---|---|---|
| Front end | Vanilla ES modules, no build step, hash router (`assets/js/app.js`), PWA (`sw.js`) | There is no React, Next.js, TypeScript or Tailwind in the codebase. |
| Server | Node `http` server with no framework (`server/app.js`) | JSON API, cookie sessions (`sw_session`, HttpOnly, scrypt passwords), CSRF header `X-Studywise: 1`, strict CSP. |
| Database | SQLite through `node:sqlite` (`server/db.js`) | Families → users (parents) → children. Each child's learning record is one JSON document. |
| AI | `server/ai.js`, Anthropic SDK, `claude-opus-5-5`, structured JSON outputs, server-side refusal fallback | Keys exist only on the server. Each family is limited to 40 AI calls an hour. |
| Learning engine | `assets/js/learner.js` | BKT mastery, misconceptions, gaps, planner. Pure functions run on the child's document. |
| Roles | One parent login per family. Pupils use the parent's session after a parental PIN gate. | There is no separate pupil login and no tutor or classroom accounts yet. This limits real role-based access (see §5). |

### Decision on the requested stack

The requested stack is Next.js, React, TypeScript, Tailwind, tldraw, Supabase/PostgreSQL, MathLive, KaTeX and PDF.js. Moving the whole platform to Next.js and Supabase is a rewrite of every page and the server. That rewrite **has not been approved**, and the brief says not to build unapproved functionality or add unnecessary dependencies. Phase 1 therefore:

1. Builds the whiteboard as an **independent module** (`assets/js/whiteboard/`) behind a small engine interface (§2). The same interface can later be backed by tldraw inside a React or Next.js shell.
2. Uses its **own canvas engine** for Phase 1 (no tldraw), because the tldraw SDK needs a commercial licence for production use and that licence has not been approved (§6).
3. Uses PDF.js (Apache-2.0) for PDF uploads, because PDF annotation is a Phase 1 requirement. It is loaded lazily from a pinned CDN version, only when a pupil uploads a PDF.
4. Leaves out MathLive and KaTeX in Phase 1. Equations are typed with a maths-symbol keyboard (× ÷ − ² ³ √ π ° ½ ≤ ≥ …) into text items. Proper equation editing is Phase 2 (**Not connected**).
5. Stores boards in the existing SQLite database with the same isolation rules as everything else. §3 gives a Postgres/Supabase schema with row-level security, ready for the migration.

---

## 1. System architecture

```
┌──────────────────────────── Browser (PWA) ─────────────────────────────┐
│  Pages (kid.js, parent.js)                                             │
│    │ mount + context (topic, question, mode, role)                     │
│    ▼                                                                   │
│  Whiteboard component  ── engine interface ──►  Canvas engine (Phase 1)│
│  (board.js: toolbar, input,                     tldraw adapter (later) │
│   pages, zoom, text, upload)                                           │
│    │            │             │                                        │
│    │ doc ops    │ export      │ storage adapter                        │
│    ▼            ▼             ▼                                        │
│  model.js     export.js    storage.js ── local: IndexedDB              │
│  (pure doc,   (PNG, PDF)              └─ server: /api/boards (+assets) │
│   undo/redo)                                                           │
│                                                                        │
│  Challenge page (challenge.js) — glue only:                            │
│    question + diagram ─► board ─► image ─► /api/whiteboard/check       │
│    result ─► learner model (misconceptions, gaps) via store.js         │
└────────────────────────────────────────────────────────────────────────┘
                 │ HTTPS, session cookie, X-Studywise header
┌────────────────▼─────────────── Node server ───────────────────────────┐
│ auth (session) → family isolation → routes                              │
│   /api/boards*        boards + board_assets tables (SQLite)             │
│   /api/whiteboard/check  → ai.js checkWorking() → Claude (vision)       │
│                          → mock analyser when AI is not configured      │
│ Keys (ANTHROPIC_API_KEY, Stripe, Resend) never leave the server         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Separation rules**
- `assets/js/whiteboard/*` does not import the learner model, the store, the AI or any page. It receives a storage adapter and callbacks.
- The AI service (`server/ai.js`) never sees names, emails or schools. It receives only the question, the expected answer and method (kept secret from the pupil), the board image and the pupil's typed answer and correction.
- The adaptive engine (`learner.js`) receives only structured results: correct or incorrect, misconception labels and status. It never sees images.

---

## 2. Component structure

```
assets/js/whiteboard/
  model.js     Pure document model: pages, items, ops, undo/redo, hit-testing, serialise. Runs in Node (unit tested).
  render.js    Draws backgrounds and items onto any 2D canvas context (screen, thumbnails, export).
  board.js     mountWhiteboard(el, options) → controller. Toolbar, pointer/pen/touch input, palm rejection,
               pinch and wheel zoom, pan, text and maths-symbol editor, pages strip, uploads, autosave, status.
  storage.js   localStorageAdapter (IndexedDB) and serverStorageAdapter (/api/boards); same interface.
  pdf.js       Lazy PDF.js loader: PDF pages → page background images.
  export.js    PNG export and a small built-in PDF writer (JPEG pages). No dependency.
  modes.js     The four operating modes and role permissions (what each mode allows).
assets/js/challenge.js   "Your turn!" challenge: question + whiteboard + answer box + "Check my working".
assets/js/kid.js         Whiteboard page (#/kid/boards): lesson history and saved boards.
server/app.js            /api/boards*, /api/whiteboard/check
server/ai.js             checkWorking(): Claude vision with structured output
```

**Engine interface** (what a tldraw adapter must implement later)

```js
const wb = mountWhiteboard(container, { doc, mode, role, storage, readOnly, onChange, onStatus, toolbar });
wb.getDoc(); wb.setTool('pen'|'highlighter'|'eraser'|'line'|'arrow'|'rect'|'ellipse'|'triangle'|'text'|'select'|'hand');
wb.undo(); wb.redo(); wb.addPage(bg); wb.goToPage(i); wb.setBackground(bg);
wb.addImage(file); wb.addPdf(file); wb.exportPNG(); wb.exportPDF(); wb.pageImage({ maxWidth }) → Blob
wb.save(); wb.destroy();
```

**Operating modes** (`modes.js`)

| Mode | Phase 1 status | Behaviour |
|---|---|---|
| `practice` (independent student practice) | **Built** | All tools, uploads, export, autosave. |
| `ai` (AI-assisted tutoring) | **Built** (challenge page) | As practice, plus "Check my working" (Claude vision or mock analyser), hints that never give the answer, misread correction. |
| `assessment` (formal assessment) | **Partly built (config only)** | No uploads, no AI, no hints, no export by the pupil. Board locks after submit. Timing and invigilation are Planned. |
| `live` (live human tutoring) | **Planned** | Shared board, tutor cursor, presenter follow. Needs real-time sync and tutor accounts (§7). |
| `review` (read-only) | **Built** | Parents view a child's boards without editing. |

---

## 3. Database schema

### Phase 1 (SQLite, built)

```sql
CREATE TABLE boards (
  id TEXT PRIMARY KEY,
  family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  title TEXT NOT NULL, mode TEXT NOT NULL,            -- practice | ai | assessment
  context TEXT NOT NULL DEFAULT '{}',                  -- {kind, topic, question, result…} lesson history
  doc TEXT NOT NULL,                                   -- JSON: pages → items (strokes, shapes, text, images)
  thumb TEXT,                                          -- small JPEG data URL for the history list
  version INTEGER NOT NULL DEFAULT 1,                  -- optimistic concurrency
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX boards_child ON boards(child_id, updated_at);
CREATE TABLE board_assets (
  id TEXT PRIMARY KEY, board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  family_id TEXT NOT NULL, mime TEXT NOT NULL, bytes INTEGER NOT NULL, data BLOB NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE board_checks (                            -- every "Check my working" result (for gap analysis)
  id TEXT PRIMARY KEY, board_id TEXT, child_id TEXT NOT NULL, topic TEXT NOT NULL, status TEXT NOT NULL,
  misconceptions TEXT NOT NULL DEFAULT '[]', source TEXT NOT NULL, created_at INTEGER NOT NULL);
```

### Target (PostgreSQL / Supabase, Planned)

```sql
create table organisations (id uuid primary key, name text not null);                 -- tutoring centres / schools
create table profiles (id uuid primary key references auth.users, role text check (role in ('parent','pupil','tutor','admin')),
  family_id uuid, organisation_id uuid);
create table classrooms (id uuid primary key, organisation_id uuid not null, name text, tutor_id uuid references profiles);
create table classroom_members (classroom_id uuid references classrooms, child_id uuid, primary key (classroom_id, child_id));
create table boards (id uuid primary key, child_id uuid not null, classroom_id uuid, session_id uuid, mode text not null,
  title text, context jsonb, doc jsonb, version int not null default 1, created_at timestamptz, updated_at timestamptz);
create table board_ops (board_id uuid, seq bigint, actor uuid, op jsonb, created_at timestamptz, primary key (board_id, seq)); -- real-time log
create table board_assets (id uuid primary key, board_id uuid, storage_path text not null, mime text, bytes int);  -- Supabase Storage, private bucket
create table working_checks (id uuid primary key, board_id uuid, child_id uuid, topic text, status text, misconceptions jsonb,
  transcription text, corrected boolean, model text, created_at timestamptz);
-- Row-level security (examples)
alter table boards enable row level security;
create policy "family reads own children's boards" on boards for select using (child_id in (select id from children where family_id = auth_family_id()));
create policy "tutor reads boards in own classrooms" on boards for select using (classroom_id in (select id from classrooms where tutor_id = auth.uid()));
```

---

## 4. API requirements

| Method and path | Phase 1 | Purpose and rules |
|---|---|---|
| `GET /api/boards?childId=` | Built | Lesson history for one child. The child must belong to the caller's family. |
| `POST /api/boards` | Built | Create `{childId, title, mode, context, doc}`. |
| `GET /api/boards/:id` | Built | Full board. 404 unless the board belongs to the caller's family. |
| `PUT /api/boards/:id` | Built | Save `{doc, thumb, context, version}`. Returns 409 if `version` is stale (another device saved). The board is limited to 3 MB of JSON. |
| `DELETE /api/boards/:id` | Built | Delete a board and its assets. |
| `POST /api/boards/:id/assets` | Built | Raw image upload. Only PNG, JPEG and WebP are accepted, checked by magic bytes and not just the header. Limits: 5 MB per asset, 60 MB per family. |
| `GET /api/boards/:id/assets/:assetId` | Built | Served only to the owning family, with `nosniff` and `Content-Disposition: inline`. |
| `POST /api/whiteboard/check` | Built | `{childId, boardId?, image (base64 JPEG/PNG ≤ 2 MB), question{topic, prompt, answer, method[]}, given, correction?}` → `{source, transcription, interpreted, status, misconceptions[], hint, nextStep, praise}`. The response never contains the answer. Falls back to the mock analyser when AI is off. Counts towards the family's AI limit. |
| WebSocket `/rt/boards/:id` | Planned | Real-time ops and presence (Phase 3). |
| `POST /api/sessions/:id/video-token` | Planned | Video conferencing room tokens (Phase 4). |

PDFs are rendered to images **in the browser** with PDF.js, and only page images are uploaded. The server never parses PDF files.

---

## 5. Security and data protection

- **Authenticated access.** Every board route requires the session cookie. Writes also require the `X-Studywise: 1` header, which blocks CSRF.
- **Isolation.** Every query filters by `family_id` from the session, never by an ID sent from the client alone. Board IDs are random (72 bits), and that is not relied on for access. Classroom isolation is Planned and will work through the RLS policies in §3.
- **Role-based permissions.** Mode permissions are enforced in the component (`modes.js`) and repeated on the server where it matters: in assessment mode the server rejects `/api/whiteboard/check`. *Limitation:* today a pupil uses the parent's session after a PIN gate, so the server cannot tell parent from pupil. Pupil-scoped session tokens are Phase 2.
- **Secure file storage.** Uploads are type-checked by magic bytes, size-limited, stored in the database (Phase 1) or a private bucket (target), and served only to the owner. SVG and HTML uploads are rejected.
- **AI.** Keys stay on the server. Requests are rate-limited and contain no personal data. Output is checked so the answer is never revealed, and a hint that would reveal it is replaced. Images are not kept by Anthropic beyond its standard API retention. Studywise stores the board itself, but not a separate copy of the image sent for checking.
- **Children's data (UK GDPR and the Age Appropriate Design Code).** Boards belong to the family and are deleted with the child or family (`ON DELETE CASCADE`). Pupils' boards are not public, and there is no sharing link in Phase 1. Parents can view everything a child created. Before launch, the privacy notice must mention AI checking of handwriting.
- **CSP.** The only new external script host is `https://cdnjs.cloudflare.com`, for the pinned PDF.js build. `worker-src blob:` is needed for its worker. Images may be `blob:` or `data:`.

---

## 6. Dependencies and licensing

| Package | Licence | Phase 1 | Notes |
|---|---|---|---|
| PDF.js (`pdfjs-dist` 3.11.174, cdnjs) | Apache-2.0 | **Used**, loaded lazily | Only when a PDF is uploaded. Pinned version. Vendor it into `assets/vendor/` if CDN use is not allowed. |
| tldraw SDK | tldraw licence: production use needs a **commercial licence key** (trial and hobby terms show a watermark) | **Not used** | Needs commercial approval. The engine interface in §2 is designed so tldraw can replace the canvas engine without changing pages or storage. |
| MathLive | MIT | Not used, **Planned** (Phase 2) | Equation editing with a virtual keyboard. About 800 KB, so lazy-load it. |
| KaTeX | MIT | Not used, **Planned** (Phase 2) | Rendering typed equations onto the board and in AI feedback. |
| Next.js, React, TypeScript, Tailwind | MIT | Not used | Platform migration (Phase 5) only if it is approved. |
| Supabase (Postgres, Auth, Storage, Realtime) | Apache-2.0 (self-host) or managed plans | Not used | Target data layer. Schema in §3. |
| Yjs (if CRDT sync is chosen) | MIT | Planned (Phase 3) | Alternative: tldraw sync, or Supabase Realtime broadcast of `board_ops`. |
| Anthropic SDK | MIT | Already used | Vision check reuses the existing client. |

---

## 7. Implementation roadmap

| Phase | Scope | Status |
|---|---|---|
| **1. Core board + AI check** | Canvas engine: pen with pressure, highlighter, stroke eraser, colours and thickness, line, arrow, rectangle, ellipse, triangle, text with maths symbols, select and move, undo and redo, multiple pages, plain/grid/graph/lined backgrounds, zoom and pan (wheel, pinch, hand), stylus and touch with palm rejection, image upload, PDF upload and annotation, autosave (IndexedDB or server), export to PNG and PDF, responsive toolbar, lesson history, parent read-only view, "Your turn!" challenge after lesson videos with Claude vision checking, misread correction, and results recorded in the learner model. | **This release** |
| 2. Maths input and accounts | MathLive equation editor and KaTeX rendering on the board, handwriting recognition improvements (correction feedback loop), pupil-scoped logins, assessment mode timing and invigilation, pixel eraser, lasso select. | Planned |
| 3. Real-time collaboration | `board_ops` log and WebSocket or Supabase Realtime, presence and cursors, tutor/pupil permissions per board, conflict resolution (CRDT). | Planned |
| 4. Live tutoring | Tutor accounts, classrooms, scheduling, video conferencing (for example LiveKit or Daily) beside the board, session recordings (consent). | Planned |
| 5. Platform migration (if approved) | Next.js, TypeScript and Tailwind shell, Supabase Auth and RLS, tldraw adapter (after licence approval), data migration from SQLite. | Planned |

---

## 8. Testing strategy

- **Unit (Node, `tests/whiteboard.test.js`)**: document ops, undo/redo, page operations, eraser hit-testing, serialisation round trip, size limits, mode permissions and the PDF writer output structure.
- **API (`tests/api.test.js`)**: board CRUD, version conflicts (409), cross-family isolation (404), asset magic-byte checks and limits, `/api/whiteboard/check` with a fake Claude server (answer leak guard, correction re-check, mock analyser when AI is off), and assessment-mode rejection.
- **End-to-end (Playwright)**: draw with mouse and with a simulated pen, undo/redo, shapes, text, pages, backgrounds, zoom, image upload, export, autosave and reload, and the challenge flow from lesson video to check, correction and result, at desktop and tablet sizes.
- **Manual device checks** before each release: iPad with Apple Pencil, Android tablet with stylus, Chromebook touch, Windows pen. These cover pressure and palm rejection.

---

## 9. Estimated running costs (Phase 1)

| Item | Estimate |
|---|---|
| Claude vision check (Opus 5.5 at $4 per million input tokens and $20 per million output tokens; about 1,000 image tokens, about 1,200 prompt tokens and about 1,000–1,800 output and thinking tokens at medium effort) | **about $0.03–0.05 per check** (about 2.5–4p). At 3 checks per pupil per day that is about £2–3.50 per active pupil per month. The 40 calls/hour family limit applies. |
| Mock analyser (no AI) | £0 |
| Storage | Boards average 20–150 KB of JSON, and image and PDF pages 100–400 KB each. 1,000 pupils × 60 boards ≈ 6–10 GB a year. On Supabase Pro ($25/month including 100 GB of storage) or a VPS disk this is negligible. |
| PDF.js | Free (CDN or self-hosted). |
| tldraw commercial licence | Quote needed (Phase 5, only if approved). |
| Real-time and video (later) | Supabase Realtime is included in Pro up to its quotas. Video costs about $0.002–0.004 per participant-minute (LiveKit Cloud or Daily); for example, 1,000 hours of 1:1 tutoring a month ≈ $250–500. |

---

## 10. Incomplete integrations (clearly flagged)

- **Claude vision checking** needs `ANTHROPIC_API_KEY` on the server. Without it the mock analyser runs: it marks the typed answer, picks out known misconceptions from wrong answers, and lets the pupil type their working. It cannot read handwriting, and the UI says so.
- **MathLive and KaTeX**: not connected. Equations are typed text with maths symbols.
- **tldraw**: not used until a commercial licence is approved.
- **Supabase/Postgres, real-time, tutor accounts, classrooms and video**: designed (§3, §7), not built.
- **Local mode** (no server): boards are kept in this browser's IndexedDB only.
