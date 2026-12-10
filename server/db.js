// KitePrep database (SQLite via Node's built-in node:sqlite — no dependencies).
// Accounts, billing and analytics are relational. Each child's learning record (progress, homework,
// rewards, certificates…) is stored as one JSON document, which is what the app reads and writes.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS families (
    id TEXT PRIMARY KEY, parent_name TEXT NOT NULL, created_at INTEGER NOT NULL, is_demo INTEGER NOT NULL DEFAULT 0,
    plan_tier TEXT NOT NULL DEFAULT 'solo', plan_cycle TEXT NOT NULL DEFAULT 'monthly', plan_status TEXT NOT NULL DEFAULT 'trial',
    trial_ends INTEGER, renews_at INTEGER, cancel_at INTEGER, extra_seats INTEGER NOT NULL DEFAULT 0, add_ons TEXT NOT NULL DEFAULT '[]',
    payment_label TEXT, stripe_customer_id TEXT UNIQUE, stripe_subscription_id TEXT UNIQUE, reward_goals TEXT NOT NULL DEFAULT '[]', updated_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL,
    family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS children (
    id TEXT PRIMARY KEY, family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE, name TEXT NOT NULL, year INTEGER NOT NULL,
    exam_key TEXT NOT NULL, doc TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT, child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE, topic TEXT NOT NULL,
    correct INTEGER NOT NULL, seconds REAL NOT NULL, answered_at INTEGER NOT NULL, year INTEGER NOT NULL, exam_key TEXT NOT NULL, client_id TEXT UNIQUE)`,
  `CREATE INDEX IF NOT EXISTS answers_cohort ON answers(exam_key, year, topic)`,
  `CREATE INDEX IF NOT EXISTS answers_child ON answers(child_id, topic)`,
  `CREATE TABLE IF NOT EXISTS mocks (
    id TEXT PRIMARY KEY, child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE, exam TEXT NOT NULL, exam_key TEXT NOT NULL,
    year INTEGER NOT NULL, correct INTEGER NOT NULL, total INTEGER NOT NULL, pct REAL NOT NULL, seconds REAL NOT NULL, taken_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY, family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE, number TEXT, created_at INTEGER NOT NULL,
    amount_pence INTEGER NOT NULL, description TEXT, status TEXT NOT NULL, hosted_url TEXT, pdf_url TEXT)`,
  `CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY, child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE, month TEXT NOT NULL, created_at INTEGER NOT NULL,
    data TEXT NOT NULL, emailed_at INTEGER, email_status TEXT, UNIQUE(child_id, month))`,
  `CREATE TABLE IF NOT EXISTS stripe_events (id TEXT PRIMARY KEY, type TEXT NOT NULL, received_at INTEGER NOT NULL)`,
  // Whiteboards: one row per board (pages + items as JSON), uploaded pictures and PDF pages as assets, and AI working checks.
  `CREATE TABLE IF NOT EXISTS boards (
    id TEXT PRIMARY KEY, family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE, child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
    title TEXT NOT NULL, mode TEXT NOT NULL, context TEXT NOT NULL DEFAULT '{}', doc TEXT NOT NULL, thumb TEXT, version INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS boards_child ON boards(child_id, updated_at)`,
  `CREATE TABLE IF NOT EXISTS board_assets (
    id TEXT PRIMARY KEY, board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE, family_id TEXT NOT NULL, mime TEXT NOT NULL,
    bytes INTEGER NOT NULL, data BLOB NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS board_assets_family ON board_assets(family_id)`,
  `CREATE TABLE IF NOT EXISTS board_checks (
    id TEXT PRIMARY KEY, board_id TEXT, child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE, topic TEXT NOT NULL, status TEXT NOT NULL,
    misconceptions TEXT NOT NULL DEFAULT '[]', source TEXT NOT NULL, corrected INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  // Every email we send (or try to): for de-duplication, the admin dashboard and support.
  `CREATE TABLE IF NOT EXISTS email_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, family_id TEXT, child_id TEXT, to_addr TEXT NOT NULL, subject TEXT NOT NULL,
    status TEXT NOT NULL, provider_id TEXT, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS email_log_kind ON email_log(kind, family_id, child_id)`,
  // Readiness reports from the 3-day trial (from the day-3 test, or built by the server when the trial ends without one).
  `CREATE TABLE IF NOT EXISTS trial_reports (
    child_id TEXT PRIMARY KEY REFERENCES children(id) ON DELETE CASCADE, family_id TEXT NOT NULL, data TEXT NOT NULL, level INTEGER, no_test INTEGER NOT NULL DEFAULT 0,
    source TEXT NOT NULL, created_at INTEGER NOT NULL, emailed_at INTEGER)`,
  // One-time links: email verification and password reset. Only a hash of the token is stored.
  `CREATE TABLE IF NOT EXISTS auth_tokens (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL,
    created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS auth_tokens_user ON auth_tokens(user_id, kind)`,
  // Error monitoring: browser errors reported by the app, and server errors. Shown on the admin dashboard.
  `CREATE TABLE IF NOT EXISTS errors (
    id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, message TEXT NOT NULL, detail TEXT, url TEXT, agent TEXT, user_id TEXT, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS errors_time ON errors(created_at)`,
  // Question library: questions written by admins (the question itself is JSON in `data`; see assets/js/library.js).
  `CREATE TABLE IF NOT EXISTS library_questions (
    id TEXT PRIMARY KEY, topic TEXT NOT NULL, status TEXT NOT NULL, data TEXT NOT NULL, author TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS library_status ON library_questions(status, topic)`,
  // Free readiness check: parents who asked for the report by email (and whether they want tips). Deleted after 12 months.
  `CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY, email TEXT NOT NULL, tips INTEGER NOT NULL DEFAULT 0, year INTEGER, exam TEXT, overall TEXT, result TEXT NOT NULL,
    unsub_hash TEXT NOT NULL, unsubscribed_at INTEGER, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS leads_email ON leads(email, created_at)`,
  // Skills Studio: foundation check results saved to the parent's account. `data` holds the seed, answers, timings and the
  // parent's notes; the report itself is rebuilt from these by assets/js/skills.js. child_id links it to a child on the account (optional).
  `CREATE TABLE IF NOT EXISTS skill_reports (
    id TEXT PRIMARY KEY, family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE, child_id TEXT REFERENCES children(id) ON DELETE SET NULL,
    subject TEXT NOT NULL, year INTEGER NOT NULL, data TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS skill_reports_family ON skill_reports(family_id, created_at)`,
  // Admin accounts are separate from parent accounts: their own sign-in page, passwords and sessions (cookie kp_admin,
  // sent only to /api/admin). Only addresses listed in ADMIN_EMAILS can have one.
  `CREATE TABLE IF NOT EXISTS admins (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT, setup_hash TEXT, setup_expires INTEGER,
    created_at INTEGER NOT NULL, last_login_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY, admin_id TEXT NOT NULL REFERENCES admins(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL)`,
  // Every change an admin makes (who, what, when).
  `CREATE TABLE IF NOT EXISTS admin_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT, admin_email TEXT NOT NULL, action TEXT NOT NULL, target TEXT, detail TEXT, created_at INTEGER NOT NULL)`,
  // Settings admins can change without a redeploy (e.g. each tutor's ElevenLabs voice).
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)`
];

export function openDb(file = process.env.DATABASE_FILE || 'data/studywise.db') {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  for (const s of SCHEMA) db.exec(s);
  // migrations for databases created by earlier versions
  try { db.exec('ALTER TABLE families ADD COLUMN email_reports INTEGER NOT NULL DEFAULT 1'); } catch { /* already there */ }
  try { db.exec('ALTER TABLE users ADD COLUMN last_seen_at INTEGER'); db.exec('UPDATE users SET last_seen_at = created_at'); } catch { /* already there */ }
  // Email verification: accounts that existed before verification was added are treated as verified.
  try { db.exec('ALTER TABLE users ADD COLUMN email_verified_at INTEGER'); db.exec('UPDATE users SET email_verified_at = created_at'); } catch { /* already there */ }
  // A plain-text copy of each email, so admins can read exactly what was sent.
  try { db.exec('ALTER TABLE email_log ADD COLUMN body TEXT'); } catch { /* already there */ }
  const q = sql => { const st = db.prepare(sql); return { get: (...a) => st.get(...a), all: (...a) => st.all(...a), run: (...a) => st.run(...a) }; };
  const tx = fn => { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
  return { db, q, tx, close: () => db.close() };
}

/** Serialise a family row (plus invoices) into the shape the app uses. */
export function familyDoc(D, fam, user) {
  const kids = D.q('SELECT id FROM children WHERE family_id = ? ORDER BY created_at').all(fam.id).map(r => r.id);
  const invoices = D.q('SELECT * FROM invoices WHERE family_id = ? ORDER BY created_at DESC').all(fam.id).map(i => ({ id: i.number || i.id, date: i.created_at, amount: i.amount_pence / 100, desc: i.description, status: cap(i.status), url: i.hosted_url, pdf: i.pdf_url, method: fam.payment_label || 'Stripe' }));
  const now = Date.now();
  const access = !!fam.is_demo || ['active', 'cancelling', 'past_due'].includes(fam.plan_status) || (fam.plan_status === 'trial' && fam.trial_ends > now);
  return { emailReports: fam.email_reports !== 0, id: fam.id, parentName: fam.parent_name, email: user.email, created: fam.created_at, children: kids, rewardGoals: JSON.parse(fam.reward_goals), notices: [], invoices, access, demo: !!fam.is_demo,
    plan: { tier: fam.plan_tier, cycle: fam.plan_cycle, status: fam.plan_status, trialEnds: fam.trial_ends, renews: fam.renews_at, cancelAt: fam.cancel_at, extraSeats: fam.extra_seats, addOns: JSON.parse(fam.add_ons), method: fam.payment_label ? { label: fam.payment_label } : null, stripe: !!fam.stripe_subscription_id, reminders: true } };
}
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
export const examKey = exams => { const e = (exams || []).filter(x => x !== 'universal'); return e.length ? [...new Set(e)].sort().join('+') : 'universal'; };
