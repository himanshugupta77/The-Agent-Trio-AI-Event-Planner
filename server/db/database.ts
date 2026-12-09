import { PostgresPlanRepository } from "./postgres-repository.js"
import { SQLitePlanRepository } from "./sqlite-repository.js"
import type { PlanRepository } from "./repository.js"

export { openDatabase } from "./sqlite.js"

export function createPlanRepository(): PlanRepository {
  const connectionString = process.env.DATABASE_URL?.trim()
  const isVercel = process.env.VERCEL === "1"

  if (connectionString) return new PostgresPlanRepository(connectionString, isVercel)
  if (isVercel) {
    throw new Error("DATABASE_URL is required on Vercel. Configure it with the pooled Neon Postgres connection string.")
  }

  return new SQLitePlanRepository()
}
