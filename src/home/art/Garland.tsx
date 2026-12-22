import { useSayings, type Saying } from '../../lib/sayings'
import type { ArtProps } from '../objects'
import { C, Svg } from './kit'

// A string of tiny fairy lights pinned across the top of the wall, softly twinkling.
// It stretches to whatever width the room gives it (the box is in room units).
//
// Our little sayings hang from it on tiny white notes, spread out along the string between
// the bulbs (src/lib/sayings.ts: we add them from the ••• menu). From the room they're just
// little white specks; tap the lights and they can be read (src/home/LightsCloseUp.tsx).
// Each is written exactly as we wrote it, never "corrected".

const COLORS = ['#f3a6b9', '#ffe2b0', '#a3d2a7']

/** the writing on the notes, in room units */
const FONT = 1.95
const LINE = 2.25
const EMOJI = /\p{Extended_Pictographic}/u

/** A note's writing is at most this wide before it goes onto two lines, in room units. */
const ONE_LINE = 10.5

/** About how wide a line is in the notes' writing (Fraunces italic), in room units. */
function lineWidth(text: string) {
  let em = 0
  for (const ch of text) {
    if (EMOJI.test(ch)) em += 1.25
    else if ('iljtfr .,\''.includes(ch)) em += 0.31
    else if ('mw'.includes(ch)) em += 0.75
    else if (ch === 's') em += 0.45
    else if (ch >= 'A' && ch <= 'Z') em += 0.62
    else em += 0.53
  }
  return em * FONT
}

/** A saying's lines: one, or two of about the same width if it's long. */
function linesOf(text: string) {
  if (text.includes('\n')) return text.split('\n')
  if (lineWidth(text) <= ONE_LINE || !text.includes(' ')) return [text]
  let best = [text]
  let widest = Infinity
  for (let i = text.indexOf(' '); i !== -1; i = text.indexOf(' ', i + 1)) {
    const two = [text.slice(0, i), text.slice(i + 1)]
    const w = Math.max(...two.map(lineWidth))
    if (w < widest) {
      widest = w
      best = two
    }
  }
  return best
}

export type Note = {
  key: string
  lines: string[]
  emoji: boolean
  /** where its thread is tied to the string (the middle of the note) */
  x: number
  y: number
  w: number
  h: number
  /** how far below the string it hangs, its tilt, and its gentle sway */
  drop: number
  tilt: number
  t: string
  delay: string
}

/** Where everything goes along the string, for a garland w × h room units big. */
export function garlandGeometry(w: number, h: number, sayings: Saying[][]) {
  const nail = 6
  const sag = Math.min(h - 26, 24)
  const sags = Math.max(2, Math.round(w / 280))
  const span = (w - nail * 2) / sags

  const curves: string[] = []
  const bulbs: { x: number; y: number; i: number }[] = []
  for (let s = 0; s < sags; s++) {
    const x0 = nail + s * span
    const x1 = x0 + span
    const cx = (x0 + x1) / 2
    curves.push(`M${x0} ${nail}Q${cx} ${nail + sag * 2} ${x1} ${nail}`)
    for (const t of [0.18, 0.39, 0.61, 0.82]) {
      // a point on the curve
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1
      const y = (1 - t) * (1 - t) * nail + 2 * (1 - t) * t * (nail + sag * 2) + t * t * nail
      bulbs.push({ x, y, i: bulbs.length })
    }
  }
  /** how far down the string is at x */
  const stringY = (x: number) => {
    const t = (((x - nail) % span) + span) % span / span
    return nail + 4 * sag * t * (1 - t)
  }
  return { nail, curves, bulbs, notes: hangNotes(sayings, w, nail, span, sags, bulbs, stringY) }
}

/**
 * Spreads the notes along the string, in order, evenly, never over a bulb or where two dips
 * meet. On a long string (a laptop) they gather in the middle rather than drifting far apart.
 */
function hangNotes(sayings: Saying[][], w: number, nail: number, span: number, sags: number, bulbs: { x: number }[], stringY: (x: number) => number): Note[] {
  // each note's size, and the groups that hang together
  let i = 0
  const groups = sayings.map((group) =>
    group.map(({ id, text }) => {
      const lines = linesOf(text)
      const emoji = lines.length === 1 && [...lines[0]].every((ch) => EMOJI.test(ch) || ch === '\u200d' || ch === '\ufe0f')
      const nw = Math.max(4.4, Math.max(...lines.map(lineWidth)) + 1.1)
      return { id, lines, emoji, w: nw, h: 4.4 + (lines.length - 1) * LINE, i: i++ }
    }),
  )
  const PAIR_GAP = 1.4
  const items = groups.map((g) => ({ notes: g, w: g.reduce((a, n) => a + n.w, 0) + PAIR_GAP * (g.length - 1) }))

  // the stretches of string free to hang notes from
  const blocked = [...bulbs.map((b) => [b.x - 3.4, b.x + 3.4]), ...Array.from({ length: sags - 1 }, (_, s) => [nail + (s + 1) * span - 3, nail + (s + 1) * span + 3])].sort((a, b) => a[0] - b[0])
  const free = (from: number, to: number) => {
    const out: [number, number][] = []
    let a = from
    for (const [b0, b1] of blocked) {
      if (b1 <= a || b0 >= to) continue
      if (b0 > a) out.push([a, b0])
      a = Math.max(a, b1)
    }
    if (a < to) out.push([a, to])
    return out
  }

  // places the items left to right with `gap` between them; null if they don't all fit
  const place = (stretches: [number, number][], gap: number) => {
    const runs: { at: [number, number]; items: typeof items }[] = stretches.map((at) => ({ at, items: [] }))
    let k = 0
    let used = gap / 2
    for (const it of items) {
      while (k < runs.length && runs[k].at[0] + used + it.w + gap / 2 > runs[k].at[1]) {
        k++
        used = gap / 2
      }
      if (k === runs.length) return null
      runs[k].items.push(it)
      used += it.w + gap
    }
    return runs
  }

  const MIN_GAP = 1.2
  const MAX_GAP = 9
  const from = nail + 4
  const to = w - nail - 4
  let runs = place(free(from, to), MAX_GAP)
  if (runs) {
    // room to spare: gather them around the middle, as close as MAX_GAP allows
    let lo = 0
    let hi = (to - from) / 2
    for (let n = 0; n < 30; n++) {
      const half = (lo + hi) / 2
      if (place(free(w / 2 - half, w / 2 + half), MAX_GAP)) hi = half
      else lo = half
    }
    runs = place(free(w / 2 - hi, w / 2 + hi), MAX_GAP)!
  } else {
    // the whole string: as far apart as they'll go
    let lo = MIN_GAP
    let hi = MAX_GAP
    for (let n = 0; n < 30; n++) {
      const gap = (lo + hi) / 2
      if (place(free(from, to), gap)) lo = gap
      else hi = gap
    }
    runs = place(free(from, to), lo) ?? place(free(from, to), 0)!
  }

  // each stretch's notes sit evenly spaced across it
  const notes: Note[] = []
  for (const run of runs!) {
    if (!run.items.length) continue
    const total = run.items.reduce((a, it) => a + it.w, 0)
    const len = run.at[1] - run.at[0]
    const gap = (len - total) / run.items.length
    let x = run.at[0] + gap / 2
    for (const it of run.items) {
      const pair = it.notes.length > 1
      for (const [j, n] of it.notes.entries()) {
        const cx = x + n.w / 2
        // a little variety in how each hangs; a pair leans in towards each other and sways together
        const lead = it.notes[0].i
        const side = n.i % 2 ? 1 : -1
        notes.push({
          key: n.id,
          lines: n.lines,
          emoji: n.emoji,
          x: cx,
          y: stringY(cx),
          w: n.w,
          h: n.h,
          drop: pair ? 1.6 : 1.2 + ((n.i * 0.618) % 1) * 2,
          tilt: pair ? (j === 0 ? -4 : 4) : side * (3 + ((n.i * 0.37) % 1) * 3.5),
          t: `${(6 + (((pair ? lead : n.i) * 0.73) % 1) * 2.5).toFixed(2)}s`,
          delay: `-${(((pair ? lead : n.i) * 1.9) % 7).toFixed(2)}s`,
        })
        x += n.w + PAIR_GAP
      }
      x += gap - PAIR_GAP
    }
  }
  return notes
}

export function Garland({ w, h, closeUp = false }: ArtProps & { closeUp?: boolean }) {
  const { groups } = useSayings()
  const { nail, curves, bulbs, notes } = garlandGeometry(w, h, groups)
  // up close the string and stems are drawn finer, so they don't look like rope
  const line = closeUp ? 0.26 : 1.1
  const stem = closeUp ? 0.5 : 1.6

  return (
    <>
      <Svg W={w} H={h}>
        {curves.map((d, i) => (
          <path key={i} d={d} stroke={C.inkSoft} strokeOpacity=".35" strokeWidth={line} fill="none" />
        ))}
        {/* a wide invisible band along the string: the part you can tap */}
        {!closeUp &&
          curves.map((d, i) => (
            <path key={`hit${i}`} d={d} stroke="transparent" strokeWidth="30" fill="none" style={{ pointerEvents: 'stroke' }} />
          ))}
        {[nail, w - nail].map((x) => (
          <circle key={x} cx={x} cy={nail} r="2.4" fill={C.brassDeep} />
        ))}
        {bulbs.map((b) =>
          closeUp ? (
            // up close: a little wire down to a socket on top of the bulb
            <g key={b.i}>
              <path d={`M${b.x} ${b.y}v6`} stroke={C.inkSoft} strokeOpacity=".45" strokeWidth={stem} />
              <rect x={b.x - 1.15} y={b.y + 5.6} width="2.3" height="3.4" rx=".6" fill="#cdbfb6" />
            </g>
          ) : (
            <path key={b.i} d={`M${b.x} ${b.y}v3`} stroke={C.inkSoft} strokeOpacity=".45" strokeWidth={stem} />
          ),
        )}
      </Svg>
      {bulbs.map((b) => {
        const color = COLORS[b.i % COLORS.length]
        const size = 20 // room units, glow included
        return (
          <div
            key={b.i}
            className="idle twinkle pointer-events-none absolute"
            style={{
              left: `${((b.x - size / 2) / w) * 100}%`,
              top: `${((b.y + 2) / h) * 100}%`,
              width: `${(size / w) * 100}%`,
              aspectRatio: '1',
              ['--t' as string]: `${3.6 + ((b.i * 7) % 5) * 0.55}s`,
              animationDelay: `-${(b.i * 1.37) % 4}s`,
              background: `radial-gradient(closest-side, ${color} 0 32%, ${color}99 40%, ${color}00 100%)`,
            }}
          />
        )
      })}
      {notes.map((n) => {
        const boxH = n.drop + n.h + 1
        const r = 0.44 // corner
        const f = 0.97 // folded corner
        const top = n.drop
        // the lines of writing, centred on the note
        const mid = top + n.h / 2 + 1.06
        return (
          // each note sways from where its thread is tied to the string
          <div
            key={n.key}
            className="idle sway pointer-events-none absolute"
            style={{
              left: `${((n.x - n.w / 2) / w) * 100}%`,
              top: `${((n.y - 0.3) / h) * 100}%`,
              width: `${(n.w / w) * 100}%`,
              height: `${(boxH / h) * 100}%`,
              transformOrigin: '50% 0',
              ['--a' as string]: '2.5deg',
              ['--t' as string]: n.t,
              animationDelay: n.delay,
            }}
          >
            <svg viewBox={`0 0 ${n.w} ${boxH}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <g transform={`rotate(${n.tilt} ${n.w / 2} 0)`}>
                <path d={`M${n.w / 2} 0V${top + 0.7}`} stroke={C.inkSoft} strokeOpacity=".45" strokeWidth={closeUp ? 0.14 : 0.25} />
                {/* paper, with a soft shadow and a little folded corner */}
                <rect x=".2" y={top + 0.28} width={n.w} height={n.h} rx={r} fill={`rgb(${C.shadow} / .1)`} />
                <path d={`M${r} ${top}H${n.w - f}L${n.w} ${top + f}V${top + n.h - r}a${r} ${r} 0 0 1-${r} ${r}H${r}a${r} ${r} 0 0 1-${r}-${r}V${top + r}a${r} ${r} 0 0 1 ${r}-${r}z`} fill="#fffefc" />
                <path d={`M${n.w - f} ${top}v${f}H${n.w}z`} fill="#efe6e0" />
                <circle cx={n.w / 2} cy={top + 0.6} r=".24" fill="none" stroke={C.inkSoft} strokeOpacity=".45" strokeWidth=".12" />
                {n.emoji ? (
                  <text x={n.w / 2} y={top + n.h / 2 + 0.95} textAnchor="middle" fontSize="2.5" style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}>
                    {n.lines[0]}
                  </text>
                ) : (
                  <text textAnchor="middle" fontSize={FONT} fill="#857a75" style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontWeight: 450 }}>
                    {n.lines.map((line, k) => (
                      <tspan key={k} x={n.w / 2} y={mid + (k - (n.lines.length - 1) / 2) * LINE}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                )}
              </g>
            </svg>
          </div>
        )
      })}
    </>
  )
}
