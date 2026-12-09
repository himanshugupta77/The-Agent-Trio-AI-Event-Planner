import type { AgentActivity, AgentName, AgentProgress } from "../types"

type LiveStatus = { type: "status"; agent: AgentName; status: AgentProgress["status"] | "idle" | "error"; message: string; details?: unknown }
export type LiveAgentState = Partial<Record<AgentName, LiveStatus>>

type Props = { activity?: AgentActivity; live?: LiveAgentState }

const agentInfo = [
  { id: "mastermind" as const, number: "01", name: "Mastermind", role: "Breaks down the event", color: "plum" },
  { id: "workhorse" as const, number: "02", name: "Workhorse", role: "Builds the working plan", color: "amber" },
  { id: "advocate" as const, number: "03", name: "Devil's Advocate", role: "Checks and requests corrections", color: "sage" },
]

function statusText(status?: string): string {
  if (status === "running") return "Working"
  if (status === "reviewing") return "Reviewing"
  if (status === "correction") return "Correction requested"
  if (status === "error") return "Stopped with an error"
  if (status === "completed") return "Completed"
  return "Waiting"
}

export function AgentActivityCards({ activity, live }: Props) {
  return (
    <section className="planner-section" id="agents">
      <div className="planner-section-heading">
        <div><span className="planner-kicker">THE THREE AGENTS</span><h2>Real work, in order</h2></div>
        <p>Each card reflects the backend workflow and its review result.</p>
      </div>
      <div className="agent-grid">
        {agentInfo.map((agent) => {
          const progress = live?.[agent.id]
          const status = progress?.status || "completed" as const
          const message = progress?.message
          const fallbackMessage = agent.id === "mastermind" && activity?.mastermind
            ? activity.mastermind.output.analysis
            : agent.id === "workhorse" && activity?.workhorse
              ? activity.workhorse.summary
              : agent.id === "advocate" && activity?.advocate
                ? activity.advocate.findings.length ? `${activity.advocate.findings.length} finding(s); ${activity.advocate.correctionsRequested} correction cycle(s).` : `Review complete; ${activity.advocate.correctionsRequested} correction cycle(s).`
                : "Waiting for a plan run."
          return (
            <article className={`agent-card agent-${agent.color}`} key={agent.id}>
              <div className="agent-card-top"><span className="agent-number">{agent.number}</span><span className={`agent-status status-${status}`}>{statusText(status)}</span></div>
              <h3>{agent.name}</h3>
              <p className="agent-role">{agent.role}</p>
              <p className="agent-message">{message || fallbackMessage}</p>
              {agent.id === "mastermind" && activity?.mastermind && (
                <details className="agent-details"><summary>{activity.mastermind.output.planningSteps.length} planning steps · {activity.mastermind.output.taskBreakdown.length} assigned tasks</summary>
                  <ol>{activity.mastermind.output.planningSteps.map((step, index) => <li key={`${step.title}-${index}`}><b>{step.title}</b><span>{step.detail}</span></li>)}</ol>
                  <div className="agent-task-list">{activity.mastermind.output.taskBreakdown.map((task, index) => { const dependencies = task.dependencies || []; return <span key={`${task.title}-${index}`}>{task.title} <small>· {task.owner} · {task.priority}{dependencies.length ? ` · Depends on ${dependencies.join(", ")}` : " · No dependencies"}</small></span> })}</div>
                </details>
              )}
              {agent.id === "workhorse" && activity?.workhorse && <div className="agent-counts"><span>{activity.workhorse.scheduleCount} schedule items</span><span>{activity.workhorse.budgetCategoryCount} budget groups</span><span>{activity.workhorse.checklistCount} checklist tasks</span></div>}
              {agent.id === "advocate" && activity?.advocate && activity.advocate.findings.length > 0 && <ul className="agent-findings">{activity.advocate.findings.slice(0, 3).map((finding, index) => <li key={`${finding.message}-${index}`}>{finding.message}</li>)}</ul>}
            </article>
          )
        })}
      </div>
    </section>
  )
}
