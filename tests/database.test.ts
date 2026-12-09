import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { openDatabase } from "../server/db/database.js"
import { getPlan, insertPlan, updateChecklistItem } from "../server/db/plans.js"
import { planFixture } from "./fixtures.js"

const temporaryDirectories: string[] = []

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

describe("SQLite plan persistence", () => {
  it("keeps the saved plan and checklist progress after reopening the database", () => {
    const directory = mkdtempSync(join(tmpdir(), "agent-trio-db-"))
    temporaryDirectories.push(directory)
    const path = join(directory, "planner.sqlite")
    const firstConnection = openDatabase(path)
    const plan = planFixture()

    insertPlan(firstConnection, plan)
    const updated = updateChecklistItem(firstConnection, plan.id, "item-fixture", true)
    expect(updated?.plan.checklist[0]?.completed).toBe(true)
    firstConnection.close()

    const reopenedConnection = openDatabase(path)
    const restored = getPlan(reopenedConnection, plan.id)
    expect(restored?.event.name).toBe("Workshop day")
    expect(restored?.plan.checklist[0]?.completed).toBe(true)
    reopenedConnection.close()
  })
})
