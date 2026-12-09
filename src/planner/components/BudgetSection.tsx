import { formatMoney } from "./EventOverview"
import type { EventInput, PlanDocument } from "../types"

export function BudgetSection({ event, plan }: { event: EventInput; plan: PlanDocument }) {
  return (
    <section className="planner-section" id="budget">
      <div className="planner-section-heading"><div><span className="planner-kicker">THE NUMBERS, CHECKED</span><h2>Budget allocation</h2></div><span className="budget-total-chip">{formatMoney(plan.allocatedTotal, event.currency)} allocated</span></div>
      <div className="budget-summary"><div><span>Entered limit</span><b>{formatMoney(plan.totalBudget, event.currency)}</b></div><div><span>Remaining</span><b>{formatMoney(plan.remainingBudget, event.currency)}</b></div><div className="budget-check-mark"><span aria-hidden="true">✓</span><small>Server checked</small></div></div>
      <div className="budget-bars">
        {plan.budget.map((category, index) => (
          <article className="budget-row" key={`${category.category}-${index}`}>
            <div className="budget-row-head"><div><h3>{category.category}</h3><p>{category.rationale}</p></div><div className="budget-amount"><b>{formatMoney(category.amount, event.currency)}</b><span>{category.percentage.toLocaleString(undefined, { maximumFractionDigits: 1 })}%</span></div></div>
            <div className="budget-track" role="img" aria-label={`${category.category}, ${category.percentage}% of budget`}><span style={{ width: `${Math.max(0, Math.min(100, category.percentage))}%` }} /></div>
            <details className="expense-details"><summary>{category.expenses.length} itemized estimate{category.expenses.length === 1 ? "" : "s"}</summary><ul>{category.expenses.map((expense, itemIndex) => <li key={`${expense.item}-${itemIndex}`}><span>{expense.item}<small>{expense.note}</small></span><b>{formatMoney(expense.amount, event.currency)}</b></li>)}</ul></details>
          </article>
        ))}
      </div>
      <p className="budget-note">Amounts are planning estimates. Vendors, venues, and services have not been booked.</p>
    </section>
  )
}
