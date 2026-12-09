import type { PlanSummary } from "../types"
import { formatMoney } from "./EventOverview"

type Props = { plans: PlanSummary[]; activeId?: string; onOpen: (id: string) => void; onDelete: (id: string) => void }

function statusName(status: PlanSummary["status"]): string {
  return status === "approved" ? "Reviewed" : status === "warnings" ? "Warnings" : "Needs attention"
}

export function PlanManager({ plans, activeId, onOpen, onDelete }: Props) {
  return (
    <section className="saved-card" id="saved-plans">
      <div className="saved-card-heading"><div><span className="planner-kicker">YOUR LIBRARY</span><h2>Saved plans</h2></div><span className="section-count">{plans.length}</span></div>
      {plans.length === 0 ? <p className="empty-saved">Plans you generate will appear here. They stay available after the server restarts.</p> : (
        <ul className="saved-plan-list">
          {plans.map((plan) => <li className={plan.id === activeId ? "saved-plan active" : "saved-plan"} key={plan.id}>
            <button className="saved-plan-open" type="button" onClick={() => onOpen(plan.id)}><span><b>{plan.name}</b><small>{plan.eventType} · {plan.eventDate}</small><small>{plan.guests.toLocaleString()} guests · {formatMoney(plan.totalBudget, plan.currency)}</small></span><span className={`saved-status saved-${plan.status}`}>{statusName(plan.status)}</span></button>
            <button className="saved-delete" type="button" aria-label={`Delete ${plan.name}`} onClick={() => onDelete(plan.id)}>Delete</button>
          </li>)}
        </ul>
      )}
    </section>
  )
}
