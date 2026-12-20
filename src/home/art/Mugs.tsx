import { At, C, SoftShadow, Svg, heartPath, useUid } from './kit'
import type { ArtProps } from '../objects'

// A little round coffee table with our own two mugs on it, drawn from the real ones and a bit
// glossy, like their glaze. Yashar's is white with pale green checks and a little friend in a
// blue cap; Mariam's has lilac checks, a striped handle and a little white friend with heart
// eyes. Both handles point left, the way they sit at home. They steam gently; now and then a
// tiny heart floats up with the steam, and touching the mugs sends one up too.

const W = 128
const H = 92

/** A mug's size in the drawing's units: half its width, where its rim and its bottom are. */
const R = 15.5
const TOP = 28
const BASE = 65
/** How round the rim and the bottom look from where we stand (half their height). */
const E = 3.4
/** The dark lines the little friends are painted with. */
const INK = '#56535e'
/** What's in the mugs. */
const DRINK = '#caa286'

const rad = (deg: number) => (deg * Math.PI) / 180

/** The mug's outline: round at the rim and at the bottom. */
const bodyPath = (cx: number) =>
  `M${cx - R} ${TOP}A${R} ${E} 0 0 1 ${cx + R} ${TOP}V${BASE - E}A${R} ${E} 0 0 1 ${cx - R} ${BASE - E}Z`

/** The handle, on the mug's left. */
const handlePath = (cx: number) => {
  const x = cx - R
  const y = TOP + E
  return `M${x + 1.5} ${y + 4.5}C${x - 10} ${y + 2.5} ${x - 11} ${y + 22.5} ${x + 1.5} ${y + 19.5}`
}

/**
 * The painted checks, wrapped round the mug: every other square of a grid whose columns get
 * narrower towards the mug's sides and whose rows curve with the rim, so the mug looks round.
 * `step` is how wide a column is (in degrees round the mug), `phase` shifts them sideways.
 */
function checksPath(cx: number, step: number, rows: number, phase: number) {
  const rowH = (BASE - E - TOP) / rows
  const at = (deg: number, y: number) =>
    `${(cx + R * Math.sin(rad(deg))).toFixed(2)} ${(y + E * Math.cos(rad(deg))).toFixed(2)}`
  let d = ''
  for (let i = -1; -90 + phase + i * step < 90; i++) {
    const a = Math.max(-90, -90 + phase + i * step)
    const b = Math.min(90, -90 + phase + (i + 1) * step)
    if (b <= a) continue
    for (let j = 0; j < rows; j++) {
      if ((((i + j) % 2) + 2) % 2 === 0) continue
      const y0 = TOP + j * rowH
      const pts: string[] = []
      for (let k = 0; k <= 6; k++) pts.push(at(a + ((b - a) * k) / 6, y0))
      for (let k = 6; k >= 0; k--) pts.push(at(a + ((b - a) * k) / 6, y0 + rowH))
      d += `M${pts.join('L')}Z`
    }
  }
  return d
}

/** The little friend in a blue cap, from Yashar's mug (drawn 40 × 44, shown at about half size). */
function CapFriend() {
  const cap = '#8fa8da'
  const pale = '#bccbe8'
  const deep = '#7f99d1'
  return (
    <g stroke={INK} strokeWidth="1.2" strokeLinejoin="round">
      {/* back legs */}
      <rect x="1" y="30" width="9.5" height="13" rx="4.5" fill={deep} />
      <rect x="29.5" y="30" width="9.5" height="13" rx="4.5" fill={deep} />
      {/* body */}
      <path
        d="M9.5 25h21c2.2 0 3.5 1.4 3.5 3.5V41c0 1.4-.8 2.2-2.2 2.2H8.2C6.8 43.2 6 42.4 6 41V28.5C6 26.4 7.3 25 9.5 25z"
        fill={pale}
      />
      {/* front paws */}
      <path d="M20 33v8" fill="none" />
      <ellipse cx="14.8" cy="41" rx="4.2" ry="2.6" fill={deep} />
      <ellipse cx="25.2" cy="41" rx="4.2" ry="2.6" fill={deep} />
      {/* head, and the cap with its two little flaps */}
      <ellipse cx="20" cy="18" rx="12" ry="10.4" fill="#fffdf8" />
      <ellipse cx="5.6" cy="12" rx="4.6" ry="2.5" transform="rotate(-14 5.6 12)" fill={pale} />
      <ellipse cx="34.2" cy="13" rx="3.4" ry="2" transform="rotate(18 34.2 13)" fill={cap} />
      <path d="M7.6 13.4C7 6 12.5 2.6 20 2.6S33 6 32.4 13.4C25 11.2 15 11.2 7.6 13.4z" fill={cap} />
      {/* eyes and nose */}
      <g stroke="none" fill={INK}>
        <circle cx="15.6" cy="18.4" r="1.3" />
        <circle cx="24.4" cy="18.4" r="1.3" />
        <ellipse cx="20" cy="23" rx="3.3" ry="1.9" />
      </g>
    </g>
  )
}

/** The little white friend with heart eyes, from Mariam's mug (drawn 40 × 44, shown at about half size). */
function HeartFriend() {
  const white = '#fdf6f5'
  const pads = '#dba5b0'
  const face = '#cf97a5'
  return (
    <g stroke={INK} strokeWidth="1.2" strokeLinejoin="round">
      {/* back feet */}
      <ellipse cx="6.4" cy="38" rx="4" ry="4.8" transform="rotate(-12 6.4 38)" fill={pads} />
      <ellipse cx="33.6" cy="38" rx="4" ry="4.8" transform="rotate(12 33.6 38)" fill={pads} />
      {/* body and front paws */}
      <path d="M11 25C8 29 7.4 35 8.4 39.6 9.2 42.6 13 43.4 20 43.4S30.8 42.6 31.6 39.6C32.6 35 32 29 29 25z" fill={white} />
      <path d="M20 35.5v7.6" fill="none" />
      <ellipse cx="15.2" cy="41.4" rx="3.4" ry="2.1" fill={pads} />
      <ellipse cx="24.8" cy="41.4" rx="3.4" ry="2.1" fill={pads} />
      {/* head, tipped a little to one side */}
      <g transform="rotate(7 20 17)">
        <path
          d="M9 19.5C8.3 14 8.4 9 9.6 4.6c.4-1.6 2-2 3.1-.9l3.2 3.6c2.7-.6 5.5-.6 8.2 0l3.2-3.6c1.1-1.1 2.7-.7 3.1.9 1.2 4.4 1.3 9.4.6 14.9C30.3 25.4 25.8 28.4 20 28.4S9.7 25.4 9 19.5z"
          fill={white}
        />
        <path d={heartPath(5.4)} transform="translate(15.4 15.4)" fill={face} stroke="none" />
        <path d={heartPath(5.4)} transform="translate(24.6 15.4)" fill={face} stroke="none" />
        <path d="M17.4 21.2q2.6 2.2 5.2 0" fill="none" stroke={face} strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </g>
  )
}

type Look = {
  cx: number
  /** the glaze itself, and a slightly darker edge for the handle */
  glaze: string
  edge: string
  /** the painted checks: their colour, column width (degrees), rows and sideways shift */
  check: string
  step: number
  rows: number
  phase: number
  /** the colour inside the mug */
  inside: string
  /** the bands painted on the handle */
  bands: string
  dash: string
  friend: 'cap' | 'heart'
  /** how far the friend sits from the middle of the mug */
  dx: number
}

const YASHAR: Look = {
  cx: 45,
  glaze: '#fcfaf3',
  edge: '#e4ddcf',
  check: '#d5e6c1',
  step: 26,
  rows: 5,
  phase: 8,
  inside: '#e3eed4',
  bands: '#d5e6c1',
  dash: '3.2 3.2',
  friend: 'cap',
  dx: 0,
}

const MARIAM: Look = {
  cx: 91,
  glaze: '#fdf9f7',
  edge: '#e2dbe4',
  check: '#c5bcde',
  step: 40,
  rows: 3,
  phase: 14,
  inside: '#f7e2e7',
  bands: '#bdb3da',
  dash: '2.6 2.4',
  friend: 'heart',
  dx: 1.5,
}

function Mug({ look, id }: { look: Look; id: string }) {
  const { cx } = look
  const clip = `${id}-clip`
  const mouth = `${id}-mouth`
  // a soft glint along the front of the rim, on the side the light comes from
  const glintFrom = `${(cx + R * Math.sin(rad(-70))).toFixed(2)} ${(TOP + E * Math.cos(rad(-70))).toFixed(2)}`
  const glintTo = `${(cx + R * Math.sin(rad(-22))).toFixed(2)} ${(TOP + E * Math.cos(rad(-22))).toFixed(2)}`
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={bodyPath(cx)} />
        </clipPath>
        <clipPath id={mouth}>
          <ellipse cx={cx} cy={TOP} rx={R - 1.5} ry={E - 0.8} />
        </clipPath>
      </defs>
      <SoftShadow cx={cx - 2} cy={BASE + 0.5} rx={R + 5} ry={3.6} opacity={0.3} />
      {/* handle: a darker edge, the glaze, its painted bands, and a glint */}
      <path d={handlePath(cx)} stroke={look.edge} strokeWidth="5.8" fill="none" strokeLinecap="round" />
      <path d={handlePath(cx)} stroke={look.glaze} strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <path d={handlePath(cx)} stroke={look.bands} strokeWidth="4.2" strokeDasharray={look.dash} fill="none" />
      <path
        d={`M${cx - R - 3.6} ${TOP + E + 5.4}Q${cx - R - 8} ${TOP + E + 7.8} ${cx - R - 7.4} ${TOP + E + 13.5}`}
        stroke="#fff"
        strokeOpacity=".75"
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
      />
      {/* the mug, its checks and its little friend */}
      <path d={bodyPath(cx)} fill={look.glaze} />
      <g clipPath={`url(#${clip})`}>
        <path d={checksPath(cx, look.step, look.rows, look.phase)} fill={look.check} />
        <g transform={`translate(${cx + look.dx - 10.8} ${BASE - 28.4}) scale(.54)`}>
          {look.friend === 'cap' ? <CapFriend /> : <HeartFriend />}
        </g>
        {/* the glossy glaze: shade at the sides, a soft sheen, and a bright streak of light */}
        <path d={bodyPath(cx)} fill={`url(#${id}-gloss)`} />
        <rect x={cx - R * 0.7 - 1.2} y={TOP + E + 3} width="2.4" height="18" rx="1.2" fill="#fff" opacity=".8" />
        <circle cx={cx - R * 0.7} cy={TOP + E + 24.5} r="1" fill="#fff" opacity=".65" />
        <rect x={cx + R * 0.8 - 0.6} y={TOP + E + 5} width="1.2" height="6" rx=".6" fill="#fff" opacity=".45" />
      </g>
      {/* inside: the far wall, then the drink */}
      <ellipse cx={cx} cy={TOP} rx={R - 1.5} ry={E - 0.8} fill={look.inside} />
      <ellipse cx={cx} cy={TOP + 1.1} rx={R - 3.4} ry={E - 1.5} fill={DRINK} clipPath={`url(#${mouth})`} />
      <path d={`M${glintFrom}A${R} ${E} 0 0 0 ${glintTo}`} stroke="#fff" strokeOpacity=".9" strokeWidth=".9" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Steam({ x, delay }: { x: number; delay: number }) {
  return (
    <At W={W} H={H} x={x - 7} y={-4} w={14} h={31} className="pointer-events-none">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="idle steam absolute inset-0"
          style={{ ['--t' as string]: '4.8s', animationDelay: `${-(delay + i * 2.4)}s`, left: i ? '22%' : '-14%' }}
        >
          <svg viewBox="0 0 14 34" className="h-full w-full" aria-hidden="true">
            <path d="M7 32c-5-6 5-9 0-15S9 6 7 2" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      ))}
    </At>
  )
}

export function Mugs({ taps }: ArtProps) {
  const id = useUid()
  return (
    <>
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.woodLight} />
            <stop offset="1" stopColor={C.wood} />
          </linearGradient>
          <linearGradient id={`${id}-gloss`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={`rgb(${C.shadow})`} stopOpacity=".2" />
            <stop offset=".14" stopColor="#fff" stopOpacity="0" />
            <stop offset=".27" stopColor="#fff" stopOpacity=".4" />
            <stop offset=".42" stopColor="#fff" stopOpacity="0" />
            <stop offset=".74" stopColor={`rgb(${C.shadow})`} stopOpacity="0" />
            <stop offset="1" stopColor={`rgb(${C.shadow})`} stopOpacity=".24" />
          </linearGradient>
        </defs>
        <SoftShadow cx={64} cy={88} rx={62} ry={7} opacity={0.2} />
        {/* legs */}
        <path d="M24 62l-6 26h5l9-24zM104 62l6 26h-5l-9-24zM62 66l-1 22h5l-1-22z" fill={C.woodDeep} />
        {/* top */}
        <path d="M4 58a60 15 0 0 0 120 0v5a60 15 0 0 1-120 0z" fill={C.woodDeep} />
        <ellipse cx="64" cy="58" rx="60" ry="15" fill={`url(#${id}-top)`} />
        <ellipse cx="64" cy="57" rx="46" ry="9.5" fill="#fff" opacity=".18" />
        <Mug look={YASHAR} id={`${id}-y`} />
        <Mug look={MARIAM} id={`${id}-m`} />
      </Svg>
      <Steam x={YASHAR.cx} delay={0} />
      <Steam x={MARIAM.cx} delay={1.2} />
      {/* a heart that floats up every so often (and whenever the mugs are touched) */}
      <At W={W} H={H} x={56} y={6} w={16} h={16} className="pointer-events-none">
        <div className="idle steam-heart absolute inset-0" style={{ ['--t' as string]: '16s', animationDelay: '-9s' }}>
          <svg viewBox="-8 -8 16 16" className="h-full w-full" aria-hidden="true">
            <path d={heartPath(14)} fill={C.pink} />
          </svg>
        </div>
        {taps > 0 && (
          <div key={taps} className="heart-puff absolute inset-0">
            <svg viewBox="-8 -8 16 16" className="h-full w-full" aria-hidden="true">
              <path d={heartPath(14)} fill={taps % 2 ? C.pink : C.green} />
            </svg>
          </div>
        )}
      </At>
    </>
  )
}
