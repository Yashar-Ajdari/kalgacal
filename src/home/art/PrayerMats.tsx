import { useNow, script } from './kit'
import { MAT, MatHeart } from './MatHeart'
import type { ArtProps } from '../objects'
import { START, countOf, dayKey, monthOf, usePrayers } from '../../lib/prayers'

// Our two prayer mats, side by side on the floor, lined up and facing the same way, edge to
// edge without overlapping. Yashar's (left) is deep charcoal, Mariam's (right) soft ivory.
// The arches point the way we face when we pray, and the man leads the prayer, so Yashar's
// sits a little further forward (towards the arches, up the room) and Mariam's slightly
// behind it (nearer to us). Never the other way round.
// Both have an arched top (a mihrab), a thin double gold border that follows it, a cream
// tassel fringe, and our names in gold script along the outer border.
//
// Across the line where the two mats meet sits one heart, half on each mat; each half fills in
// as that person ticks off today's prayers (see MatHeart.tsx). Tapping the mats opens the
// prayer tracker.
//
// Each mat is designed flat, as if seen from above (bottom middle at 0,0, the arch pointing
// up), then laid down on the floor in perspective: the far end a little narrower and the
// whole thing foreshortened, so they clearly lie on the floor.

type Pt = [number, number]

/** one mat: 80 wide, 128 from the fringe to the tip of its arch, the arch starting at 84 */
const MW = 80
const MH = 128
const SHOULDER = 84
/** how far forward (towards the arches) Yashar's mat sits ahead of Mariam's */
const AHEAD = 20
/** the floor: how foreshortened it is, and how quickly the far end gets smaller */
const FLAT = 0.62
const DEPTH = 0.002
/** the heart: how far up the line where the mats meet (from the fringe of Mariam's), and how wide */
const HEART_UP = 56
const HEART = 42

/** where a mat's bottom middle sits on the floor (the line where they meet is x = 0) */
type Frame = { dx: number; dy: number }
const LEFT: Frame = { dx: -MW / 2, dy: -AHEAD } // Yashar's, leading
const RIGHT: Frame = { dx: MW / 2, dy: 0 } // Mariam's, a little behind his

/** a point on a mat → the floor */
const place = (f: Frame, [x, y]: Pt): Pt => [f.dx + x, f.dy + y]
/** the floor → the picture, in perspective (y is negative going away from us) */
function proj([x, y]: Pt): Pt {
  const q = 1 - DEPTH * y
  return [x / q, (FLAT * y) / q]
}
const onFloor = (f: Frame, p: Pt) => proj(place(f, p))

/** An SVG transform that draws something made around its own 0,0 lying on the floor at `at`. */
function lyingAt([x, y]: Pt) {
  const q = 1 - DEPTH * y
  // how the perspective stretches things right there
  const [ex, ey] = proj([x, y])
  const m = [1 / q, 0, (x * DEPTH) / (q * q), FLAT / (q * q), ex, ey]
  return `matrix(${m.map((n) => n.toFixed(4)).join(' ')})`
}

/** The mat's outline, as points (inset > 0 gives the gold border lines inside it). */
function arch(inset: number): Pt[] {
  const L = -MW / 2 + inset
  const R = MW / 2 - inset
  const B = -inset
  const S = -SHOULDER
  const A = -MH + inset * 1.7 // the tip stays pointed
  const w = R - L
  const rise = S - A
  // rounded shoulders, coming to a point at the top
  const c1y = S - rise * 0.56
  const c2: Pt = [w * 0.17, A + rise * 0.3]
  const pts: Pt[] = [
    [L, B],
    [L, S],
  ]
  const bez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt) => {
    for (let i = 1; i <= 18; i++) {
      const t = i / 18
      const u = 1 - t
      pts.push([
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
      ])
    }
  }
  bez([L, S], [L, c1y], [-c2[0], c2[1]], [0, A])
  bez([0, A], [c2[0], c2[1]], [R, c1y], [R, S])
  pts.push([R, B])
  return pts
}
const OUTLINE = arch(0)
const BORDER_OUT = arch(4.4)
const BORDER_IN = arch(6.9)
const TASSELS: number[] = []
for (let x = -MW / 2 + 2.3; x <= MW / 2 - 2; x += 3.1) TASSELS.push(x)

const path = (f: Frame, pts: Pt[]) =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${onFloor(f, p).map((n) => n.toFixed(2)).join(' ')}`).join('') + 'Z'

// the picture's size: everything, plus a little room for the shadows
const BOX = (() => {
  const all = [LEFT, RIGHT].flatMap((f) => [...OUTLINE, [-MW / 2, 9] as Pt, [MW / 2, 9] as Pt].map((p) => onFloor(f, p)))
  const xs = all.map((p) => p[0])
  const ys = all.map((p) => p[1])
  const x = Math.min(...xs) - 3
  const y = Math.min(...ys) - 3
  return { x, y, w: Math.max(...xs) + 3 - x, h: Math.max(...ys) + 5 - y }
})()

/** The mats' height ÷ width (for objects.tsx). */
export const MATS_RATIO = BOX.h / BOX.w

function Mat({ f, dark, name }: { f: Frame; dark: boolean; name: string }) {
  const gold = dark ? MAT.gold : MAT.goldDeep
  const strands = TASSELS.map((x) => {
    const a = onFloor(f, [x, 0.4])
    const b = onFloor(f, [x, 8])
    return `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`
  }).join('')
  return (
    <g>
      {/* the fringe first, so the mat's edge sits over the top of it */}
      <path d={strands} stroke="#d8c1a3" strokeWidth="2" strokeLinecap="round" opacity=".55" transform="translate(.3 .5)" />
      <path d={strands} stroke={dark ? '#fbf4e7' : '#f8efdf'} strokeWidth="1.25" strokeLinecap="round" />
      <path d={path(f, OUTLINE)} fill={dark ? MAT.black : MAT.ivory} stroke={dark ? '#292524' : '#e0cdb1'} strokeWidth=".9" strokeLinejoin="round" />
      <path d={path(f, BORDER_OUT)} fill="none" stroke={gold} strokeWidth=".9" strokeLinejoin="round" />
      <path d={path(f, BORDER_IN)} fill="none" stroke={gold} strokeWidth=".5" strokeLinejoin="round" opacity=".9" />
      {/* our name, running up (Yashar's) or down (Mariam's) the outer side */}
      <g transform={lyingAt(place(f, [dark ? -MW / 2 + 12.6 : MW / 2 - 12.6, -40]))}>
        <text
          transform={`rotate(${dark ? -90 : 90}) scale(1.3 1)`}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="11.5"
          fill={gold}
          style={script}
        >
          {name}
        </text>
      </g>
    </g>
  )
}

export function PrayerMats(_: ArtProps) {
  // today's ticks, for the heart (nothing before the tracker's start date)
  const today = dayKey(useNow())
  const started = today >= START
  const p = usePrayers(started ? [monthOf(today)] : [])
  const m = started ? p.marks(today) : { green: 0, pink: 0 }

  return (
    <svg viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true" focusable="false">
      {/* soft shadows on the floor */}
      <g fill="rgb(120 90 80 / .11)" transform="translate(0 2.4)">
        <path d={path(LEFT, OUTLINE)} />
        <path d={path(RIGHT, OUTLINE)} />
      </g>
      <Mat f={LEFT} dark name={p.names.green} />
      <Mat f={RIGHT} dark={false} name={p.names.pink} />
      {/* the heart, across the line where the two mats meet */}
      <g transform={lyingAt([0, -HEART_UP])}>
        <g transform="scale(1 1.25)">
          <MatHeart s={HEART} green={countOf(m.green)} pink={countOf(m.pink)} idleClass="idle" />
        </g>
      </g>
    </svg>
  )
}
