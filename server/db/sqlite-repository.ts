import type { DatabaseSync } from "node:sqlite"
import type { PlanRecord } from "../types.js"
import { openDatabase } from "./sqlite.js"
import { deletePlan, getPlan, insertPlan, listPlans, updateChecklistItem, updatePlan } from "./plans.js"
import type { PlanRepository } from "./repository.js"

export class SQLitePlanRepository implements PlanRepository {
  private readonly database: DatabaseSync

  constructor(path?: string) {
    this.database = openDatabase(path)
  }

  async initialize(): Promise<void> {}

  async close(): Promise<void> {
    this.database.close()
  }

  async insertPlan(record: PlanRecord): Promise<void> {
    insertPlan(this.database, record)
  }

  async updatePlan(record: PlanRecord): Promise<boolean> {
    return updatePlan(this.database, record)
  }

  async listPlans() {
    return listPlans(this.database)
  }

  async getPlan(id: string) {
    return getPlan(this.database, id)
  }

  async updateChecklistItem(id: string, itemId: string, completed: boolean) {
    return updateChecklistItem(this.database, id, itemId, completed)
  }

  async deletePlan(id: string): Promise<boolean> {
    return deletePlan(this.database, id)
  }
}
