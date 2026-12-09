import { useState, type FormEvent } from "react"
import type { EventInput, EventType } from "../types"

type Props = { busy: boolean; onSubmit: (event: EventInput) => void }
type Errors = Partial<Record<keyof EventInput, string>>

const EVENT_TYPES: EventType[] = ["College Fest", "Birthday Party", "Wedding", "Workshop", "Conference", "Corporate Event", "Cultural Event", "Other"]
const CURRENCIES = [
  ["INR", "INR · Indian rupee"], ["USD", "USD · US dollar"], ["EUR", "EUR · Euro"], ["GBP", "GBP · Pound sterling"],
  ["AED", "AED · UAE dirham"], ["AUD", "AUD · Australian dollar"], ["CAD", "CAD · Canadian dollar"], ["SGD", "SGD · Singapore dollar"], ["JPY", "JPY · Japanese yen"],
]
const currencyPlaces: Record<string, number> = { JPY: 0 }

function todayLocal(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export function EventForm({ busy, onSubmit }: Props) {
  const [name, setName] = useState("")
  const [eventType, setEventType] = useState<EventType | "">("")
  const [eventDate, setEventDate] = useState("")
  const [totalBudget, setTotalBudget] = useState("")
  const [currency, setCurrency] = useState("INR")
  const [guests, setGuests] = useState("")
  const [errors, setErrors] = useState<Errors>({})

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Errors = {}
    const budget = Number(totalBudget)
    const guestCount = Number(guests)
    if (!eventType) next.eventType = "Choose an event type."
    if (!eventDate) next.eventDate = "Choose the event date."
    else if (!isCalendarDate(eventDate)) next.eventDate = "Enter a valid date."
    else if (eventDate < todayLocal()) next.eventDate = "Choose today or a future date."
    if (!totalBudget || !Number.isFinite(budget) || budget <= 0) next.totalBudget = "Enter a budget greater than zero."
    else {
      const factor = 10 ** (currencyPlaces[currency] ?? 2)
      if (Math.abs(budget * factor - Math.round(budget * factor)) > 1e-6) next.totalBudget = `Use no more than ${currencyPlaces[currency] ?? 2} decimal places.`
    }
    if (!guests || !Number.isInteger(guestCount) || guestCount <= 0) next.guests = "Enter a whole guest count greater than zero."
    setErrors(next)
    if (Object.keys(next).length || !eventType) return
    onSubmit({ name: name.trim(), eventType, eventDate, totalBudget: budget, currency, guests: guestCount })
  }

  const errorFor = (field: keyof EventInput) => errors[field] ? <span className="field-error" id={`event-${field}-error`}>{errors[field]}</span> : null

  return (
    <section className="form-card" id="event-form">
      <div className="form-card-title"><div><span className="planner-kicker">START WITH THE DETAILS</span><h2>Your event</h2></div><span className="form-mark" aria-hidden="true">✳</span></div>
      <p className="form-intro">Give the agents the essentials. They will build and review a plan around them.</p>
      <form onSubmit={submit} noValidate>
        <label className="planner-field" htmlFor="event-name">Event name <span className="optional">Optional</span>
          <input id="event-name" name="name" value={name} maxLength={100} placeholder="e.g. Spring Arts Night" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="planner-field" htmlFor="event-type">Event type <span className="required">Required</span>
          <select id="event-type" name="eventType" value={eventType} aria-invalid={!!errors.eventType} aria-describedby={errors.eventType ? "event-eventType-error" : undefined} onChange={(e) => setEventType(e.target.value as EventType | "")}>
            <option value="">Select an event type</option>{EVENT_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>{errorFor("eventType")}
        </label>
        <label className="planner-field" htmlFor="event-date">Event date <span className="required">Required</span>
          <input id="event-date" name="eventDate" type="date" min={todayLocal()} value={eventDate} aria-invalid={!!errors.eventDate} aria-describedby={errors.eventDate ? "event-eventDate-error" : undefined} onChange={(e) => setEventDate(e.target.value)} />{errorFor("eventDate")}
        </label>
        <div className="field-pair">
          <label className="planner-field" htmlFor="event-budget">Total budget <span className="required">Required</span>
            <input id="event-budget" name="totalBudget" type="number" min={currencyPlaces[currency] === 0 ? "1" : "0.01"} max="1000000000000" step={currencyPlaces[currency] === 0 ? "1" : "0.01"} inputMode="decimal" value={totalBudget} placeholder="50000" aria-invalid={!!errors.totalBudget} aria-describedby={errors.totalBudget ? "event-totalBudget-error" : undefined} onChange={(e) => setTotalBudget(e.target.value)} />{errorFor("totalBudget")}
          </label>
          <label className="planner-field" htmlFor="event-currency">Currency
            <select id="event-currency" name="currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select>
          </label>
        </div>
        <label className="planner-field" htmlFor="event-guests">Number of guests <span className="required">Required</span>
          <input id="event-guests" name="guests" type="number" min="1" max="100000" step="1" inputMode="numeric" value={guests} placeholder="120" aria-invalid={!!errors.guests} aria-describedby={errors.guests ? "event-guests-error" : undefined} onChange={(e) => setGuests(e.target.value)} />{errorFor("guests")}
        </label>
        <button className="planner-primary form-submit" type="submit" disabled={busy}>{busy ? <><span className="button-spinner" aria-hidden="true" /> Agents are planning</> : <>Generate reviewed plan <span aria-hidden="true">↗</span></>}</button>
        <p className="form-footnote">Your plan is saved to this app's local SQLite database after all three agents finish.</p>
      </form>
    </section>
  )
}
