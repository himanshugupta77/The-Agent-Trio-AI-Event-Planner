import type { ChecklistItem, PlanDocument } from "../types"

type Props = { plan: PlanDocument; busyItem?: string | null; onToggle: (item: ChecklistItem, completed: boolean) => void }

export function ChecklistSection({ plan, busyItem, onToggle }: Props) {
  const completeCount = plan.checklist.filter((item) => item.completed).length
  return (
    <section className="planner-section" id="checklist">
      <div className="planner-section-heading"><div><span className="planner-kicker">SMALL STEPS, TRACKED</span><h2>Event checklist</h2></div><span className="section-count">{completeCount} / {plan.checklist.length} complete</span></div>
      <div className="checklist-progress" aria-label={`${completeCount} of ${plan.checklist.length} checklist items complete`}><span style={{ width: `${plan.checklist.length ? completeCount / plan.checklist.length * 100 : 0}%` }} /></div>
      <ul className="checklist-list">
        {plan.checklist.map((item) => (
          <li className={item.completed ? "checklist-item is-complete" : "checklist-item"} key={item.id}>
            <label className="checklist-main"><input type="checkbox" checked={item.completed} disabled={busyItem === item.id} onChange={(event) => onToggle(item, event.target.checked)} /><span className="checkmark" aria-hidden="true" /><span className="checklist-title">{item.title}</span></label>
            <div className="checklist-meta"><span>{item.category}</span><span className={`priority priority-${item.priority.toLowerCase()}`}>{item.priority}</span><span>{item.dueDate ? `Due ${item.dueDate}` : "No due date"}</span><span>↳ {item.assignedTo}</span></div>
          </li>
        ))}
      </ul>
      <p className="checklist-note">Ticked tasks are saved to the database as you go.</p>
    </section>
  )
}
