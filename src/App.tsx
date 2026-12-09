import GlyphFanMotionTemplate from "@/components/ui/glyph-fan-motion-template"
import PlannerPage from "@/planner/PlannerPage"

export default function App() {
  if (window.location.pathname === "/planner" || window.location.pathname.startsWith("/planner/")) return <PlannerPage />
  return <GlyphFanMotionTemplate name="The Agent Trio" headline="Plan Events with AI" />
}
