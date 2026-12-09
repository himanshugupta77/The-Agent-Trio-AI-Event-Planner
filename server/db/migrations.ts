import type { DatabaseSync } from "node:sqlite"

type Migration = { version: number; name: string; sql: string }

const migrations: Migration[] = [
  {
    version: 1,
    name: "create persistent event plans",
    sql: `
      CREATE TABLE plans (
        id TEXT PRIMARY KEY,
        event_json TEXT NOT NULL,
        plan_json TEXT NOT NULL,
        agent_activity_json TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('approved', 'warnings', 'unresolved')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX plans_updated_at_idx ON plans(updated_at DESC);
    `,
  },
]

export function applyMigrations(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL
  )`)

  const isApplied = db.prepare("SELECT version FROM schema_migrations WHERE version = ?")
  const recordMigration = db.prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)")

  for (const migration of migrations) {
    if (isApplied.get(migration.version)) continue
    db.exec("BEGIN IMMEDIATE")
    try {
      db.exec(migration.sql)
      recordMigration.run(migration.version, migration.name, new Date().toISOString())
      db.exec("COMMIT")
    } catch (error) {
      db.exec("ROLLBACK")
      throw error
    }
  }
}
