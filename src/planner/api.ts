import type { AgentProgress, EventInput, PlanRecord, PlanSummary, WorkflowEvent } from "./types"

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "")

function apiUrl(path: string): string {
  return API_BASE_URL ? `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}` : path
}

async function readError(response: Response): Promise<string> {
  const body = await response.json().catch(() => null) as { error?: { message?: string } } | null
  return body?.error?.message || `Request failed (${response.status}). Please try again.`
}

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(url), { ...init, headers: { "Content-Type": "application/json", ...init?.headers } })
  if (!response.ok) throw new Error(await readError(response))
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export async function getHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  return jsonRequest("/api/health")
}

export async function listPlans(): Promise<PlanSummary[]> {
  const result = await jsonRequest<{ plans: PlanSummary[] }>("/api/plans")
  return result.plans
}

export async function getPlan(id: string): Promise<PlanRecord> {
  const result = await jsonRequest<{ plan: PlanRecord }>(`/api/plans/${encodeURIComponent(id)}`)
  return result.plan
}

export async function deletePlan(id: string): Promise<void> {
  await jsonRequest<void>(`/api/plans/${encodeURIComponent(id)}`, { method: "DELETE" })
}

export async function updateChecklist(id: string, itemId: string, completed: boolean): Promise<PlanRecord> {
  const result = await jsonRequest<{ plan: PlanRecord }>(`/api/plans/${encodeURIComponent(id)}/checklist/${encodeURIComponent(itemId)}`, {
    method: "PATCH",
    body: JSON.stringify({ completed }),
  })
  return result.plan
}

export async function runPlanWorkflow(
  url: string,
  payload: EventInput | { revisionNote: string },
  onProgress: (progress: AgentProgress) => void,
): Promise<PlanRecord> {
  const response = await fetch(apiUrl(url), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error(await readError(response))
  if (!response.body) throw new Error("The server did not return workflow updates. Please retry.")

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let record: PlanRecord | undefined
  let providerError: string | undefined
  const dispatch = (block: string) => {
    let data = ""
    for (const line of block.split(/\r?\n/)) if (line.startsWith("data:")) data += line.slice(5).trim()
    if (!data) return
    const event = JSON.parse(data) as WorkflowEvent
    if (event.type === "status") onProgress(event)
    if (event.type === "result") record = event.record
    if (event.type === "error") providerError = event.error
  }

  while (true) {
    const { value, done } = await reader.read()
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done })
    const blocks = buffer.split(/\r?\n\r?\n/)
    buffer = blocks.pop() || ""
    blocks.forEach(dispatch)
    if (done) break
  }
  if (buffer.trim()) dispatch(buffer)
  if (providerError) throw new Error(providerError)
  if (!record) throw new Error("The planning workflow ended before returning a saved plan.")
  return record
}
