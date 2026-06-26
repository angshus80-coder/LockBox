const fs = require('fs');
const path = require('path');
const config = require('./config');

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });

function createDatabase(databasePath) {
  try {
    const Database = require('better-sqlite3');
    return new Database(databasePath);
  } catch (err) {
    const { DatabaseSync } = require('node:sqlite');
    console.warn('better-sqlite3 is unavailable; using Node built-in sqlite fallback.');
    const sqlite = new DatabaseSync(databasePath);
    sqlite.pragma = (statement) => sqlite.exec(`PRAGMA ${statement}`);
    sqlite.transaction = (fn) => (...args) => {
      sqlite.exec('BEGIN');
      try {
        const result = fn(...args);
        sqlite.exec('COMMIT');
        return result;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    };
    return sqlite;
  }
}

const db = createDatabase(config.databasePath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function migrate() {
  const migrationDir = path.resolve(config.rootDir, 'migrations');
  const files = fs.readdirSync(migrationDir).filter((file) => file.endsWith('.sql')).sort();
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    )
  `);
  const applied = new Set(db.prepare('SELECT filename FROM schema_migrations').all().map((row) => row.filename));
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationDir, file), 'utf8');
    const tx = db.transaction(() => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (filename, applied_at) VALUES (?, ?)')
        .run(file, new Date().toISOString());
    });
    tx();
    console.log(`Applied migration ${file}`);
  }
}

if (require.main === module && process.argv[2] === 'migrate') {
  migrate();
}

module.exports = { db, migrate };
