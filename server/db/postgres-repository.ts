import { attachDatabasePool } from "@vercel/functions"
import { Pool, type PoolClient } from "pg"
import type { EventInput } from "../schemas.js"
import type { PlanRecord } from "../types.js"
import type { PlanRepository, PlanRow } from "./repository.js"
import { recordFromRow } from "./repository.js"
import type { PlanSummary } from "./plans.js"

const MIGRATION_LOCK_ID = 1_924_710_053

const PLAN_SELECT = `SELECT id, event_json, plan_json, agent_activity_json, created_at, updated_at
  FROM plans`

export class PostgresPlanRepository implements PlanRepository {
  private readonly pool: Pool
  private initialization?: Promise<void>

  constructor(connectionString: string, isVercel: boolean) {
    this.pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    })
    if (isVercel) attachDatabasePool(this.pool)
  }

  initialize(): Promise<void> {
    if (!this.initialization) {
      this.initialization = this.applyMigrations().catch((error: unknown) => {
        this.initialization = undefined
        throw error
      })
    }
    return this.initialization
  }

  async close(): Promise<void> {
    await this.pool.end()
  }

  async insertPlan(record: PlanRecord): Promise<void> {
    await this.pool.query(
      `INSERT INTO plans (id, event_json, plan_json, agent_activity_json, status, created_at, updated_at)
       VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, $5, $6, $7)`,
      [
        record.id,
        JSON.stringify(record.event),
        JSON.stringify(record.plan),
        JSON.stringify(record.agentActivity),
        record.plan.review.status,
        record.createdAt,
        record.updatedAt,
      ],
    )
  }

  async updatePlan(record: PlanRecord): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE plans SET event_json = $1::jsonb, plan_json = $2::jsonb, agent_activity_json = $3::jsonb,
       status = $4, updated_at = $5 WHERE id = $6`,
      [
        JSON.stringify(record.event),
        JSON.stringify(record.plan),
        JSON.stringify(record.agentActivity),
        record.plan.review.status,
        record.updatedAt,
        record.id,
      ],
    )
    return (result.rowCount ?? 0) > 0
  }

  async listPlans(): Promise<PlanSummary[]> {
    const result = await this.pool.query<Pick<PlanRow, "id" | "event_json" | "plan_json" | "created_at" | "updated_at">>(
      `SELECT id, event_json, plan_json, created_at, updated_at FROM plans ORDER BY updated_at DESC`,
    )
    return result.rows.map((row) => {
      const event = parseColumn<EventInput>(row.event_json)
      const plan = parseColumn<PlanRecord["plan"]>(row.plan_json)
      return {
        id: row.id,
        name: event.name?.trim() || event.eventType,
        eventType: event.eventType,
        eventDate: event.eventDate,
        totalBudget: event.totalBudget,
        currency: event.currency,
        guests: event.guests,
        status: plan.review.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }
    })
  }

  async getPlan(id: string): Promise<PlanRecord | null> {
    const result = await this.pool.query<PlanRow>(`${PLAN_SELECT} WHERE id = $1`, [id])
    return result.rows[0] ? recordFromRow(result.rows[0]) : null
  }

  async updateChecklistItem(id: string, itemId: string, completed: boolean): Promise<PlanRecord | null> {
    const client = await this.pool.connect()
    let transactionStarted = false
    try {
      await client.query("BEGIN")
      transactionStarted = true
      const result = await client.query<PlanRow>(`${PLAN_SELECT} WHERE id = $1 FOR UPDATE`, [id])
      const row = result.rows[0]
      if (!row) {
        await client.query("ROLLBACK")
        transactionStarted = false
        return null
      }

      const record = recordFromRow(row)
      const item = record.plan.checklist.find((task) => task.id === itemId)
      if (!item) {
        await client.query("ROLLBACK")
        transactionStarted = false
        return null
      }

      item.completed = completed
      record.updatedAt = new Date().toISOString()
      const saved = await updatePlanWithClient(client, record)
      if (!saved) throw new Error("The plan disappeared while its checklist was being updated")
      await client.query("COMMIT")
      transactionStarted = false
      return record
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query("ROLLBACK")
        } catch {
          // Preserve the original query error if the connection also rejects rollback.
        }
      }
      throw error
    } finally {
      client.release()
    }
  }

  async deletePlan(id: string): Promise<boolean> {
    const result = await this.pool.query("DELETE FROM plans WHERE id = $1", [id])
    return (result.rowCount ?? 0) > 0
  }

  private async applyMigrations(): Promise<void> {
    const client = await this.pool.connect()
    try {
      await client.query("BEGIN")
      await client.query("SELECT pg_advisory_xact_lock($1)", [MIGRATION_LOCK_ID])
      await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      )`)

      const applied = await client.query("SELECT version FROM schema_migrations WHERE version = $1", [1])
      if (applied.rowCount === 0) {
        await client.query(`CREATE TABLE IF NOT EXISTS plans (
          id TEXT PRIMARY KEY,
          event_json JSONB NOT NULL,
          plan_json JSONB NOT NULL,
          agent_activity_json JSONB NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('approved', 'warnings', 'unresolved')),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`)
        await client.query("CREATE INDEX IF NOT EXISTS plans_updated_at_idx ON plans(updated_at DESC)")
        await client.query(
          "INSERT INTO schema_migrations (version, name, applied_at) VALUES ($1, $2, $3)",
          [1, "create persistent event plans", new Date().toISOString()],
        )
      }
      await client.query("COMMIT")
    } catch (error) {
      try {
        await client.query("ROLLBACK")
      } catch {
        // Preserve the original migration error if rollback also fails.
      }
      throw error
    } finally {
      client.release()
    }
  }
}

function parseColumn<T>(value: T | string): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T
}

async function updatePlanWithClient(client: PoolClient, record: PlanRecord): Promise<boolean> {
  const result = await client.query(
    `UPDATE plans SET event_json = $1::jsonb, plan_json = $2::jsonb, agent_activity_json = $3::jsonb,
     status = $4, updated_at = $5 WHERE id = $6`,
    [
      JSON.stringify(record.event),
      JSON.stringify(record.plan),
      JSON.stringify(record.agentActivity),
      record.plan.review.status,
      record.updatedAt,
      record.id,
    ],
  )
  return (result.rowCount ?? 0) > 0
}
