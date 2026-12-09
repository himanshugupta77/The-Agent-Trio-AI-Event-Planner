import { describe, expect, it } from "vitest"
import { eventInputSchema } from "../server/schemas.js"
import { reconcileBudget, runAgentWorkflow, scheduleConflicts, type AiRequest } from "../server/orchestrator.js"
import { discoverModel, rankCompatibleModels, requestJson } from "../server/provider.js"
import { eventFixture } from "./fixtures"

const mastermind = {
  analysis: "A focused workshop with a defined audience and limited setup window.",
  planningSteps: [
    { title: "Confirm the venue", detail: "Check room access, seating and equipment before invitations go out.", priority: "High" },
    { title: "Coordinate speakers", detail: "Confirm the agenda and presentation needs.", priority: "High" },
    { title: "Manage guest responses", detail: "Track RSVPs against the expected attendance.", priority: "High" },
    { title: "Prepare materials", detail: "Have handouts and supplies ready for the session.", priority: "Medium" },
  ],
  taskBreakdown: Array.from({ length: 6 }, (_, index) => ({ title: `Planning task ${index + 1}`, category: "Preparation", owner: index % 2 ? "Venue team" : "Host team", priority: index < 2 ? "High" : "Medium", reason: "It needs to be complete before guests arrive.", dependencies: index === 0 ? [] : [`Planning task ${index}`] })),
  assumptions: ["The venue has accessible restrooms."],
}

function workhorse(overlap: boolean) {
  const schedule = [
    { startTime: "09:00", endTime: "10:00", title: "Check-in and welcome", description: "Register attendees and share the day plan.", owner: "Host team", priority: "High" },
    { startTime: overlap ? "09:45" : "10:00", endTime: "11:00", title: "Opening session", description: "Introduce the topic and speakers.", owner: "Host team", priority: "High" },
    { startTime: "11:00", endTime: "12:00", title: "Workshop session", description: "Run the guided activity.", owner: "Facilitator", priority: "High" },
    { startTime: "12:00", endTime: "13:00", title: "Closing and questions", description: "Gather feedback and share next steps.", owner: "Facilitator", priority: "Medium" },
  ]
  return {
    summary: "A balanced one-day workshop plan for the expected attendee group.",
    schedule,
    budget: [
      { category: "Venue", amount: 30_000, rationale: "Room and setup for the workshop.", expenses: [{ item: "Room hire", amount: 30_000, note: "Estimate for the day" }] },
      { category: "Catering", amount: 25_000, rationale: "Refreshments for the event attendees.", expenses: [{ item: "Refreshments", amount: 25_000, note: "Per-person estimate" }] },
      { category: "Equipment", amount: 20_000, rationale: "Presentation and workshop equipment.", expenses: [{ item: "AV kit", amount: 20_000, note: "One-day estimate" }] },
      { category: "Materials", amount: 15_000, rationale: "Supplies for the workshop exercises.", expenses: [{ item: "Handouts", amount: 15_000, note: "Printed materials estimate" }] },
    ],
    checklist: Array.from({ length: 8 }, (_, index) => ({ title: index === 0 ? "Confirm guest list and attendee count" : `Prepare workshop task ${index + 1}`, category: index === 0 ? "Guest management" : "Preparation", priority: index < 2 ? "High" : "Medium", dueDate: "2030-03-18", assignedTo: "Host team" })),
    risks: [{ title: "Speaker delay", detail: "A speaker may be delayed on the day.", mitigation: "Prepare an opening activity that can start early.", severity: "Medium" }],
    assumptions: ["The venue can supply seating."],
  }
}

describe("event input validation", () => {
  it("rejects invalid dates, nonpositive budgets, invalid currencies and zero guests", () => {
    const invalid = eventInputSchema.safeParse({ ...eventFixture, eventDate: "2030-02-31", totalBudget: -1, currency: "ZZZ", guests: 0 })
    expect(invalid.success).toBe(false)
  })

  it("rejects a missing required event type", () => {
    const { eventType: _eventType, ...missingType } = eventFixture
    expect(eventInputSchema.safeParse(missingType).success).toBe(false)
  })
})

describe("independent plan validation and orchestration", () => {
  it("reconciles allocations and expense lines to the selected currency precision", () => {
    const categories = [
      { category: "A", amount: 1, rationale: "One estimate", expenses: [{ item: "A1", amount: 1, note: "Estimate" }] },
      { category: "B", amount: 1, rationale: "Another estimate", expenses: [{ item: "B1", amount: 1, note: "Estimate" }] },
      { category: "C", amount: 1, rationale: "Another estimate", expenses: [{ item: "C1", amount: 1, note: "Estimate" }] },
    ]
    const result = reconcileBudget(categories, 101.01, "INR")
    expect(result.reduce((sum, category) => sum + category.amount, 0)).toBe(101.01)
    expect(result.every((category) => Math.round(category.expenses.reduce((sum, item) => sum + item.amount, 0) * 100) === Math.round(category.amount * 100))).toBe(true)
  })

  it("detects overlapping time ranges independently", () => {
    expect(scheduleConflicts(workhorse(true).schedule)).toEqual(expect.arrayContaining([expect.objectContaining({ area: "timing", severity: "blocking" })]))
    expect(scheduleConflicts(workhorse(false).schedule)).toHaveLength(0)
  })

  it("runs three separate agents and sends blocking findings through a correction cycle", async () => {
    const calls: string[] = []
    let workhorseCalls = 0
    let advocateCalls = 0
    const fakeRequest: AiRequest = async <T,>(instructions: string): Promise<T> => {
      calls.push(instructions)
      if (instructions.startsWith("You are Mastermind")) return mastermind as T
      if (instructions.startsWith("You are Workhorse")) return workhorse(++workhorseCalls === 1) as T
      if (instructions.startsWith("You are Devil's Advocate") && ++advocateCalls === 1) return {
        decision: "revise",
        findings: [{ severity: "blocking", area: "timing", message: "Give registration a transition before the opening session." }],
        checks: [{ label: "Schedule", detail: "A correction is required." }],
      } as T
      return { decision: "approved", findings: [], checks: [{ label: "Schedule", detail: "No overlaps remain." }] } as T
    }

    const result = await runAgentWorkflow({ event: eventFixture }, fakeRequest)
    expect(calls).toHaveLength(5)
    expect(calls.map((prompt) => prompt.match(/You are ([^,.]+)/)?.[1])).toEqual(["Mastermind", "Workhorse", "Devil's Advocate", "Workhorse", "Devil's Advocate"])
    expect(result.plan.review.correctionRounds).toBe(1)
    expect(result.plan.review.status).toBe("approved")
    expect(result.plan.allocatedTotal).toBe(eventFixture.totalBudget)
    expect(result.plan.budget.reduce((sum, category) => sum + category.amount, 0)).toBe(eventFixture.totalBudget)
    expect(result.plan.checklist).toHaveLength(8)
    expect(result.agentActivity.advocate.correctionsRequested).toBe(1)
  })

  it("leaves a plan unresolved after the two allowed correction rounds", async () => {
    let workhorseCalls = 0
    let advocateCalls = 0
    const fakeRequest: AiRequest = async <T,>(instructions: string): Promise<T> => {
      if (instructions.startsWith("You are Mastermind")) return mastermind as T
      if (instructions.startsWith("You are Workhorse")) { workhorseCalls++; return workhorse(true) as T }
      advocateCalls++
      return { decision: "revise", findings: [{ severity: "blocking", area: "timing", message: "The first two activities still overlap." }], checks: [] } as T
    }
    const result = await runAgentWorkflow({ event: eventFixture }, fakeRequest)
    expect(workhorseCalls).toBe(3)
    expect(advocateCalls).toBe(3)
    expect(result.plan.review.correctionRounds).toBe(2)
    expect(result.plan.review.status).toBe("unresolved")
    expect(result.plan.review.approved).toBe(false)
  })
})

describe("AI provider configuration", () => {
  it("returns a configuration error instead of substituting a plan when the API key is missing", async () => {
    const previousKey = process.env.GEMINI_API_KEY
    process.env.GEMINI_API_KEY = ""
    await expect(requestJson("Mastermind", { event: eventFixture })).rejects.toMatchObject({
      statusCode: 503,
      message: "Gemini API is not configured. Please add your GEMINI_API_KEY to the backend .env file.",
    })
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = previousKey
  })

  it("filters non-text and preview models, then ranks efficient general Gemini models first", () => {
    const ranked = rankCompatibleModels([
      { name: "models/gemini-2.5-pro", supportedActions: ["generateContent"] },
      { name: "models/gemini-2.5-flash-lite", supportedActions: ["generateContent"] },
      { name: "models/gemini-2.5-flash", supportedActions: ["generateContent"], tunedModelInfo: {} },
      { name: "models/imagen-4", supportedActions: ["generateImages"] },
      { name: "models/gemini-3-flash-preview", supportedActions: ["generateContent"] },
      { name: "models/text-embedding-004", supportedActions: ["embedContent"] },
    ])
    expect(ranked.map((model) => model.name)).toEqual([
      "models/gemini-2.5-flash",
      "models/gemini-2.5-flash-lite",
      "models/gemini-2.5-pro",
    ])
  })

  it("discovers, ranks, and verifies a model using structured JSON generation", async () => {
    const generatedWith: Array<{ model: string; config: Record<string, unknown> }> = []
    const client = {
      models: {
        list: async () => ({
          async *[Symbol.asyncIterator]() {
            yield { name: "models/gemini-2.5-pro", supportedActions: ["generateContent"] }
            yield { name: "models/gemini-2.5-flash", supportedActions: ["generateContent"] }
          },
        }),
        generateContent: async (request: { model: string; config: Record<string, unknown> }) => {
          generatedWith.push(request)
          return { text: '{"ok":true}' }
        },
      },
    } as never

    await expect(discoverModel(client, "auto")).resolves.toBe("models/gemini-2.5-flash")
    expect(generatedWith).toHaveLength(1)
    expect(generatedWith[0].model).toBe("models/gemini-2.5-flash")
    expect(generatedWith[0].config.responseMimeType).toBe("application/json")
    expect(generatedWith[0].config.responseJsonSchema).toMatchObject({
      type: "object",
      properties: { ok: { type: "boolean" } },
      required: ["ok"],
    })
  })

  it("does not switch away from an explicitly configured unavailable model", async () => {
    let generationCount = 0
    const client = {
      models: {
        list: async () => ({
          async *[Symbol.asyncIterator]() {
            yield { name: "models/gemini-2.5-flash", supportedActions: ["generateContent"] }
          },
        }),
        generateContent: async () => { generationCount++; return { text: '{"ok":true}' } },
      },
    } as never

    await expect(discoverModel(client, "gemini-not-listed")).rejects.toMatchObject({
      statusCode: 503,
      message: expect.stringContaining("does not support text generation"),
    })
    expect(generationCount).toBe(0)
  })
})
