import { randomUUID } from "node:crypto"
import { Router, type Request, type Response } from "express"
import { z } from "zod"
import { eventInputSchema } from "../schemas.js"
import { runAgentWorkflow } from "../orchestrator.js"
import type { WorkflowEvent, WorkflowProgress } from "../types.js"
import { HttpError } from "../errors.js"
import type { PlanRepository } from "../db/repository.js"
import type { PlanRecord } from "../types.js"

const revisionRequestSchema = z.object({ revisionNote: z.string().trim().max(2000).optional().default("") }).strict()
const checklistUpdateSchema = z.object({ completed: z.boolean() }).strict()

function wantsStream(request: Request): boolean {
  return request.get("accept")?.includes("text/event-stream") === true
}

function startStream(response: Response): void {
  response.status(200)
  response.set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  })
  response.flushHeaders()
}

function writeEvent(response: Response, event: WorkflowEvent): void {
  if (response.destroyed || response.writableEnded) return
  response.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
}

function statusEmitter(response: Response, streaming: boolean) {
  return (event: WorkflowProgress) => {
    if (streaming) writeEvent(response, event)
  }
}

function validateBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body)
  if (!result.success) throw new HttpError(400, "validation_error", "Please correct the highlighted fields and try again.", result.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })))
  return result.data
}

function routeParam(request: Request, name: string): string {
  const value = request.params[name]
  const resolved = Array.isArray(value) ? value[0] : value
  if (!resolved) throw new HttpError(400, "invalid_route_parameter", "The requested identifier is invalid.")
  return resolved
}

async function execute(request: Request, response: Response, db: PlanRepository, task: "generate" | "revise"): Promise<void> {
  const streaming = wantsStream(request)
  let event: ReturnType<typeof eventInputSchema.parse> | undefined
  let previous: PlanRecord["plan"] | undefined
  let revisionNote = ""
  if (task === "generate") {
    event = validateBody(eventInputSchema, request.body)
  } else {
    const existing = await db.getPlan(routeParam(request, "id"))
    if (!existing) throw new HttpError(404, "plan_not_found", "This saved plan could not be found.")
    const input = validateBody(revisionRequestSchema, request.body ?? {})
    event = existing.event
    previous = existing.plan
    revisionNote = input.revisionNote
  }

  if (streaming) startStream(response)
  try {
    if (!event) throw new HttpError(400, "invalid_event", "Event details are required.")
    const generated = await runAgentWorkflow({ event, previousPlan: previous, revisionNote, onProgress: statusEmitter(response, streaming) })
    const now = new Date().toISOString()
    let record
    if (task === "generate") {
      record = { id: randomUUID(), ...generated, createdAt: now, updatedAt: now }
      await db.insertPlan(record)
    } else {
      const existing = await db.getPlan(routeParam(request, "id"))
      if (!existing) throw new HttpError(404, "plan_not_found", "This saved plan could not be found.")
      record = { id: existing.id, ...generated, createdAt: existing.createdAt, updatedAt: now }
      if (!(await db.updatePlan(record))) throw new HttpError(404, "plan_not_found", "This saved plan could not be found.")
    }

    if (streaming) {
      writeEvent(response, { type: "result", record })
      response.end()
    } else {
      response.status(task === "generate" ? 201 : 200).json({ plan: record })
    }
  } catch (error) {
    if (streaming) {
      writeEvent(response, { type: "error", error: error instanceof Error ? error.message : "Plan generation failed." })
      response.end()
      return
    }
    throw error
  }
}

export function createPlansRouter(db: PlanRepository, generationLimiter: ReturnType<typeof import("express-rate-limit").rateLimit>): Router {
  const router = Router()
  router.get("/", async (_request: Request, response: Response) => response.json({ plans: await db.listPlans() }))
  router.post("/generate", generationLimiter, async (request: Request, response: Response) => execute(request, response, db, "generate"))
  router.get("/:id", async (request: Request, response: Response) => {
    const plan = await db.getPlan(routeParam(request, "id"))
    if (!plan) throw new HttpError(404, "plan_not_found", "This saved plan could not be found.")
    response.json({ plan })
  })
  router.post("/:id/revise", generationLimiter, async (request: Request, response: Response) => execute(request, response, db, "revise"))
  router.patch("/:id/checklist/:itemId", async (request: Request, response: Response) => {
    const input = validateBody(checklistUpdateSchema, request.body)
    const plan = await db.updateChecklistItem(routeParam(request, "id"), routeParam(request, "itemId"), input.completed)
    if (!plan) throw new HttpError(404, "plan_item_not_found", "This plan or checklist item could not be found.")
    response.json({ plan })
  })
  router.delete("/:id", async (request: Request, response: Response) => {
    if (!(await db.deletePlan(routeParam(request, "id")))) throw new HttpError(404, "plan_not_found", "This saved plan could not be found.")
    response.status(204).end()
  })
  return router
}
