import type { PlanDocument } from "../types"

export function ScheduleSection({ plan }: { plan: PlanDocument }) {
  return (
    <section className="planner-section" id="schedule">
      <div className="planner-section-heading"><div><span className="planner-kicker">THE RUN OF SHOW</span><h2>Event schedule</h2></div><span className="section-count">{plan.schedule.length} activities</span></div>
      <div className="schedule-list">
        {plan.schedule.map((item, index) => (
          <article className="schedule-item" key={`${item.startTime}-${item.title}-${index}`}>
            <div className="schedule-time"><b>{item.startTime}</b><span>{item.endTime}</span></div>
            <div className="schedule-pin"><span /></div>
            <div className="schedule-copy"><div className="schedule-title-row"><h3>{item.title}</h3><span className={`priority priority-${item.priority.toLowerCase()}`}>{item.priority}</span></div><p>{item.description}</p><span className="schedule-owner">↳ {item.owner}</span></div>
          </article>
        ))}
      </div>
    </section>
  )
}
