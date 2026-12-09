import type { DatabaseSync } from "node:sqlite"
import type { EventInput } from "../schemas.js"
import type { PlanRecord } from "../types.js"

export type PlanSummary = {
  id: string
  name: string
  eventType: EventInput["eventType"]
  eventDate: string
  totalBudget: number
  currency: string
  guests: number
  status: PlanRecord["plan"]["review"]["status"]
  createdAt: string
  updatedAt: string
}

type Row = { id: string; event_json: string; plan_json: string; agent_activity_json: string; created_at: string; updated_at: string }

function recordFromRow(row: Row): PlanRecord {
  return {
    id: row.id,
    event: JSON.parse(row.event_json) as EventInput,
    plan: JSON.parse(row.plan_json) as PlanRecord["plan"],
    agentActivity: JSON.parse(row.agent_activity_json) as PlanRecord["agentActivity"],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function insertPlan(db: DatabaseSync, record: PlanRecord): void {
  db.prepare(`INSERT INTO plans (id, event_json, plan_json, agent_activity_json, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
    record.id,
    JSON.stringify(record.event),
    JSON.stringify(record.plan),
    JSON.stringify(record.agentActivity),
    record.plan.review.status,
    record.createdAt,
    record.updatedAt,
  )
}

export function updatePlan(db: DatabaseSync, record: PlanRecord): boolean {
  const result = db.prepare(`UPDATE plans SET event_json = ?, plan_json = ?, agent_activity_json = ?, status = ?, updated_at = ? WHERE id = ?`).run(
    JSON.stringify(record.event),
    JSON.stringify(record.plan),
    JSON.stringify(record.agentActivity),
    record.plan.review.status,
    record.updatedAt,
    record.id,
  )
  return result.changes > 0
}

export function listPlans(db: DatabaseSync): PlanSummary[] {
  const rows = db.prepare(`SELECT id, event_json, plan_json, created_at, updated_at FROM plans ORDER BY updated_at DESC`).all() as Row[]
  return rows.map((row) => {
    const event = JSON.parse(row.event_json) as EventInput
    const plan = JSON.parse(row.plan_json) as PlanRecord["plan"]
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

export function getPlan(db: DatabaseSync, id: string): PlanRecord | null {
  const row = db.prepare(`SELECT id, event_json, plan_json, agent_activity_json, created_at, updated_at FROM plans WHERE id = ?`).get(id) as Row | undefined
  return row ? recordFromRow(row) : null
}

export function updateChecklistItem(db: DatabaseSync, id: string, itemId: string, completed: boolean): PlanRecord | null {
  db.exec("BEGIN IMMEDIATE")
  try {
    const record = getPlan(db, id)
    if (!record) {
      db.exec("ROLLBACK")
      return null
    }
    const item = record.plan.checklist.find((task) => task.id === itemId)
    if (!item) {
      db.exec("ROLLBACK")
      return null
    }
    item.completed = completed
    record.updatedAt = new Date().toISOString()
    const saved = updatePlan(db, record)
    if (!saved) throw new Error("The plan disappeared while its checklist was being updated")
    db.exec("COMMIT")
    return record
  } catch (error) {
    db.exec("ROLLBACK")
    throw error
  }
}

export function deletePlan(db: DatabaseSync, id: string): boolean {
  return db.prepare("DELETE FROM plans WHERE id = ?").run(id).changes > 0
}
