import type { PlanRecord } from "../types"

type Props = { record: PlanRecord }

export function formatMoney(amount: number, currency: string): string {
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount) }
  catch { return `${currency} ${amount.toLocaleString()}` }
}

function dateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone: "UTC" }).format(date)
}

export function EventOverview({ record }: Props) {
  const { event, plan } = record
  const title = event.name.trim() || event.eventType
  const status = plan.review.status === "approved" ? "Reviewed" : plan.review.status === "warnings" ? "Reviewed with warnings" : "Needs attention"
  return (
    <section className="overview-card" id="overview">
      <div className="overview-top"><span className="planner-kicker">YOUR EVENT PLAN</span><span className={`review-pill review-${plan.review.status}`}>{status}</span></div>
      <div className="overview-content"><div><h2>{title}</h2><p>{plan.summary}</p></div><div className="overview-stamp" aria-hidden="true"><span>AGENT</span><b>TRIO</b><span>REVIEWED</span></div></div>
      <div className="overview-metrics">
        <div><span>Event type</span><b>{event.eventType}</b></div>
        <div><span>Date</span><b>{dateLabel(event.eventDate)}</b></div>
        <div><span>Total budget</span><b>{formatMoney(event.totalBudget, event.currency)}</b></div>
        <div><span>Guests</span><b>{event.guests.toLocaleString()}</b></div>
      </div>
      <div className="saved-banner"><span className="saved-dot" /> Saved in the local planner database <span className="saved-time">Updated {new Date(record.updatedAt).toLocaleString()}</span></div>
    </section>
  )
}
