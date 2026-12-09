import type { EventInput } from "../schemas.js"
import type { PlanRecord } from "../types.js"
import type { PlanSummary } from "./plans.js"

export interface PlanRepository {
  initialize(): Promise<void>
  close(): Promise<void>
  insertPlan(record: PlanRecord): Promise<void>
  updatePlan(record: PlanRecord): Promise<boolean>
  listPlans(): Promise<PlanSummary[]>
  getPlan(id: string): Promise<PlanRecord | null>
  updateChecklistItem(id: string, itemId: string, completed: boolean): Promise<PlanRecord | null>
  deletePlan(id: string): Promise<boolean>
}

export type PlanRow = {
  id: string
  event_json: EventInput | string
  plan_json: PlanRecord["plan"] | string
  agent_activity_json: PlanRecord["agentActivity"] | string
  created_at: string
  updated_at: string
}

export function parseJsonColumn<T>(value: T | string): T {
  return (typeof value === "string" ? JSON.parse(value) : value) as T
}

export function recordFromRow(row: PlanRow): PlanRecord {
  return {
    id: row.id,
    event: parseJsonColumn(row.event_json),
    plan: parseJsonColumn(row.plan_json),
    agentActivity: parseJsonColumn(row.agent_activity_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
