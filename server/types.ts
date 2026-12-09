import type { AdvocateOutput, EventInput, MastermindOutput, WorkhorseOutput, Finding, ChecklistItem } from "./schemas.js"

export type AgentActivity = {
  mastermind: { status: "completed"; output: MastermindOutput }
  workhorse: { status: "completed"; summary: string; scheduleCount: number; budgetCategoryCount: number; checklistCount: number }
  advocate: { status: "completed"; decision: "approved" | "revise"; findings: Finding[]; checks: AdvocateOutput["checks"]; correctionsRequested: number }
}

export type BudgetCategory = WorkhorseOutput["budget"][number] & { percentage: number }

export type PlanDocument = Omit<WorkhorseOutput, "budget" | "checklist"> & {
  budget: BudgetCategory[]
  checklist: ChecklistItem[]
  totalBudget: number
  allocatedTotal: number
  remainingBudget: number
  review: {
    approved: boolean
    status: "approved" | "warnings" | "unresolved"
    correctionRounds: number
    checks: { id: string; label: string; status: "passed" | "warning" | "failed"; detail: string }[]
    warnings: Finding[]
    unresolvedIssues: Finding[]
    reviewedAt: string
  }
}

export type PlanRecord = {
  id: string
  event: EventInput
  plan: PlanDocument
  agentActivity: AgentActivity
  createdAt: string
  updatedAt: string
}

export type WorkflowProgress = {
  type: "status"
  agent: "mastermind" | "workhorse" | "advocate"
  status: "running" | "completed" | "reviewing" | "correction"
  message: string
  details?: unknown
}

export type WorkflowEvent = WorkflowProgress | { type: "result"; record: PlanRecord } | { type: "error"; error: string }
