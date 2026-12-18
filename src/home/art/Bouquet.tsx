import { C, SoftShadow, Svg } from './kit'
import type { ArtProps } from '../objects'

// A bouquet of white roses and purple freesia in a little glass vase with a pink ribbon,
// sitting on the windowsill. It sways a tiny bit, and rustles when touched.

const W = 70
const H = 100

/** Where the stems leave the vase. */
const NECK = { x: 35, y: 63 }

const LILAC = { petal: '#c9b4e6', deep: '#a98fd0', light: '#ddd0f2', bud: '#bfd3b0' }
const ROSE = { petal: '#fffcf7', line: '#e6d6cc', blush: '#fbeee8' }

type Pt = { x: number; y: number }

/** A freesia sprig: an arching stem from `a` to `c` (bent towards `b`), with florets along it. */
function Freesia({ a, b, c }: { a: Pt; b: Pt; c: Pt }) {
  const at = (t: number) => ({
    x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * b.x + t * t * c.x,
    y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * b.y + t * t * c.y,
  })
  const angle = (t: number) => {
    const dx = 2 * (1 - t) * (b.x - a.x) + 2 * t * (c.x - b.x)
    const dy = 2 * (1 - t) * (b.y - a.y) + 2 * t * (c.y - b.y)
    return (Math.atan2(dy, dx) * 180) / Math.PI
  }
  const florets = [
    [0.5, 1.1],
    [0.63, 1],
    [0.74, 0.86],
  ] as const
  const buds = [
    [0.84, 2.4],
    [0.92, 2],
    [0.99, 1.6],
  ] as const
  return (
    <g>
      <path d={`M${a.x} ${a.y}Q${b.x} ${b.y} ${c.x} ${c.y}`} stroke={C.leafDeep} strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {buds.map(([t, r]) => {
        const p = at(t)
        return <ellipse key={t} cx={p.x} cy={p.y} rx={r} ry={r * 0.7} transform={`rotate(${angle(t)} ${p.x} ${p.y})`} fill={t > 0.95 ? LILAC.bud : LILAC.light} />
      })}
      {florets.map(([t, s]) => {
        const p = at(t)
        // each little trumpet opens upwards, leaning along the stem
        const lean = Math.max(-40, Math.min(40, angle(t) + (c.x < a.x ? 180 : 0)))
        return (
          <g key={t} transform={`translate(${p.x} ${p.y}) rotate(${lean * 0.5}) scale(${s})`}>
            <path d="M0 1C-2.6 0-5.2-3-4.8-6c.4-1.9 2.4-2 4.8-.9 2.4-1.1 4.4-1 4.8.9.4 3-2.2 6-4.8 7z" fill={LILAC.petal} />
            <path d="M-4.4-5.6c1.4-.6 2.8-.2 4.4.8 1.6-1 3-1.4 4.4-.8" stroke={LILAC.deep} strokeWidth=".7" fill="none" strokeLinecap="round" opacity=".7" />
            <circle cx="0" cy="-4.3" r="1" fill="#fff4c9" />
          </g>
        )
      })}
    </g>
  )
}

/** A white rose, about 2 × r wide. */
function Rose({ x, y, r, tilt = 0 }: { x: number; y: number; r: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${r / 10})`}>
      <circle r="10.6" fill={`rgb(${C.shadow} / .1)`} cy=".8" />
      <path d="M-9.6 1.6C-10.4-5.8-4.2-10.2 1.4-9.8 7.6-9.4 10.6-4 9.6 2.2 8.6 7.8 3.2 10.4-1.6 9.8-6.4 9.2-9.2 6-9.6 1.6z" fill={ROSE.petal} />
      <path d="M-9.6 1.6C-10.4-5.8-4.2-10.2 1.4-9.8 7.6-9.4 10.6-4 9.6 2.2 8.6 7.8 3.2 10.4-1.6 9.8-6.4 9.2-9.2 6-9.6 1.6z" fill="none" stroke={ROSE.line} strokeWidth=".9" />
      <circle r="4.6" cy="-.6" fill={ROSE.blush} />
      <path d="M-7.2 3.4C-5.6 7.4-.4 8.4 3.6 6.4" stroke={ROSE.line} strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M-6.4-1.8C-6.4-6.4-1.2-8.2 2.6-6.8 6-5.4 7-1.8 5.8 1.6" stroke={ROSE.line} strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M-2.4.6c-.6-2.6 1.6-4.2 3.6-3.4 2 .8 2.2 3.4.4 4.6-1.4.9-3.2.2-3.4-1.2" stroke="#ddc8bd" strokeWidth="1" fill="none" strokeLinecap="round" />
    </g>
  )
}

/** A leaf, pointing up from (x, y), turned by `a` degrees. */
function Leaf({ x, y, a, s = 1, color = C.leaf }: { x: number; y: number; a: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      <path d="M0 0C-4-3-4.6-9 0-14 4.6-9 4-3 0 0z" fill={color} />
      <path d="M0-1V-11" stroke="#fff" strokeOpacity=".35" strokeWidth=".8" strokeLinecap="round" />
    </g>
  )
}

export function Bouquet({ taps }: ArtProps) {
  return (
    <>
      <Svg W={W} H={H}>
        <SoftShadow cx={35} cy={98.4} rx={17} ry={2.2} opacity={0.2} />
      </Svg>

      {/* the flowers, swaying from the vase */}
      <div className="idle sway absolute inset-0" style={{ transformOrigin: `50% ${NECK.y}%`, ['--a' as string]: '1deg', ['--t' as string]: '10s' }}>
        <div key={taps} className={`absolute inset-0 ${taps ? 'nudge-rustle' : ''}`} style={{ transformOrigin: `50% ${NECK.y}%` }}>
          <Svg W={W} H={H}>
            {/* long thin freesia leaves, behind */}
            <path d="M33 63C28 52 22 44 13 40" stroke={C.leaf} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M38 63C43 50 50 44 59 41" stroke={C.leafDeep} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            {/* stems up to the roses */}
            {[
              [22, 34],
              [46, 30],
              [33, 47],
            ].map(([x, y]) => (
              <path key={x} d={`M${NECK.x} ${NECK.y}Q${(x + NECK.x) / 2} ${y + 14} ${x} ${y}`} stroke={C.leafDeep} strokeWidth="1.4" fill="none" />
            ))}
            {/* purple freesia, arching out */}
            <Freesia a={{ x: 33, y: 60 }} b={{ x: 16, y: 40 }} c={{ x: 5, y: 17 }} />
            <Freesia a={{ x: 36, y: 58 }} b={{ x: 33, y: 28 }} c={{ x: 39, y: 3 }} />
            <Freesia a={{ x: 38, y: 60 }} b={{ x: 56, y: 42 }} c={{ x: 66, y: 22 }} />
            {/* rose leaves */}
            <Leaf x={30} y={58} a={-62} s={0.9} color={C.leafDeep} />
            <Leaf x={40} y={57} a={58} s={0.85} />
            <Leaf x={20} y={44} a={-100} s={0.7} color={C.leafLight} />
            <Leaf x={52} y={40} a={95} s={0.7} color={C.leafDeep} />
            {/* white roses */}
            <Rose x={22} y={34} r={9.4} tilt={-12} />
            <Rose x={46} y={30} r={9.8} tilt={10} />
            <Rose x={33.5} y={47} r={9.2} tilt={4} />
          </Svg>
        </div>
      </div>

      {/* the glass vase, with a pink ribbon */}
      <Svg W={W} H={H}>
        {[31, 35, 39].map((x) => (
          <path key={x} d={`M${x + (35 - x) * 0.3} 64L${x} 95`} stroke={C.leafDeep} strokeOpacity=".55" strokeWidth="1.2" />
        ))}
        <path d="M28 62h14v5c0 3 6 6 6 13v12c0 4-3 6-6 6H28c-3 0-6-2-6-6V80c0-7 6-10 6-13z" fill="#eaf2f5" opacity=".62" />
        <path d="M22.4 78h25.2c.3.6.4 1.3.4 2v12c0 4-3 6-6 6H28c-3 0-6-2-6-6V80c0-.7.1-1.4.4-2z" fill="#d9e8ee" opacity=".6" />
        <path d="M28 62h14v5c0 3 6 6 6 13v12c0 4-3 6-6 6H28c-3 0-6-2-6-6V80c0-7 6-10 6-13z" fill="none" stroke="#d3e0e5" strokeWidth="1" />
        <path d="M25.6 82v9" stroke="#fff" strokeOpacity=".8" strokeWidth="1.6" strokeLinecap="round" />
        {/* ribbon and bow */}
        <rect x="27.6" y="64.4" width="14.8" height="3" rx="1" fill={C.pink} />
        <path d="M35 66c-3-3-7.5-3.4-7.6-.6 0 2.6 4.4 1.8 7.6.6zM35 66c3-3 7.5-3.4 7.6-.6 0 2.6-4.4 1.8-7.6.6z" fill={C.pink} />
        <path d="M34 66.6l-2.4 6.2M36 66.6l2.6 6" stroke={C.pinkDeep} strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="35" cy="66" r="1.5" fill={C.pinkDeep} />
      </Svg>
    </>
  )
}
