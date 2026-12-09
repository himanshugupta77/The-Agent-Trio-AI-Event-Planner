import type { PlanDocument } from "../types"

const areaLabel: Record<string, string> = { budget: "Budget", timing: "Timing", guest: "Guest needs", "missing task": "Missing task", practicality: "Practicality", risk: "Risk", assumption: "Assumption" }

export function ReviewSection({ plan }: { plan: PlanDocument }) {
  return (
    <section className="planner-section" id="checks">
      <div className="planner-section-heading"><div><span className="planner-kicker">DEVIL'S ADVOCATE</span><h2>Review and risks</h2></div><span className={`review-pill review-${plan.review.status}`}>{plan.review.correctionRounds} correction{plan.review.correctionRounds === 1 ? "" : "s"}</span></div>
      <div className="review-checks">
        {plan.review.checks.map((check) => <article className={`review-check check-${check.status}`} key={check.id}><span className="review-check-icon">{check.status === "passed" ? "✓" : check.status === "warning" ? "!" : "×"}</span><div><b>{check.label}</b><p>{check.detail}</p></div></article>)}
      </div>
      {plan.review.unresolvedIssues.length > 0 && <div className="finding-group finding-blocking"><h3>Unresolved issues</h3><ul>{plan.review.unresolvedIssues.map((finding, index) => <li key={`${finding.message}-${index}`}><b>{areaLabel[finding.area] || finding.area}</b><span>{finding.message}</span></li>)}</ul><p>This plan is not fully approved. Review these items before relying on it.</p></div>}
      {plan.review.warnings.length > 0 && <div className="finding-group finding-warning"><h3>Warnings to review</h3><ul>{plan.review.warnings.map((finding, index) => <li key={`${finding.message}-${index}`}><b>{areaLabel[finding.area] || finding.area}</b><span>{finding.message}</span></li>)}</ul></div>}
      <div className="risks-assumptions-grid">
        <div><h3>Risks and mitigation</h3>{plan.risks.length ? <ul className="risk-list">{plan.risks.map((risk, index) => <li key={`${risk.title}-${index}`}><div><b>{risk.title}</b><span className={`priority priority-${risk.severity.toLowerCase()}`}>{risk.severity}</span></div><p>{risk.detail}</p><small>Plan: {risk.mitigation}</small></li>)}</ul> : <p>No additional risks were reported by the agents.</p>}</div>
        <div><h3>Assumptions</h3>{plan.assumptions.length ? <ul className="assumption-list">{plan.assumptions.map((assumption, index) => <li key={`${assumption}-${index}`}>{assumption}</li>)}</ul> : <p>No assumptions were reported.</p>}</div>
      </div>
    </section>
  )
}
