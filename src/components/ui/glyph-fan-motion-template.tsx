"use client"

import * as React from "react"

/* Glyph Fan Motion — a scroll story for The Agent Trio in six scenes.
   1. Intro: a pixel paper plane flies in and lands; a row of pixel icons pops in behind it, and one by one,
      left to right, every icon turns into a letter until the headline reads "Interfaces in Motion". A pile
      of art cards rises from below while it types.
   2. Scroll: the headline lifts away and the cards fly apart to the edges; a second headline writes itself in,
      with a tiny device chip sitting inside the line.
   3. The scattered cards gather into a wide fan at the bottom, and the fan turns as you scroll.
   4. The chip grows into a full-screen sky with the device turning in it, then the camera dives into its screen.
   5. Black: one long sentence slides past, letters tumbling into place as they arrive, with stickers and
      glossy icons popping in along the way.
   6. Sticky-note quotes fly up out of the dark and land in a loose stack.
   Scroll input is eased (lerped) for every scroll-driven scene. With reduced motion the intro and the letter
   tumbling are skipped and scroll follows directly. */

const BASE = "/assets/events/"

export type GlyphFanMotionTemplateProps = {
  /** Height of one screen. Every pinned scene is this tall. A definite length, never a percentage. */
  height?: string
  name?: string
  /** Contact address for "Say hello" and Contact. Without one they jump to the quotes. */
  email?: string
  /** The intro headline. Every non-space character starts as a pixel icon. */
  headline?: string
  /** Play the plane, the icon row and the card rise on load. */
  playIntro?: boolean
  /** Where the card, device and icon pictures live. */
  assetBase?: string
  className?: string
  style?: React.CSSProperties
}

/* ---------------------------------------------------------------- content */

type Tone = "w" | "g"
type Card = { id: string; alt: string }

const CARDS: Card[] = [
  { id: "stairs", alt: "An event calendar arranged as steps toward a glowing arch" },
  { id: "moon", alt: "A moonlit gathering with guests represented as small silhouettes" },
  { id: "tree", alt: "A sculptural budget tree growing from a ledger" },
  { id: "fold", alt: "Folded paper ribbons forming an event timeline" },
  { id: "field", alt: "A decorated outdoor venue nestled among soft green hills" },
  { id: "window", alt: "A floating event checklist in a magenta window frame" },
  { id: "spiral", alt: "Three connected AI agents working around a luminous table" },
  { id: "dusk", alt: "A welcoming celebration setup beneath a lavender sunset" },
]

/* pile (hero): x in card widths from the centre, y as a fraction of the screen (card centre), rotation */
const PILE = [
  [-1.62, 0.99, -22], [-0.82, 0.93, -12], [0.0, 0.885, 6], [0.62, 0.955, 9],
  [1.3, 0.925, 18], [1.06, 1.0, 24], [0.3, 1.75, 0], [-0.3, 1.75, 0],
]
/* scatter: x, y as fractions of the screen, rotation. Wide screens, then narrow. */
const SCATTER_WIDE = [
  [0.095, 0.585, -16], [0.29, 0.86, 13], [0.79, 0.25, -14], [0.69, 0.92, -9],
  [1.22, 0.85, 20], [0.2, 0.235, 12], [0.9, 0.58, 15], [-0.24, 0.9, -10],
]
const SCATTER_NARROW = [
  [0.17, 0.235, -12], [0.2, 0.83, 10], [0.83, 0.235, 12], [0.55, 1.0, 6],
  [1.4, 0.85, 20], [-0.4, 0.5, 12], [0.82, 0.84, -12], [-0.4, 0.9, -10],
]
/* fan slot each card takes when the fan forms (0 = centre) */
const FAN_SLOT = [1, -1, -2, 3, -3, 2, 0, 4]

type Px = "." | "k" | "b" | "w"
const PIX: Record<string, string[]> = {
  plane: ["..........", "........kk", "......kkbk", "....kkbbk.", "..kkbbbbk.", "kkbbbbbk..", "..kkkbbk..", "....kbk...", ".....kk...", ".........."],
  folder: ["..........", ".kkkk.....", "kbbbbkkkkk", "kbbbbbbbbk", "kkkkkkkkkk", "kbbbbbbbbk", "kbbwbbbbbk", "kbbbbbbbbk", "kkkkkkkkkk", ".........."],
  bunny: [".k.....k..", "kbk...kbk.", "kbk...kbk.", "kbk...kbk.", ".kkkkkkk..", "kwwwwwwwk.", "kwkwwwkwk.", "kwwwbwwwk.", ".kwwwwwk..", "..kkkkk..."],
  floppy: ["kkkkkkkkk.", "kbbkkkkbbk", "kbbkwwkbbk", "kbbkkkkbbk", "kbbbbbbbbk", "kbwwwwwwbk", "kbwkkkkwbk", "kbwwwwwwbk", "kbwwwwwwbk", "kkkkkkkkkk"],
  lock: ["...kkkk...", "..k....k..", "..k....k..", "..k....k..", ".kkkkkkkk.", ".kbbbbbbk.", ".kbbkkbbk.", ".kbbkkbbk.", ".kbbbbbbk.", ".kkkkkkkk."],
  monitor: ["kkkkkkkkkk", "kbbbbbbbbk", "kbwbbbbbbk", "kbbbbbbbbk", "kbbbbbbbbk", "kbbbbbbbbk", "kkkkkkkkkk", "....kk....", "..kkkkkk..", ".........."],
  radio: ["......k...", ".....k....", "kkkkkkkkkk", "kwwwwwwwwk", "kwkkwwkkwk", "kkbbkkbbkk", "kkbbkkbbkk", "kwkkwwkkwk", "kwwwwwwwwk", "kkkkkkkkkk"],
  crown: ["..........", "k...k...k.", "kk.kkk.kk.", "kbkbbbkbk.", "kbbbbbbbk.", "kbbwbwbbk.", "kbbbbbbbk.", "kkkkkkkkk.", "kbbbbbbbk.", "kkkkkkkkk."],
  diamond: ["..........", "..kkkkkk..", ".kbwbbwbk.", "kkkkkkkkkk", ".kbbbbbbk.", "..kbbbbk..", "...kbbk...", "....kk....", "..........", ".........."],
  eye: ["..........", "...kkkk...", ".kkwwwwkk.", "kwwbbbbwwk", "kwbbkkbbwk", "kwbbkkbbwk", "kwwbbbbwwk", ".kkwwwwkk.", "...kkkk...", ".........."],
  cloud: ["..........", "...kkk....", "..kwwwk...", ".kwwwwwkk.", ".kwwwwwwwk", "kwwwwwwwwk", "kwwbwwwbwk", ".kkkkkkkk.", "..........", ".........."],
  tv: ["..k...k...", "...k.k....", "kkkkkkkkkk", "kbbbbbbbkk", "kbwbbbbbkk", "kbbbbbbbkw", "kbbbbbbbkk", "kkkkkkkkkk", ".k......k.", ".........."],
  heart: ["..........", ".kk...kk..", "kbbk.kbbk.", "kbwbkbbbk.", "kbbbbbbbk.", ".kbbbbbk..", "..kbbbk...", "...kbk....", "....k.....", ".........."],
}
const ICON_ORDER = ["plane", "folder", "bunny", "floppy", "lock", "monitor", "radio", "crown", "diamond", "eye", "cloud", "tv", "heart"]

/* the black scene's sentence */
type Tok =
  | { k: "w"; s: string; t: Tone }
  | { k: "two"; a: [string, Tone][]; b: [string, Tone][] }
  | { k: "img"; src: string; h: number; dy?: number }
  | { k: "svg"; id: "aster" | "pixel"; h: number; dy?: number }
  | { k: "stk"; w: number; items: { s: string; c: string; x: number; y: number; r: number }[] }
  | { k: "float"; src: string; h: number; x: number; y: number }

const PINK = "#f4a3ef", PEACH = "#f8d08f", SKY = "#a6cdf8", ORANGE = "#f7ad6e", VIOLET = "#e49cf4"
/* stickers around "Designing motion / that guides people.", in the line's em */
const TWO_STK = [
  { s: "Motion with intent", c: PINK, x: 0.05, y: -0.66, r: 4 },
  { s: "Every frame counts", c: PEACH, x: 3.9, y: -0.78, r: -9 },
  { s: "Built to install", c: SKY, x: 0.35, y: 2.15, r: 5 },
]

/* ---------------------------------------------------------------- helpers */

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3)
const easeBack = (t: number) => {
  const c = 1.4, x = clamp(t) - 1
  return 1 + (c + 1) * x * x * x + c * x * x
}
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function PixelIcon({ name }: { name: string }) {
  const rows = PIX[name] || PIX.plane
  const rects: React.ReactNode[] = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const c = row[x] as Px
      let e = x
      while (e < row.length && row[e] === c) e++
      if (c !== ".") {
        const fill = c === "k" ? "currentColor" : c === "b" ? "#2f8cff" : "#ffffff"
        rects.push(<rect key={y + "-" + x} x={x} y={y} width={e - x} height={1} fill={fill} />)
      }
      x = e
    }
  })
  return (
    <svg viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
      {rects}
    </svg>
  )
}

function Aster({ h }: { h: number }) {
  return (
    <svg viewBox="0 0 24 24" style={{ height: h + "em", width: h + "em" }} aria-hidden="true">
      {[0, 30, 60, 90, 120, 150].map((a) => (
        <rect key={a} x="11" y="1.5" width="2" height="21" rx="1" fill="#f58ac9" transform={"rotate(" + a + " 12 12)"} />
      ))}
    </svg>
  )
}
function PixelMark({ h }: { h: number }) {
  return (
    <svg viewBox="0 0 6 6" shapeRendering="crispEdges" style={{ height: h + "em", width: h + "em" }} aria-hidden="true">
      <rect x="4" y="0" width="2" height="2" fill="#ff4fa3" />
      <rect x="2" y="2" width="2" height="2" fill="#ff4fa3" />
      <rect x="0" y="4" width="2" height="2" fill="#ff4fa3" />
      <rect x="2" y="4" width="2" height="2" fill="#b0306f" />
    </svg>
  )
}

// #region schedule
/* When each headline slot pops in as an icon and when it turns into its letter (ms after load).
   The first 8 icons pop in a quick run; later ones pop a little before their turn. Letters turn
   strictly left to right, one at a time; a space opens with the letter before it. */
const SCHEDULE = { pop0: 1300, popStep: 85, morph0: 2600, morphStep: 370, lead: 8 }
function schedule(chars: string[]) {
  const S = SCHEDULE
  const nonSpace = chars.map((c, i) => (c === " " ? -1 : i)).filter((i) => i >= 0)
  const popAt: number[] = [], morphAt: number[] = []
  nonSpace.forEach((ci, k) => {
    morphAt[ci] = S.morph0 + k * S.morphStep
    popAt[ci] = k < S.lead ? S.pop0 + k * S.popStep : morphAt[ci] - S.lead * S.morphStep + 400
  })
  chars.forEach((c, i) => {
    if (c === " ") {
      const prev = nonSpace.filter((j) => j < i).pop()
      popAt[i] = prev !== undefined ? morphAt[prev] + 60 : 0
      morphAt[i] = popAt[i]
    }
  })
  return { popAt, morphAt, introEnd: Math.max(0, ...morphAt) + 500 }
}
/* A card's place on the fan: its starting slot minus how far the fan has turned, wrapped into
   [-4, 4) so a card leaving one end re-enters at the other, off-screen. */
function fanSlot(start: number, off: number) {
  return ((((start - off + 4) % 8) + 8) % 8) - 4
}
// #endregion

type Cache = Record<string, string>
const put = (el: HTMLElement, prop: string, v: string) => {
  const m: Cache = (el as unknown as { __gf?: Cache }).__gf || ((el as unknown as { __gf: Cache }).__gf = {})
  if (m[prop] === v) return
  m[prop] = v
  el.style.setProperty(prop, v)
}

/* ---------------------------------------------------------------- component */

export default function GlyphFanMotionTemplate({
  height = "100svh",
  name = "The Agent Trio",
  email = "",
  headline = "Plan Events with AI",
  playIntro = true,
  assetBase = BASE,
  className = "",
  style,
}: GlyphFanMotionTemplateProps) {
  const base = assetBase.endsWith("/") ? assetBase : assetBase + "/"
  const contact = email ? "mailto:" + email : "/planner#help"
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const chars = React.useMemo(() => Array.from(headline), [headline])

  const SENTENCE: Tok[] = React.useMemo(() => {
    const narrative = "Every successful event begins with a good plan. Mastermind breaks requirements into smaller steps, priorities and clear owners. Workhorse turns that structure into a practical schedule, budget allocation and detailed checklist. Devil's Advocate reviews timing, spending, guest needs and missing tasks, highlights risks, then sends problems back for correction. Together, the three agents create a reviewed event plan you can use."
    const words: Tok[] = narrative.split(/\s+/).map((s, i) => ({
      k: "w",
      s,
      t: i % 5 === 0 || [8, 9, 18, 19, 31, 32, 33].includes(i) ? "g" : "w",
    }))
    words.splice(9, 0, { k: "img", src: "icon-arrow.svg", h: 1.15, dy: -0.05 })
    words.splice(26, 0, { k: "img", src: "icon-globe.svg", h: 2.3, dy: 0.05 })
    words.splice(46, 0, { k: "img", src: "icon-spark.svg", h: 0.85, dy: -0.1 })
    words.splice(56, 0, { k: "svg", id: "aster", h: 0.55, dy: 0.85 })
    return words
  }, [])

  const NOTES = [
    { c: "#f6e37a", q: "The budget is checked against your total limit.", role: "Budget check", mark: "₹" },
    { c: "#8fc3f2", q: "The event schedule is reviewed for timing clashes.", role: "Schedule check", mark: "↔" },
    { c: "#f29ad8", q: "Guest requirements are considered in the plan.", role: "Guest check", mark: "◎" },
    { c: "#9de57c", q: "Missing details and possible risks are highlighted.", role: "Risk check", mark: "!" },
    { c: "#f5a861", q: "Problems are sent back for correction before final approval.", role: "Correction loop", mark: "↻" },
  ]

  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const q = (s: string) => root.querySelector(s) as HTMLElement
    const qa = (s: string) => Array.from(root.querySelectorAll(s)) as HTMLElement[]
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const intro = playIntro && !reduce

    const trackA = q(".gf-trackA"), stageA = q(".gf-stageA")
    const trackB = q(".gf-trackB"), trackC = q(".gf-trackC"), stageB = q(".gf-stageB")
    const cards = qa(".gf-card")
    const navItems = qa(".gf-nav [data-n]")
    const h1 = q(".gf-h1")
    const slots = qa(".gf-slot")
    const plane = q(".gf-plane")
    const h2 = q(".gf-h2wrap")
    const chip = q(".gf-chip")
    const panel = q(".gf-panel")
    const dev = q(".gf-dev")
    const devScreen = q(".gf-devscreen")
    const skyText = q(".gf-skytext")
    const blackout = q(".gf-blackout")
    const line = q(".gf-line")
    const rings = qa(".gf-stageB .gf-ring")
    const lchars = qa(".gf-line .gf-c")
    const pops = qa(".gf-line [data-pop]")
    const notesHead = q(".gf-nhead")
    const notes = qa(".gf-note")

    /* ---- layout metrics */
    let W = 0, H = 0, cw = 0, ch = 0, nw = 240, narrow = false
    let startX = 0, distB = 1
    const cx: number[] = [], pw: number[] = []
    const measureLine = () => {
      const prev = line.style.transform
      line.style.transform = "none"
      const lr = line.getBoundingClientRect()
      lchars.forEach((c, i) => {
        const r = c.getBoundingClientRect()
        cx[i] = r.left - lr.left + r.width / 2
      })
      pops.forEach((p, i) => {
        const r = p.getBoundingClientRect()
        pw[i] = r.left - lr.left + r.width * 0.3
      })
      const lineW = Math.max(lr.width, ...lchars.map((c) => c.getBoundingClientRect().right - lr.left))
      line.style.transform = prev
      startX = W * 0.06
      distB = Math.max(1, lineW + startX - W * 0.94)
      trackB.style.height = Math.round(H + distB * 1.1) + "px"
    }
    let ctaBottom = 0
    const measure = () => {
      const cta = q(".gf-h2wrap .gf-cta"), sr = stageA.getBoundingClientRect()
      ctaBottom = cta.offsetHeight ? cta.getBoundingClientRect().bottom - sr.top - parseFloat(getComputedStyle(cta).transform.split(",")[5] || "0") - (parseFloat(h2.style.marginTop) || 0) : 0
      W = stageA.clientWidth
      H = stageA.clientHeight
      narrow = W < 700
      cw = narrow ? Math.min(W * 0.3, H * 0.2) : Math.min(W * 0.17, H * 0.3, 290)
      ch = cw * (4 / 3)
      root.style.setProperty("--gf-cw", (cw * 1.15).toFixed(1) + "px")
      nw = narrow ? Math.min(W * 0.46, H * 0.27) : Math.min(W * 0.22, H * 0.38, 330)
      root.style.setProperty("--gf-nw", nw.toFixed(1) + "px")
      measureLine()
      computeScatter()
    }
    /* where each card lands when the cards fly apart: the table's spot, nudged clear of the second
       headline block and the nav band (cards may run off the screen's edges, never over text) */
    const scat: number[][] = []
    const computeScatter = () => {
      const SC = narrow ? SCATTER_NARROW : SCATTER_WIDE
      const sr = stageA.getBoundingClientRect()
      const lift = parseFloat(h2.style.marginTop) || 0
      const T = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 }
      const add = (r: DOMRect) => {
        if (r.width < 1) return
        T.l = Math.min(T.l, r.left - sr.left)
        T.r = Math.max(T.r, r.right - sr.left)
        T.t = Math.min(T.t, r.top - sr.top - lift)
        T.b = Math.max(T.b, r.bottom - sr.top - lift)
      }
      qa(".gf-h2 .gf-l > span, .gf-h2wrap .gf-cta").forEach((e) => add(e.getBoundingClientRect()))
      const sub = q(".gf-sub"), rg = document.createRange()
      rg.selectNodeContents(sub)
      add(rg.getBoundingClientRect())
      const pad = 18
      T.l -= pad; T.r += pad; T.t -= pad; T.b += pad
      const navB = q(".gf-nav").offsetHeight + 10
      const sc = 1 / 1.08, cwm = cw * 1.15 * sc, chm = ch * 1.15 * sc
      SC.forEach((p, i) => {
        let x = p[0] * W, y = p[1] * H
        const a = (Math.abs(p[2]) * Math.PI) / 180
        const hw = (cwm * Math.cos(a) + chm * Math.sin(a)) / 2, hh = (cwm * Math.sin(a) + chm * Math.cos(a)) / 2
        const onX = x + hw > 0 && x - hw < W
        if (onX && y - hh < navB) y = navB + hh
        if (x + hw > T.l && x - hw < T.r && y + hh > T.t && y - hh < T.b) {
          const dx = x < W / 2 ? T.l - hw - x : T.r + hw - x
          const dy = y < (T.t + T.b) / 2 ? T.t - hh - y : T.b + hh - y
          const upOk = y + dy - hh >= navB
          if (Math.abs(dy) < Math.abs(dx) && (dy > 0 || upOk)) y += dy
          else x += dx
        }
        scat[i] = [x, y, p[2]]
      })
    }

    /* ---- headline slots: icon width and each letter's own width, in em */
    const meas = q(".gf-h1meas")
    let letterEm: number[] = []
    const measureLetters = () => {
      const fs = parseFloat(getComputedStyle(meas).fontSize) || 1
      letterEm = Array.from(meas.children).map((c) => (c as HTMLElement).getBoundingClientRect().width / fs)
    }
    const ICON_EM = 0.9
    const slotState: number[] = chars.map(() => -1)
    const setSlot = (i: number, s: number, instant = false) => {
      if (slotState[i] === s) return
      slotState[i] = s
      const el = slots[i]
      const space = chars[i] === " "
      el.classList.toggle("gf-now", instant)
      el.dataset.s = String(s)
      const w = space ? (s >= 1 ? letterEm[i] : 0) : s === 0 ? 0 : s === 1 ? ICON_EM : letterEm[i]
      el.style.width = (w || 0).toFixed(3) + "em"
    }
    const { popAt, morphAt, introEnd } = schedule(chars)
    const POP0 = SCHEDULE.pop0

    /* ---- eased scroll */
    let sA = 0, sB = 0, sC = 0, first = true
    const prog = (track: HTMLElement, units: number) => {
      const r = track.getBoundingClientRect()
      const span = Math.max(1, r.height - H)
      return clamp(-r.top / span) * units
    }
    const UA = 6.2, UC = 2.5
    const POS_W = [[0.29, 0.57, -3], [0.71, 0.55, 3.5], [0.5, 0.74, 1.5], [0.4, 0.5, -2.5], [0.6, 0.62, 2.5]]
    const POS_N = [[0.27, 0.42, -3], [0.73, 0.58, 3], [0.3, 0.82, 2], [0.3, 0.46, -3], [0.7, 0.68, 2.5]]
    const AT = [0.08, 0.3, 0.52, 1.55, 1.78]

    let t0 = performance.now()
    let raf = 0, running = true, last = t0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!running) return
      const dt = Math.min(64, now - last)
      last = now
      const t = intro ? now - t0 : 1e9
      const k = reduce || first ? 1 : 1 - Math.pow(1 - 0.13, dt / 16.7)
      first = false
      const ta = prog(trackA, UA), tb = prog(trackB, 1), tc = prog(trackC, UC)
      sA += (ta - sA) * k
      sB += (tb - sB) * k
      sC += (tc - sC) * k
      if (Math.abs(ta - sA) < 1e-4) sA = ta
      if (Math.abs(tb - sB) < 1e-5) sB = tb
      if (Math.abs(tc - sC) < 1e-4) sC = tc
      const u = sA

      /* intro: nav, plane, slots */
      navItems.forEach((n, i) => n.classList.toggle("gf-on", t > 350 + i * 80))
      if (t < introEnd + 100 || slotState.some((s) => s < 2)) {
        chars.forEach((c, i) => {
          const s = t >= morphAt[i] ? 2 : t >= popAt[i] ? 1 : 0
          setSlot(i, c === " " ? (s >= 1 ? 2 : 0) : s, i === 0 && s === 1 && t < POP0 + 200)
        })
      }
      // plane: 300 → 1300 ms along a looping curve, landing exactly where slot 0's icon appears
      const pt = (t - 300) / 1000
      if (intro && pt > 0 && pt < 1) {
        const fs = parseFloat(getComputedStyle(h1).fontSize)
        const sr0 = stageA.getBoundingClientRect(), s0 = slots[0].getBoundingClientRect()
        const ex = s0.left - sr0.left + (ICON_EM * fs) / 2, ey = s0.top - sr0.top + s0.height / 2
        const e = ease(pt)
        const p0 = [-0.08 * W, 0.66 * H], p1 = [0.42 * W, 0.12 * H], p2 = [0.05 * W, 0.62 * H], p3 = [ex, ey]
        const bz = (a: number, b: number, c: number, d: number, s: number) =>
          (1 - s) ** 3 * a + 3 * (1 - s) ** 2 * s * b + 3 * (1 - s) * s * s * c + s ** 3 * d
        const x = bz(p0[0], p1[0], p2[0], p3[0], e), y = bz(p0[1], p1[1], p2[1], p3[1], e)
        const e2 = Math.min(1, e + 0.01)
        const x2 = bz(p0[0], p1[0], p2[0], p3[0], e2), y2 = bz(p0[1], p1[1], p2[1], p3[1], e2)
        const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI
        const sz = fs * 0.78
        put(plane, "width", sz.toFixed(1) + "px")
        put(plane, "height", sz.toFixed(1) + "px")
        put(plane, "transform", "translate3d(" + (x - sz / 2).toFixed(1) + "px," + (y - sz / 2 + fs * 0.03).toFixed(1) + "px,0) rotate(" + (ang * (1 - smooth(0.8, 1, e))).toFixed(1) + "deg)")
        put(plane, "opacity", "1")
      } else put(plane, "opacity", "0")

      /* hero headline lifts away */
      const out = Math.min(u, 0.9)
      put(h1, "transform", "translate3d(0," + (-out * H * 0.95).toFixed(1) + "px,0)")
      put(h1, "opacity", (1 - smooth(0.12, 0.36, u)).toFixed(3))
      h2.classList.toggle("gf-on", u > 0.5 && u < 6.0)

      /* cards: pile → scatter → fan (turning) */
      const e1 = ease(smooth(0.04, 0.95, u))
      const e2 = smooth(1.3, 2.05, u)
      const off = smooth(2.05, 3.45, u) * 3
      const R = narrow ? Math.max(W * 0.8, (cw * 1.15 * 1.12) / 0.36) : Math.max(W * 0.64, cw * 3.8)
      const dA = (cw * 1.15 * 1.08) / R
      const rise = H * (narrow ? 0.12 : 0.17) * e2
      put(h2, "margin-top", (-rise).toFixed(1) + "px")
      const arcTop = Math.max(H * (narrow ? 0.6 : 0.57) + ch * 0.5, ctaBottom - H * (narrow ? 0.12 : 0.17) + 22 + ch * 0.575)
      const cwm = cw * 1.15, chm = ch * 1.15
      cards.forEach((el, i) => {
        const st = PILE[i]
        const it = intro ? easeBack((t - (520 + i * 75)) / 760) : 1
        const px = W / 2 + st[0] * cw, py = st[1] * H + (1 - it) * H * 0.55, pr = st[2], ps = 1 / 1.15
        const sc = scat[i]
        let x = mix(px, sc[0], e1), y = mix(py, sc[1], e1), r = mix(pr, sc[2], e1), s = mix(ps, 1 / 1.08, e1)
        const slot = fanSlot(FAN_SLOT[i], off)
        const th = slot * dA
        const fx = W / 2 + R * Math.sin(th), fy = arcTop + R * (1 - Math.cos(th))
        x = mix(x, fx, e2)
        y = mix(y, fy, e2)
        r = mix(r, (th * 180) / Math.PI, e2)
        s = mix(s, 1, e2)
        put(el, "z-index", String(e2 > 0.5 ? 10 + Math.round((slot + 4) * 2) : 10 + i))
        put(el, "transform", "translate3d(" + (x - cwm / 2).toFixed(1) + "px," + (y - chm / 2).toFixed(1) + "px,0) rotate(" + r.toFixed(2) + "deg) scale(" + s.toFixed(4) + ")")
      })

      /* chip → full-screen sky panel (laid out at its real size each frame, never scaled up) */
      const e3 = ease(smooth(3.45, 4.15, u))
      if (e3 > 0.0005) {
        const sr = stageA.getBoundingClientRect()
        const cr = chip.getBoundingClientRect()
        const L = mix(cr.left - sr.left, 0, e3), T = mix(cr.top - sr.top, 0, e3)
        const PW = mix(cr.width, W, e3), PH = mix(cr.height, H, e3)
        put(panel, "left", L.toFixed(1) + "px")
        put(panel, "top", T.toFixed(1) + "px")
        put(panel, "width", PW.toFixed(1) + "px")
        put(panel, "height", PH.toFixed(1) + "px")
        put(panel, "border-radius", mix(cr.height * 0.2, 0, smooth(0.6, 1, e3)).toFixed(1) + "px")
        put(panel, "opacity", "1")
        chip.classList.add("gf-gone")

        /* device: sky size, then the dive into its screen */
        const A = 715 / 986
        const SX = 0.108, SY = 0.065, SW = 0.845, SH = 0.462
        const e4 = smooth(5.2, 5.95, u)
        const dh0 = PH * mix(0.8, 0.6, e3)
        const dw0 = dh0 * A
        const dw1 = Math.max((W * 1.12) / SW, ((H * 1.12) / SH) * A)
        const dw = dw0 * Math.pow(dw1 / dw0, e4), dh = dw / A
        const ax = mix(0.5, SX + SW / 2, e4), ay = mix(0.5, SY + SH / 2, e4)
        const sway = reduce ? 0 : Math.sin(now / 1400) * 3
        const ry = (mix(-14, 14, smooth(3.9, 5.2, u)) + sway) * (1 - e4) * e3
        put(dev, "width", dw.toFixed(1) + "px")
        put(dev, "height", dh.toFixed(1) + "px")
        put(dev, "transform", "translate3d(" + (PW / 2 - ax * dw).toFixed(1) + "px," + (PH / 2 - ay * dh).toFixed(1) + "px,0) rotateY(" + ry.toFixed(2) + "deg)")
        put(devScreen, "opacity", smooth(0.25, 0.8, e4).toFixed(3))
        skyText.classList.toggle("gf-on", u > 4.15 && u < 5.3)
        put(blackout, "opacity", smooth(5.78, 6.0, u).toFixed(3))
      } else {
        put(panel, "opacity", "0")
        chip.classList.remove("gf-gone")
        skyText.classList.remove("gf-on")
        put(blackout, "opacity", "0")
      }

      /* black scene: the sentence slides left; letters tumble into place as they arrive */
      const tx = startX - sB * distB
      put(line, "transform", "translate3d(" + tx.toFixed(1) + "px,-50%,0)")
      rings.forEach((rg, i) => put(rg, "transform", "translate3d(" + (tx * (0.18 + i * 0.07)).toFixed(1) + "px,0,0)"))
      const bTop = trackB.getBoundingClientRect().top
      stageB.classList.toggle("gf-in", bTop < H * 0.12)
      if (bTop < H * 1.2 && bTop > -(H + distB * 1.1) - H) {
        const tail = smooth(0.82, 1, sB) * W * 0.45
        lchars.forEach((c, i) => {
          const xs = cx[i] + tx - tail
          const j = reduce ? 0 : smooth(W * 0.64, W * 0.94, xs)
          const o = reduce ? 1 : 1 - smooth(W * 0.82, W * 0.97, xs)
          const dy = (rnd(i) - 0.5) * 0.9 * j, rr = (rnd(i + 99) - 0.5) * 60 * j
          put(c, "transform", j < 0.002 ? "none" : "translate3d(0," + dy.toFixed(3) + "em,0) rotate(" + rr.toFixed(1) + "deg)")
          put(c, "opacity", o.toFixed(3))
        })
        pops.forEach((p, i) => p.classList.toggle("gf-on", pw[i] + tx - tail < W * 0.86))
      }

      /* testimonials: notes fly up out of the dark and land */
      const v = sC
      notesHead.classList.toggle("gf-on", v > 0.04)
      const exit = ease(smooth(1.3, 1.9, v))
      put(notesHead, "transform", "translate3d(0," + (-exit * H * 1.1).toFixed(1) + "px,0)")
      const nh = nw * 1.3
      const P = narrow ? POS_N : POS_W
      notes.forEach((n, i) => {
        const qq = ease(smooth(AT[i], AT[i] + 0.55, v))
        const gone = i < 3 ? exit : 0
        const x = P[i][0] * W - nw / 2, y = P[i][1] * H - nh / 2 + (1 - qq) * H * 0.85 - gone * H * 1.15
        const z = -(1 - qq) * 900
        put(n, "transform", "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px," + z.toFixed(0) + "px) rotateX(" + ((1 - qq) * 58).toFixed(2) + "deg) rotate(" + (P[i][2] + (1 - qq) * (i % 2 ? 24 : -20)).toFixed(2) + "deg)")
        put(n, "opacity", clamp(qq * 4).toFixed(3))
      })
    }

    const onResize = () => {
      measure()
      measureLetters()
      chars.forEach((_, i) => {
        const s = slotState[i]
        slotState[i] = -1
        setSlot(i, s < 0 ? 0 : s, true)
      })
    }
    const lineImgs = Array.from(line.querySelectorAll("img"))
    const onImg = () => measureLine()
    lineImgs.forEach((im) => im.addEventListener("load", onImg))
    measure()
    measureLetters()
    if (!intro) {
      chars.forEach((_, i) => setSlot(i, 2, true))
      navItems.forEach((n) => n.classList.add("gf-on"))
    } else chars.forEach((_, i) => setSlot(i, 0, true))
    t0 = performance.now()
    raf = requestAnimationFrame(frame)

    const ro = new ResizeObserver(onResize)
    ro.observe(stageA)
    const io = new IntersectionObserver((es) => {
      running = es.some((e) => e.isIntersecting)
      last = performance.now()
    })
    io.observe(root)
    const fonts = (document as unknown as { fonts?: { ready?: Promise<unknown> } }).fonts
    if (fonts && fonts.ready) fonts.ready.then(onResize)
    return () => {
      cancelAnimationFrame(raf)
      lineImgs.forEach((im) => im.removeEventListener("load", onImg))
      ro.disconnect()
      io.disconnect()
    }
  }, [chars, playIntro, SENTENCE])

  /* ---------------------------------------------------------------- render */
  const word = (s: string, t: Tone, key: string) => (
    <span key={key} className={"gf-w gf-" + t}>
      {Array.from(s).map((c, i) => (
        <span key={i} className="gf-c">
          {c === " " ? " " : c}
        </span>
      ))}
    </span>
  )
  const D = (d: number) => ({ ["--d" as string]: d }) as React.CSSProperties

  return (
    <div ref={rootRef} className={"gf-root " + className} style={{ ["--gf-h" as string]: height, ...style } as React.CSSProperties}>
      <style>{CSS}</style>

      {/* ---------------- scenes 1–4: the light stage */}
      <section className="gf-trackA" id="gf-top">
        <div className="gf-stageA">
          <nav className="gf-nav" aria-label="Main">
            <a className="gf-logo" href="#gf-top" data-n="0" aria-label={name + ", home"}>
              <span>A</span>
              <i />
            </a>
            <div className="gf-links">
              {["Home", "Planner", "Agents", "Workflow", "Checks", "Contact"].map((l, i) => (
                <a key={l} data-n={i + 1} href={l === "Planner" ? "/planner" : l === "Contact" ? contact : l === "Home" ? "#gf-top" : l === "Checks" ? "#gf-notes" : "#gf-work"} className={i === 0 ? "gf-cur" : ""}>
                  {l}
                </a>
              ))}
            </div>
            <a className="gf-pill" data-n="7" href={contact}>
              Contact <b aria-hidden="true">→</b>
            </a>
          </nav>

          <h1 className="gf-h1" aria-label={headline}>
            <span className="gf-h1row" aria-hidden="true">
              {chars.map((c, i) => {
                const ni = chars.slice(0, i).filter((x) => x !== " ").length
                return (
                  <span key={i} className="gf-slot" data-s="0">
                    {c !== " " && (
                      <span className="gf-ic">
                        <PixelIcon name={ICON_ORDER[ni % ICON_ORDER.length]} />
                      </span>
                    )}
                    <span className="gf-ch">{c === " " ? " " : c}</span>
                  </span>
                )
              })}
            </span>
            <span className="gf-h1meas" aria-hidden="true">
              {chars.map((c, i) => (
                <span key={i}>{c === " " ? " " : c}</span>
              ))}
            </span>
          </h1>
          <span className="gf-plane" aria-hidden="true">
            <PixelIcon name="plane" />
          </span>

          {CARDS.map((c) => (
            <figure key={c.id} className="gf-card">
              <img src={base + "card-" + c.id + ".svg"} alt={c.alt} width={600} height={800} draggable={false} />
            </figure>
          ))}

          <div className="gf-h2wrap">
            <h2 className="gf-h2">
              <span className="gf-l">
                <span className="gf-g" style={D(0)}>From</span> <span style={D(1)}>event</span> <span style={D(2)}>details</span>{" "}
                <span className="gf-chip" style={D(3)} aria-hidden="true">
                  <span className="gf-sky" />
                  <img src={base + "device.svg"} alt="" width={715} height={986} />
                </span>{" "}
                <span className="gf-g" style={D(4)}>to</span> <span style={D(4)}>clear plans</span>
              </span>
              <span className="gf-l">
                <span style={D(5)}>With a schedule,</span> <span className="gf-g" style={D(6)}>budget</span> <span style={D(7)}>and checklist.</span>
              </span>
            </h2>
            <p className="gf-sub" style={D(8)}>
              Three AI agents work together to transform your event details into a practical plan. They organise tasks, prepare the schedule and budget, and review everything for possible mistakes.
            </p>
            <a className="gf-pill gf-cta" href="/planner" style={D(9)}>
              Start Planning <b aria-hidden="true">→</b>
            </a>
          </div>

          <div className="gf-panel" aria-hidden="true">
            <span className="gf-sky" />
            <div className="gf-devwrap">
              <div className="gf-dev">
              <img src={base + "device.svg"} alt="" width={715} height={986} />
                <span className="gf-devscreen" />
              </div>
            </div>
          </div>
          <div className="gf-skytext">
            <p className="gf-st1">
              <span className="gf-g2">Not just</span> <span>suggestions.</span>
            </p>
            <p className="gf-st2">
              <span className="gf-g2">A plan</span> <span>reviewed by</span> <span className="gf-g2">three AI</span> <span>agents.</span>
            </p>
          </div>
          <div className="gf-blackout" />
        </div>
      </section>

      {/* ---------------- scene 5: the sentence */}
      <section className="gf-trackB" id="gf-work">
        <div className="gf-stageB">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="gf-ring" style={{ ["--i" as string]: i } as React.CSSProperties} />
          ))}
          <p className="gf-line">
            {SENTENCE.map((tk, i) => {
              if (tk.k === "w") return [word(tk.s, tk.t, "w" + i), " "]
              if (tk.k === "two")
                return [
                  <span key={"t" + i} className="gf-two">
                    <span className="gf-tl">{tk.a.map((p, j) => [word(p[0], p[1], "a" + j), j < tk.a.length - 1 ? " " : null])}</span>
                    <span className="gf-tl">{tk.b.map((p, j) => [word(p[0], p[1], "b" + j), j < tk.b.length - 1 ? " " : null])}</span>
                    {TWO_STK.map((st, j) => (
                      <span key={j} className="gf-stkpos" style={{ left: st.x + "em", top: st.y + "em" }}>
                        <span className="gf-stk" data-pop="" style={{ ["--r" as string]: st.r + "deg", background: st.c } as React.CSSProperties}>
                          {st.s}
                        </span>
                      </span>
                    ))}
                  </span>,
                  " ",
                ]
              if (tk.k === "img")
                return [
                  <span key={"i" + i} className="gf-pop gf-icon" data-pop="" style={{ height: tk.h + "em", ["--dy" as string]: (tk.dy || 0) + "em" } as React.CSSProperties}>
                    <img src={base + tk.src} alt="" draggable={false} />
                  </span>,
                  " ",
                ]
              if (tk.k === "svg")
                return [
                  <span key={"s" + i} className="gf-pop gf-icon" data-pop="" style={{ height: tk.h + "em", ["--dy" as string]: (tk.dy || 0) + "em" } as React.CSSProperties}>
                    {tk.id === "aster" ? <Aster h={tk.h} /> : <PixelMark h={tk.h} />}
                  </span>,
                  " ",
                ]
              if (tk.k === "float")
                return (
                  <span key={"f" + i} className="gf-anchor">
                    <span className="gf-pop gf-float" data-pop="" style={{ height: tk.h + "em", left: tk.x + "em", top: tk.y + "em" }}>
                      <img src={base + tk.src} alt="" draggable={false} />
                    </span>
                  </span>
                )
              return [
                <span key={"k" + i} className="gf-stkgroup" style={{ width: tk.w + "em" }}>
                  {tk.items.map((it, j) => (
                    <span key={j} className="gf-stkpos" style={{ left: it.x + "em", top: "calc(50% + " + it.y + "em)" }}>
                      <span className="gf-stk" data-pop="" style={{ ["--r" as string]: it.r + "deg", background: it.c } as React.CSSProperties}>
                        {it.s}
                      </span>
                    </span>
                  ))}
                </span>,
                " ",
              ]
            })}
          </p>
        </div>
      </section>

      {/* ---------------- scene 6: the notes */}
      <section className="gf-trackC" id="gf-notes">
        <div className="gf-stageC">
          <span className="gf-ring gf-ringC" style={{ ["--i" as string]: 1 } as React.CSSProperties} />
          <h2 className="gf-nhead">
            <span className="gf-l">
              <span style={D(0)}>A Better</span>{" "}
              <span className="gf-badges" style={D(1)} aria-hidden="true">
                <i className="gf-b1">✦</i>
                <i className="gf-b2">AI</i>
                <i className="gf-b3">3×</i>
              </span>{" "}
              <span className="gf-g3" style={D(2)}>Plan.</span>
            </span>
            <span className="gf-l">
              <span className="gf-g3" style={D(3)}>With Checks</span> <span style={D(4)}>Built In.</span>
            </span>
          </h2>
          {NOTES.map((n, i) => (
            <figure key={i} className="gf-note" style={{ ["--nc" as string]: n.c } as React.CSSProperties}>
              <blockquote>{n.q}</blockquote>
              <figcaption>
                <span className="gf-av">{n.mark}</span>
                <span>
                  <b>{n.role}</b>
                  <small>Planning check</small>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  )
}

/* ---------------------------------------------------------------- styles */

const FONT = "'Inter','Helvetica Neue',Helvetica,Arial,ui-sans-serif,system-ui,sans-serif"
const PAPER =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='420'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012' numOctaves='4' seed='4'/%3E%3CfeDiffuseLighting lighting-color='%23fff' surfaceScale='2.2'%3E%3CfeDistantLight azimuth='225' elevation='58'/%3E%3C/feDiffuseLighting%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

const CSS =
  ".gf-root{--gut:clamp(16px,2.8vw,40px);position:relative;width:100%;font-family:" + FONT + ";color:var(--color-foreground);background:var(--color-background);-webkit-font-smoothing:antialiased;overflow-x:clip}" +
  ".gf-root *,.gf-root *::before,.gf-root *::after{box-sizing:border-box}" +
  ".gf-root img{max-width:none;display:block}" +
  ".gf-root :where(a,button){color:inherit;text-decoration:none;font:inherit}" +
  ".gf-root :where(h1,h2,p,figure,blockquote){margin:0;padding:0;font:inherit}" +
  /* light stage */
  ".gf-trackA{position:relative;height:calc(var(--gf-h) * 7.2)}" +
  ".gf-stageA{position:sticky;top:0;height:var(--gf-h);overflow:hidden;background:var(--color-background)}" +
  ".gf-nav{position:absolute;z-index:40;left:0;right:0;top:0;height:64px;padding:0 var(--gut);display:flex;align-items:center;justify-content:space-between;font-size:13px}" +
  ".gf-nav [data-n]{opacity:0;transform:translateY(-6px);transition:opacity .5s ease,transform .5s cubic-bezier(.2,.8,.2,1)}" +
  ".gf-nav [data-n].gf-on{opacity:1;transform:translateY(0)}" +
  ".gf-logo{display:flex;align-items:flex-end;gap:2px;font-weight:800;font-size:22px;letter-spacing:-.04em;line-height:1}" +
  ".gf-logo i{width:6px;height:6px;border-radius:50%;background:currentColor;margin-bottom:3px}" +
  ".gf-links{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;gap:22px}" +
  ".gf-links a{color:var(--color-muted-foreground);transition:color .2s}" +
  ".gf-links a.gf-cur{color:var(--color-foreground);font-weight:600}" +
  ".gf-pill{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 14px;border-radius:8px;background:var(--color-foreground);color:var(--color-background) !important;font-size:12.5px;font-weight:600;white-space:nowrap}" +
  ".gf-pill b{font-weight:600;transition:transform .25s}" +
  ".gf-h1{position:absolute;z-index:20;left:0;right:0;top:calc(var(--gf-h) * .44);text-align:center;font-size:clamp(30px,7.8vw,150px);font-weight:500;letter-spacing:-.035em;line-height:1.1;white-space:nowrap;will-change:transform}" +
  ".gf-h1row{display:inline-block;margin-top:-.55em}" +
  ".gf-h1meas{position:absolute;left:0;top:0;visibility:hidden;white-space:pre}" +
  ".gf-h1meas span{display:inline-block}" +
  ".gf-slot{position:relative;display:inline-block;text-align:left;height:1.1em;vertical-align:top;transition:width .42s cubic-bezier(.25,.9,.25,1)}" +
  ".gf-slot.gf-now,.gf-slot.gf-now *{transition:none !important}" +
  ".gf-ic{position:absolute;left:50%;top:50%;width:.78em;height:.78em;transform:translate(-50%,-46%) scale(0) rotate(-25deg);opacity:0;transition:transform .34s cubic-bezier(.34,1.56,.64,1),opacity .16s}" +
  ".gf-ic svg{width:100%;height:100%;display:block}" +
  ".gf-slot[data-s='1'] .gf-ic{transform:translate(-50%,-46%) scale(1) rotate(0deg);opacity:1}" +
  ".gf-slot[data-s='2'] .gf-ic{transform:translate(-50%,-46%) scale(.15) rotate(35deg);opacity:0;transition:transform .26s ease-in,opacity .2s ease-in}" +
  ".gf-ch{display:inline-block;opacity:0;transform:translateY(.12em) scaleY(.4) rotate(10deg);transform-origin:50% 80%;transition:opacity .22s ease .08s,transform .4s cubic-bezier(.34,1.56,.64,1) .08s}" +
  ".gf-slot[data-s='2'] .gf-ch{opacity:1;transform:translateY(0) scaleY(1) rotate(0deg)}" +
  ".gf-plane{position:absolute;z-index:21;left:0;top:0;opacity:0;pointer-events:none;color:var(--color-foreground)}" +
  ".gf-plane svg{width:100%;height:100%;display:block}" +
  ".gf-card{position:absolute;z-index:10;left:0;top:0;width:var(--gf-cw,240px);aspect-ratio:3/4;border-radius:calc(var(--gf-cw,240px) * .06);overflow:hidden;background:#ddd;box-shadow:0 1px 1px rgba(0,0,0,.08),0 18px 36px -14px rgba(0,0,0,.35);will-change:transform;backface-visibility:hidden}" +
  ".gf-card img{width:100%;height:100%;object-fit:cover;pointer-events:none;user-select:none}" +
  ".gf-h2wrap{position:absolute;z-index:30;left:50%;top:calc(var(--gf-h) * .47);transform:translate(-50%,-50%);width:min(92%,900px);text-align:center;pointer-events:none}" +
  ".gf-h2wrap a{pointer-events:auto}" +
  ".gf-h2{font-size:clamp(24px,3.7vw,64px);font-weight:500;letter-spacing:-.03em;line-height:1.08}" +
  ".gf-l{display:block}" +
  ".gf-h2 [style],.gf-sub,.gf-cta{display:inline-block;opacity:0;filter:blur(6px);transform:translateY(.25em);transition:opacity .5s ease,filter .5s ease,transform .6s cubic-bezier(.2,.8,.2,1);transition-delay:0s}" +
  ".gf-h2wrap.gf-on [style],.gf-h2wrap.gf-on .gf-sub,.gf-h2wrap.gf-on .gf-cta{opacity:1;filter:blur(0);transform:translateY(0);transition-delay:calc(var(--d) * 70ms)}" +
  ".gf-g{color:var(--color-muted-foreground)}" +
  ".gf-chip{position:relative;display:inline-block !important;width:1.18em;height:.92em;vertical-align:-.12em;border-radius:.2em;overflow:hidden}" +
  ".gf-chip.gf-gone{visibility:hidden}" +
  ".gf-chip img{position:absolute;left:50%;top:50%;height:80%;width:auto;transform:translate(-50%,-50%)}" +
  ".gf-sky{position:absolute;inset:0;background:radial-gradient(40% 55% at 72% 45%,rgba(255,255,255,.55),rgba(255,255,255,0) 70%),radial-gradient(30% 40% at 20% 85%,rgba(255,255,255,.28),rgba(255,255,255,0) 70%),linear-gradient(180deg,#5b7fc0 0%,#7a9dd4 55%,#9bb8e2 100%)}" +
  ".gf-h2wrap .gf-sub{display:block;width:fit-content;max-width:100%;margin-left:auto;margin-right:auto}" +
  ".gf-sub{margin-top:14px;font-size:clamp(12px,.95vw,15px);color:var(--color-muted-foreground);letter-spacing:0}" +
  ".gf-h2wrap .gf-cta{display:inline-flex;margin-top:18px}" +
  ".gf-panel{position:absolute;z-index:50;left:0;top:0;width:0;height:0;opacity:0;overflow:hidden;pointer-events:none}" +
  ".gf-devwrap{position:absolute;inset:0;perspective:1400px}" +
  ".gf-dev{position:absolute;left:0;top:0;filter:drop-shadow(0 30px 40px rgba(20,40,90,.35))}" +
  ".gf-dev img{width:100%;height:100%}" +
  ".gf-devscreen{position:absolute;left:10.8%;top:6.5%;width:84.5%;height:46.2%;border-radius:3%;background:linear-gradient(160deg,#262626,#060606 60%);opacity:0}" +
  ".gf-skytext{position:absolute;z-index:55;inset:0;pointer-events:none;color:#fff;font-size:clamp(22px,3.3vw,54px);font-weight:500;letter-spacing:-.025em;line-height:1.1}" +
  ".gf-skytext p{position:absolute}" +
  ".gf-st1{left:var(--gut);top:var(--gut)}" +
  ".gf-st2{right:var(--gut);bottom:var(--gut);text-align:right}" +
  ".gf-skytext span{display:inline-block;opacity:0;filter:blur(8px);transform:translateY(.3em);transition:opacity .55s ease,filter .55s ease,transform .6s cubic-bezier(.2,.8,.2,1)}" +
  ".gf-skytext.gf-on span{opacity:1;filter:blur(0);transform:translateY(0)}" +
  ".gf-skytext.gf-on .gf-st2 span{transition-delay:.25s}" +
  ".gf-skytext .gf-g2{color:rgba(255,255,255,.62)}" +
  ".gf-blackout{position:absolute;z-index:60;inset:0;background:#000;opacity:0;pointer-events:none}" +
  /* black: the sentence */
  ".gf-trackB{position:relative;height:calc(var(--gf-h) * 5);background:#000}" +
  ".gf-stageB{position:sticky;top:0;height:var(--gf-h);overflow:hidden;background:#000;color:#fff}" +
  ".gf-ring{position:absolute;width:calc(var(--gf-h) * (.6 + var(--i) * .18));aspect-ratio:1;border-radius:50%;border:1px solid rgba(255,255,255,.07);top:calc(var(--gf-h) * (.08 + var(--i) * .17));left:calc(30% + var(--i) * 26%);pointer-events:none}" +
  ".gf-line{position:absolute;left:0;top:50%;white-space:nowrap;font-size:clamp(30px,5.2vw,88px);font-weight:500;letter-spacing:-.03em;line-height:1.08;will-change:transform}" +
  ".gf-w{display:inline-block;white-space:nowrap}" +
  ".gf-stageB .gf-line>*{opacity:0;transition:opacity .7s ease}" +
  ".gf-stageB.gf-in .gf-line>*{opacity:1}" +
  ".gf-c{display:inline-block}" +
  ".gf-w.gf-g{color:#7a7a7a}" +
  ".gf-w.gf-w{color:#fff}" +
  ".gf-two{position:relative;display:inline-block;vertical-align:middle;line-height:1.02;margin-right:.35em}" +
  ".gf-tl{display:block}" +
  ".gf-pop{display:inline-block;vertical-align:middle;transform:translateY(var(--dy,0)) scale(0) rotate(-30deg);opacity:0;transition:transform .5s cubic-bezier(.34,1.56,.64,1),opacity .2s}" +
  ".gf-pop.gf-on{transform:translateY(var(--dy,0)) scale(1) rotate(0deg);opacity:1}" +
  ".gf-icon img,.gf-float img{height:100%;width:auto}" +
  ".gf-icon svg{display:block}" +
  ".gf-anchor{position:relative;display:inline-block;width:0;height:1em;vertical-align:middle}" +
  ".gf-float{position:absolute}" +
  ".gf-stkgroup{position:relative;display:inline-block;height:1em;vertical-align:middle}" +
  ".gf-stkpos{position:absolute;width:0;height:0}" +
  ".gf-stk{position:absolute;left:0;top:0;display:inline-block;padding:.32em .7em;border-radius:.3em;font-size:.3em;line-height:1;font-weight:600;letter-spacing:0;color:#141414;white-space:nowrap;box-shadow:0 2px 0 rgba(0,0,0,.25);transform:rotate(var(--r)) scale(0);opacity:0;transition:transform .5s cubic-bezier(.34,1.56,.64,1),opacity .2s}" +
  ".gf-stk.gf-on{transform:rotate(var(--r)) scale(1);opacity:1}" +
  ".gf-stkgroup .gf-stk{font-size:.4em}" +
  ".gf-stkgroup .gf-stk{transform:translateY(-50%) rotate(var(--r)) scale(0)}" +
  ".gf-stkgroup .gf-stk.gf-on{transform:translateY(-50%) rotate(var(--r)) scale(1)}" +
  /* notes */
  ".gf-trackC{position:relative;height:calc(var(--gf-h) * 3.5);background:#000}" +
  ".gf-stageC{position:sticky;top:0;height:var(--gf-h);overflow:hidden;background:#000;color:#fff;perspective:1200px}" +
  ".gf-ringC{left:8%;top:40%}" +
  ".gf-nhead{position:absolute;z-index:30;left:0;right:0;top:calc(var(--gf-h) * .1);text-align:center;font-size:clamp(24px,3.5vw,60px);font-weight:500;letter-spacing:-.03em;line-height:1.08}" +
  ".gf-nhead [style]{display:inline-block;opacity:0;filter:blur(6px);transform:translateY(.25em);transition:opacity .5s,filter .5s,transform .6s cubic-bezier(.2,.8,.2,1)}" +
  ".gf-nhead.gf-on [style]{opacity:1;filter:blur(0);transform:translateY(0);transition-delay:calc(var(--d) * 80ms)}" +
  ".gf-g3{color:#7a7a7a}" +
  ".gf-badges{display:inline-flex !important;vertical-align:.04em}" +
  ".gf-badges i{display:inline-grid;place-items:center;height:1.9em;min-width:1.9em;padding:0 .5em;border-radius:.95em;font-style:normal;font-size:.42em;font-weight:700;letter-spacing:0;border:.16em solid #000;margin-left:-.35em}" +
  ".gf-b1{background:#ff5fa8;color:#fff}.gf-b2{background:#fff;color:#2747ff;transform:rotate(-8deg)}.gf-b3{background:#fff;color:#111;transform:rotate(6deg)}" +
  ".gf-note{position:absolute;z-index:20;left:0;top:0;width:var(--gf-nw,260px);aspect-ratio:1/1.3;padding:calc(var(--gf-nw,260px) * .075);display:flex;flex-direction:column;justify-content:space-between;color:#161616;background:" + PAPER + ",var(--nc);background-size:cover;background-blend-mode:multiply;box-shadow:0 30px 50px -20px rgba(0,0,0,.6);transform-origin:50% 100%;opacity:0;will-change:transform}" +
  ".gf-note blockquote{font-size:calc(var(--gf-nw,260px) * .062);line-height:1.28;letter-spacing:-.01em;font-weight:500}" +
  ".gf-note figcaption{display:flex;align-items:center;gap:.6em;font-size:calc(var(--gf-nw,260px) * .045);line-height:1.2}" +
  ".gf-note figcaption b{display:block;font-weight:600}" +
  ".gf-note figcaption small{display:block;font-size:.85em;opacity:.65}" +
  ".gf-av{display:grid;place-items:center;width:2.4em;height:2.4em;border-radius:50%;background:#161616;color:#fff;font-weight:700;font-size:.85em}" +
  /* narrow screens */
  "@media (max-width:760px){.gf-links{display:none}.gf-nav{height:56px}}" +
  "@media (hover:hover) and (pointer:fine){.gf-links a:hover{color:var(--color-foreground)}.gf-pill:hover b{transform:translateX(3px)}}" +
  "@media (prefers-reduced-motion:reduce){.gf-root *{transition:none !important}}"
