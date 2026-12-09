import type { EventInput, PlanRecord } from "../src/planner/types"

export const eventFixture: EventInput = {
  name: "Workshop day",
  eventType: "Workshop",
  eventDate: "2030-03-20",
  totalBudget: 100_000,
  currency: "INR",
  guests: 120,
}

export function planFixture(): PlanRecord {
  return {
    id: "plan-fixture",
    event: eventFixture,
    plan: {
      summary: "A practical one-day workshop plan.",
      schedule: [{ startTime: "09:00", endTime: "10:00", title: "Welcome", description: "Check in and introduce the program.", owner: "Host team", priority: "High" }],
      budget: [{ category: "Venue", amount: 100_000, percentage: 100, rationale: "Room and setup.", expenses: [{ item: "Room", amount: 100_000, note: "Estimate" }] }],
      totalBudget: 100_000,
      allocatedTotal: 100_000,
      remainingBudget: 0,
      checklist: [{ id: "item-fixture", title: "Confirm guest list and attendance count", category: "Guest management", priority: "High", dueDate: "2030-03-19", assignedTo: "Host team", completed: false }],
      risks: [{ title: "Late arrivals", detail: "Guests may arrive after the start.", mitigation: "Open check-in early.", severity: "Medium" }],
      assumptions: ["The venue has basic seating."],
      review: { approved: true, status: "approved", correctionRounds: 0, checks: [{ id: "budget-total", label: "Budget matches your limit", status: "passed", detail: "Exact total." }], warnings: [], unresolvedIssues: [], reviewedAt: "2030-03-01T00:00:00.000Z" },
    },
    agentActivity: {
      mastermind: { status: "completed", output: { analysis: "A focused workshop for a defined group.", planningSteps: [{ title: "Confirm logistics", detail: "Lock in the room and arrival plan.", priority: "High" }], taskBreakdown: [{ title: "Prepare room", category: "Venue", owner: "Host team", priority: "High", reason: "The room needs to be ready before guests arrive.", dependencies: [] }], assumptions: [] } },
      workhorse: { status: "completed", summary: "A practical one-day workshop plan.", scheduleCount: 1, budgetCategoryCount: 1, checklistCount: 1 },
      advocate: { status: "completed", decision: "approved", findings: [], checks: [], correctionsRequested: 0 },
    },
    createdAt: "2030-03-01T00:00:00.000Z",
    updatedAt: "2030-03-01T00:00:00.000Z",
  }
}
