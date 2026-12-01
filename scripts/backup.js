// Make a database backup now:  npm run backup
// Uses DATABASE_FILE, BACKUP_DIR (default data/backups) and BACKUP_KEEP (days, default 14).
import { openDb } from '../server/db.js';
import { backupNow, pruneBackups } from '../server/backup.js';
const D = openDb();
const file = backupNow(D); const removed = pruneBackups();
console.log(`Backup written to ${file}${removed ? ` · ${removed} old backup${removed > 1 ? 's' : ''} removed` : ''}`);
D.close();
