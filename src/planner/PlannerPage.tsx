import { useCallback, useEffect, useRef, useState } from "react"
import { AgentActivityCards, type LiveAgentState } from "./components/AgentActivityCards"
import { BudgetSection } from "./components/BudgetSection"
import { ChecklistSection } from "./components/ChecklistSection"
import { EventForm } from "./components/EventForm"
import { EventOverview } from "./components/EventOverview"
import { PlanManager } from "./components/PlanManager"
import { ReviewSection } from "./components/ReviewSection"
import { ScheduleSection } from "./components/ScheduleSection"
import { deletePlan as deleteSavedPlan, getHealth, getPlan, listPlans, runPlanWorkflow, updateChecklist } from "./api"
import type { AgentName, AgentProgress, EventInput, PlanRecord, PlanSummary } from "./types"
import "./planner.css"

const EMPTY_LIVE: LiveAgentState = {}

function initialLive(): LiveAgentState {
  return { mastermind: { type: "status", agent: "mastermind", status: "idle", message: "Waiting for an event." }, workhorse: { type: "status", agent: "workhorse", status: "idle", message: "Waiting for a task plan." }, advocate: { type: "status", agent: "advocate", status: "idle", message: "Waiting for a completed plan." } }
}

export default function PlannerPage() {
  const [record, setRecord] = useState<PlanRecord | null>(null)
  const [savedPlans, setSavedPlans] = useState<PlanSummary[]>([])
  const [live, setLive] = useState<LiveAgentState>(initialLive)
  const [activeAgent, setActiveAgent] = useState<AgentName | null>(null)
  const activeAgentRef = useRef<AgentName | null>(null)
  const [busy, setBusy] = useState(false)
  const [busyItem, setBusyItem] = useState<string | null>(null)
  const [revisionNote, setRevisionNote] = useState("")
  const [error, setError] = useState("")
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null)
  const [loadError, setLoadError] = useState("")

  const refreshPlans = useCallback(async () => {
    setSavedPlans(await listPlans())
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([getHealth(), listPlans()]).then(([health, plans]) => {
      if (!active) return
      setAiConfigured(health.aiConfigured)
      setSavedPlans(plans)
      setLoadError("")
    }).catch((reason: unknown) => {
      if (active) setLoadError(reason instanceof Error ? reason.message : "Could not connect to the planner server.")
    })
    return () => { active = false }
  }, [])

  const acceptProgress = useCallback((progress: AgentProgress) => {
    activeAgentRef.current = progress.agent
    setActiveAgent(progress.agent)
    setLive((current) => ({ ...current, [progress.agent]: progress }))
  }, [])

  const failActiveAgent = (reason: unknown) => {
    setError(reason instanceof Error ? reason.message : "The planning workflow failed. Please try again.")
    const failedAgent = activeAgentRef.current
    setLive((current) => failedAgent ? { ...current, [failedAgent]: { type: "status", agent: failedAgent, status: "error", message: "The server could not complete this agent's step." } } : current)
  }

  async function generate(event: EventInput) {
    setBusy(true)
    setRecord(null)
    setLive(initialLive())
    activeAgentRef.current = null
    setActiveAgent(null)
    setError("")
    setRevisionNote("")
    try {
      const next = await runPlanWorkflow("/api/plans/generate", event, acceptProgress)
      setRecord(next)
      setLive(EMPTY_LIVE)
      await refreshPlans()
      requestAnimationFrame(() => document.getElementById("plan-results")?.scrollIntoView({ behavior: "smooth", block: "start" }))
    } catch (reason) { failActiveAgent(reason) }
    finally { setBusy(false); setActiveAgent(null); activeAgentRef.current = null }
  }

  async function revise() {
    if (!record) return
    setBusy(true)
    setError("")
    setLive(initialLive())
    activeAgentRef.current = null
    setActiveAgent(null)
    try {
      const next = await runPlanWorkflow(`/api/plans/${encodeURIComponent(record.id)}/revise`, { revisionNote }, acceptProgress)
      setRecord(next)
      setLive(EMPTY_LIVE)
      await refreshPlans()
    } catch (reason) { failActiveAgent(reason) }
    finally { setBusy(false); setActiveAgent(null); activeAgentRef.current = null }
  }

  async function openSavedPlan(id: string) {
    setError("")
    setBusy(true)
    try {
      const next = await getPlan(id)
      setRecord(next)
      setLive(EMPTY_LIVE)
      setActiveAgent(null)
      activeAgentRef.current = null
      setRevisionNote("")
      requestAnimationFrame(() => document.getElementById("plan-results")?.scrollIntoView({ behavior: "smooth", block: "start" }))
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not open this saved plan.") }
    finally { setBusy(false) }
  }

  async function removeSavedPlan(id: string) {
    const found = savedPlans.find((item) => item.id === id)
    if (!window.confirm(`Delete the saved plan “${found?.name || "this event"}”? This cannot be undone.`)) return
    try {
      await deleteSavedPlan(id)
      setSavedPlans((current) => current.filter((item) => item.id !== id))
      if (record?.id === id) setRecord(null)
      setError("")
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete this plan.") }
  }

  async function toggleChecklist(item: PlanRecord["plan"]["checklist"][number], completed: boolean) {
    if (!record || busyItem) return
    const currentRecord = record
    setBusyItem(item.id)
    setRecord({ ...currentRecord, plan: { ...currentRecord.plan, checklist: currentRecord.plan.checklist.map((task) => task.id === item.id ? { ...task, completed } : task) } })
    try {
      const updated = await updateChecklist(currentRecord.id, item.id, completed)
      setRecord((current) => current?.id === updated.id ? updated : current)
      await refreshPlans()
    } catch (reason) {
      setRecord((current) => current?.id === currentRecord.id ? currentRecord : current)
      setError(reason instanceof Error ? reason.message : "Could not save checklist progress.")
    } finally { setBusyItem(null) }
  }

  const activeProgress = activeAgent ? live[activeAgent] : undefined

  return (
    <div className="planner-page">
      <header className="planner-header">
        <a className="planner-brand" href="/" aria-label="The Agent Trio home"><span className="planner-brand-mark">A</span><span>The Agent Trio<small>AI Event Planner</small></span></a>
        <nav aria-label="Planner navigation"><a href="/">Home</a><a href="#agents">Agents</a><a href={record ? "#schedule" : "#agents"}>Workflow</a><a href={record ? "#checks" : "#agents"}>Checks</a><a className="planner-nav-cta" href="#event-form">Plan an event <span aria-hidden="true">↗</span></a></nav>
      </header>

      <main className="planner-main">
        <section className="planner-intro">
          <div><span className="planner-eyebrow"><i /> THE EVENT PLANNER, WITH A REVIEW LOOP</span><h1>Make room for<br /><em>a better plan.</em></h1><p>One event brief. Three working agents. A schedule, budget, and checklist checked before you use them.</p></div>
          <div className="intro-orbit" aria-hidden="true"><span className="orbit-line" /><span className="orbit-node node-one">M</span><span className="orbit-node node-two">W</span><span className="orbit-node node-three">D</span><span className="orbit-core">✳</span></div>
        </section>

        {loadError && <div className="planner-alert alert-error" role="alert"><b>Planner server unavailable</b><span>{loadError}</span></div>}
        {aiConfigured === false && <div className="planner-alert alert-config" role="status"><span>Gemini API is not configured. Please add your GEMINI_API_KEY to the backend .env file.</span></div>}
        {error && <div className="planner-alert alert-error" role="alert"><b>Plan action failed</b><span>{error}</span></div>}

        <div className="planner-layout">
          <aside className="planner-sidebar">
            <EventForm busy={busy} onSubmit={generate} />
            <PlanManager plans={savedPlans} activeId={record?.id} onOpen={openSavedPlan} onDelete={removeSavedPlan} />
          </aside>

          <div className="planner-workspace" id="plan-results">
            {record ? <>
              <EventOverview record={record} />
              <AgentActivityCards activity={record.agentActivity} live={live} />
              <div className="revision-panel">
                <div><span className="planner-kicker">NEED A CHANGE?</span><h2>Revise this plan</h2><p>The same three-agent workflow will rebuild and review the saved plan.</p></div>
                <div className="revision-controls"><label className="sr-only" htmlFor="revision-note">What should change?</label><textarea id="revision-note" value={revisionNote} maxLength={2000} placeholder="Optional: add a constraint or change to consider" onChange={(event) => setRevisionNote(event.target.value)} /><button className="planner-secondary" type="button" onClick={revise} disabled={busy}>{busy ? "Agents are revising…" : "Run revision ↻"}</button></div>
              </div>
              <ScheduleSection plan={record.plan} />
              <BudgetSection event={record.event} plan={record.plan} />
              <ChecklistSection plan={record.plan} busyItem={busyItem} onToggle={toggleChecklist} />
              <ReviewSection plan={record.plan} />
            </> : <>
              <div className="empty-workspace"><span className="empty-flower" aria-hidden="true">✳</span><span className="planner-kicker">YOUR PLANNING WORKSPACE</span><h2>Three agents are ready to work.</h2><p>Enter your event details. Mastermind will map the tasks, Workhorse will prepare the plan, and Devil's Advocate will check it and request corrections where needed.</p><a href="#event-form" className="planner-secondary">Enter event details <span aria-hidden="true">↗</span></a></div>
              <AgentActivityCards live={live} />
              {busy && <div className="active-step" role="status"><span className="button-spinner" aria-hidden="true" /><span>{activeProgress?.message || "Connecting to the planning workflow…"}</span></div>}
            </>}
          </div>
        </div>
      </main>

      <footer className="planner-footer" id="help"><div><b>The Agent Trio</b><span>Plan with care. Review every detail.</span></div><p>Generated schedules and estimates are planning recommendations. This app does not book venues, vendors, or services.</p><a href="/">Back to the animated home ↗</a></footer>
    </div>
  )
}
