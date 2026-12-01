// Database backups: a consistent copy of the live SQLite database (VACUUM INTO works while the app is running).
// The server makes one every night; `npm run backup` makes one now. Copies older than BACKUP_KEEP days (default 14,
// as promised in the privacy policy) are deleted. Copy the backups folder off the server too: see docs/DEPLOY.md.
import { mkdirSync, readdirSync, statSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const backupDir = () => process.env.BACKUP_DIR || 'data/backups';
const stamp = d => d.toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/^(\d{8})(\d{4})$/, '$1-$2');

/** Write a backup now. Returns the file path. */
export function backupNow(D, { dir = backupDir(), now = new Date() } = {}) {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `studywise-${stamp(now)}.db`);
  if (existsSync(file)) unlinkSync(file);
  D.db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  return file;
}
/** Remove backups older than `keep` days. Returns the number removed. */
export function pruneBackups({ dir = backupDir(), keep = +(process.env.BACKUP_KEEP || 14), now = Date.now() } = {}) {
  if (!existsSync(dir)) return 0; let n = 0;
  for (const f of readdirSync(dir)) { if (!/^studywise-\d{8}-\d{4}\.db$/.test(f)) continue; const p = join(dir, f); if (now - statSync(p).mtimeMs > keep * 864e5) { unlinkSync(p); n++; } }
  return n;
}
/** Has a backup been made today (server time)? */
export function backedUpToday({ dir = backupDir(), now = new Date() } = {}) {
  if (!existsSync(dir)) return false; const day = stamp(now).slice(0, 8);
  return readdirSync(dir).some(f => f.startsWith(`studywise-${day}-`));
}
