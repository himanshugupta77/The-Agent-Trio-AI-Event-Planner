import { z } from "zod"

export const EVENT_TYPES = [
  "College Fest",
  "Birthday Party",
  "Wedding",
  "Workshop",
  "Conference",
  "Corporate Event",
  "Cultural Event",
  "Other",
] as const

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function currencyDigits(value: string): number {
  return new Intl.NumberFormat("en", { style: "currency", currency: value }).resolvedOptions().maximumFractionDigits ?? 2
}

function isCurrency(value: string): boolean {
  try {
    new Intl.NumberFormat("en", { style: "currency", currency: value }).format(1)
    return true
  } catch {
    return false
  }
}

export const eventInputSchema = z.object({
  name: z.string().trim().max(100, "Event name must be 100 characters or fewer").optional().default(""),
  eventType: z.enum(EVENT_TYPES),
  eventDate: z.string().refine(isCalendarDate, "Enter a valid event date"),
  totalBudget: z.number().finite().positive().max(1_000_000_000_000, "Budget is too large"),
  currency: z.string().regex(/^[A-Z]{3}$/, "Enter a 3-letter currency code").refine(isCurrency, "Choose a supported currency"),
  guests: z.number().int().min(1, "At least one guest is required").max(100_000, "Guest count is too large"),
}).strict().superRefine((event, context) => {
  if (!isCalendarDate(event.eventDate)) return
  const today = new Date().toISOString().slice(0, 10)
  if (event.eventDate < today) context.addIssue({ code: "custom", path: ["eventDate"], message: "Event date cannot be in the past" })
  const factor = 10 ** currencyDigits(event.currency)
  if (Math.abs(event.totalBudget * factor - Math.round(event.totalBudget * factor)) > 1e-6) {
    context.addIssue({ code: "custom", path: ["totalBudget"], message: `Budget supports at most ${currencyDigits(event.currency)} decimal places for ${event.currency}` })
  }
})

export const planningStepSchema = z.object({
  title: z.string().min(2).max(120),
  detail: z.string().min(3).max(500),
  priority: z.enum(["High", "Medium", "Low"]),
}).strict()

export const assignedTaskSchema = z.object({
  title: z.string().min(2).max(140),
  category: z.string().min(2).max(60),
  owner: z.string().min(2).max(100),
  priority: z.enum(["High", "Medium", "Low"]),
  reason: z.string().min(3).max(300),
  dependencies: z.array(z.string().min(2).max(140)).max(24),
}).strict()

export const mastermindOutputSchema = z.object({
  analysis: z.string().min(10).max(1200),
  planningSteps: z.array(planningStepSchema).min(4).max(12),
  taskBreakdown: z.array(assignedTaskSchema).min(6).max(24),
  assumptions: z.array(z.string().min(3).max(300)).max(12),
}).strict()

export const scheduleItemSchema = z.object({
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM time"),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM time"),
  title: z.string().min(2).max(120),
  description: z.string().min(3).max(500),
  owner: z.string().min(2).max(100),
  priority: z.enum(["High", "Medium", "Low"]),
}).strict()

export const expenseSchema = z.object({
  item: z.string().min(2).max(120),
  amount: z.number().finite().nonnegative(),
  note: z.string().min(2).max(300),
}).strict()

export const budgetCategorySchema = z.object({
  category: z.string().min(2).max(80),
  amount: z.number().finite().nonnegative(),
  rationale: z.string().min(3).max(400),
  expenses: z.array(expenseSchema).min(1).max(8),
}).strict()

export const checklistDraftSchema = z.object({
  title: z.string().min(3).max(160),
  category: z.string().min(2).max(80),
  priority: z.enum(["High", "Medium", "Low"]),
  dueDate: z.string().nullable().refine((value) => value === null || isCalendarDate(value), "Use a valid YYYY-MM-DD date or null"),
  assignedTo: z.string().min(2).max(100),
}).strict()

export const checklistItemSchema = checklistDraftSchema.extend({
  id: z.string().uuid(),
  completed: z.boolean(),
})

export const riskSchema = z.object({
  title: z.string().min(3).max(120),
  detail: z.string().min(3).max(400),
  mitigation: z.string().min(3).max(400),
  severity: z.enum(["High", "Medium", "Low"]),
}).strict()

export const workhorseOutputSchema = z.object({
  summary: z.string().min(10).max(1200),
  schedule: z.array(scheduleItemSchema).min(4).max(20),
  budget: z.array(budgetCategorySchema).min(4).max(12),
  checklist: z.array(checklistDraftSchema).min(8).max(40),
  risks: z.array(riskSchema).min(1).max(16),
  assumptions: z.array(z.string().min(3).max(300)).max(16),
}).strict()

export const findingSchema = z.object({
  severity: z.enum(["blocking", "warning"]),
  area: z.enum(["budget", "timing", "guest", "missing task", "practicality", "risk", "assumption"]),
  message: z.string().min(3).max(500),
}).strict()

export const advocateOutputSchema = z.object({
  decision: z.enum(["approved", "revise"]),
  findings: z.array(findingSchema).max(30),
  checks: z.array(z.object({ label: z.string().min(2).max(100), detail: z.string().min(3).max(400) }).strict()).max(12),
}).strict()

export type EventInput = z.infer<typeof eventInputSchema>
export type MastermindOutput = z.infer<typeof mastermindOutputSchema>
export type WorkhorseOutput = z.infer<typeof workhorseOutputSchema>
export type AdvocateOutput = z.infer<typeof advocateOutputSchema>
export type ChecklistItem = z.infer<typeof checklistItemSchema>
export type Finding = z.infer<typeof findingSchema>
