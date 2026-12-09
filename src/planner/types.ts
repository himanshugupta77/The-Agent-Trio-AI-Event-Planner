export type EventType = "College Fest" | "Birthday Party" | "Wedding" | "Workshop" | "Conference" | "Corporate Event" | "Cultural Event" | "Other"
export type Priority = "High" | "Medium" | "Low"

export type EventInput = {
  name: string
  eventType: EventType
  eventDate: string
  totalBudget: number
  currency: string
  guests: number
}

export type Finding = {
  severity: "blocking" | "warning"
  area: "budget" | "timing" | "guest" | "missing task" | "practicality" | "risk" | "assumption"
  message: string
}

export type ChecklistItem = {
  id: string
  title: string
  category: string
  priority: Priority
  dueDate: string | null
  assignedTo: string
  completed: boolean
}

export type PlanDocument = {
  summary: string
  schedule: { startTime: string; endTime: string; title: string; description: string; owner: string; priority: Priority }[]
  budget: { category: string; amount: number; rationale: string; percentage: number; expenses: { item: string; amount: number; note: string }[] }[]
  totalBudget: number
  allocatedTotal: number
  remainingBudget: number
  checklist: ChecklistItem[]
  risks: { title: string; detail: string; mitigation: string; severity: Priority }[]
  assumptions: string[]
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

export type AgentActivity = {
  mastermind: { status: "completed"; output: { analysis: string; planningSteps: { title: string; detail: string; priority: Priority }[]; taskBreakdown: { title: string; category: string; owner: string; priority: Priority; reason: string; dependencies: string[] }[]; assumptions: string[] } }
  workhorse: { status: "completed"; summary: string; scheduleCount: number; budgetCategoryCount: number; checklistCount: number }
  advocate: { status: "completed"; decision: "approved" | "revise"; findings: Finding[]; checks: { label: string; detail: string }[]; correctionsRequested: number }
}

export type PlanRecord = { id: string; event: EventInput; plan: PlanDocument; agentActivity: AgentActivity; createdAt: string; updatedAt: string }
export type PlanSummary = { id: string; name: string; eventType: EventType; eventDate: string; totalBudget: number; currency: string; guests: number; status: PlanDocument["review"]["status"]; createdAt: string; updatedAt: string }
export type AgentName = "mastermind" | "workhorse" | "advocate"
export type AgentProgress = { type: "status"; agent: AgentName; status: "running" | "completed" | "reviewing" | "correction"; message: string; details?: unknown }
export type WorkflowEvent = AgentProgress | { type: "result"; record: PlanRecord } | { type: "error"; error: string }
