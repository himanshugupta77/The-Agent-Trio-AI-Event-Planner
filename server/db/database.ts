import { mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { applyMigrations } from "./migrations.js"

const defaultDatabasePath = process.env.VERCEL === "1" ? "/tmp/agent-trio-planner.sqlite" : "data/planner.sqlite"

export function openDatabase(path = process.env.DATABASE_PATH || defaultDatabasePath): DatabaseSync {
  const databasePath = path === ":memory:" ? path : resolve(path)
  if (databasePath !== ":memory:") mkdirSync(dirname(databasePath), { recursive: true })
  const db = new DatabaseSync(databasePath, { timeout: 5_000 })
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;")
  applyMigrations(db)
  return db
}
