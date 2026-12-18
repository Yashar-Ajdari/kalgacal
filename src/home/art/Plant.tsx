import { C, SoftShadow, Svg } from './kit'
import type { ArtProps } from '../objects'

// A big leafy plant in a clay pot. Its leaves sway softly, and rustle when touched.

const W = 92
const H = 182

/** Where the stems meet the soil. */
const BASE = { x: 46, y: 128 }

type Leaf = { angle: number; stem: number; size: number; color: string }

// back leaves (a little darker), then front leaves
const BACK: Leaf[] = [
  { angle: -40, stem: 58, size: 1.0, color: C.leafDeep },
  { angle: -14, stem: 92, size: 1.05, color: C.leafDeep },
  { angle: 20, stem: 78, size: 1.0, color: C.leafDeep },
  { angle: 44, stem: 52, size: 0.92, color: C.leafDeep },
]
const FRONT: Leaf[] = [
  { angle: -52, stem: 36, size: 0.85, color: C.leaf },
  { angle: -30, stem: 66, size: 0.95, color: C.leafLight },
  { angle: 4, stem: 70, size: 1.0, color: C.leaf },
  { angle: 36, stem: 56, size: 0.95, color: C.leafLight },
  { angle: 56, stem: 32, size: 0.8, color: C.leaf },
]

function Leaves({ leaves }: { leaves: Leaf[] }) {
  return (
    <>
      {leaves.map((l, i) => {
        const g = `translate(${BASE.x} ${BASE.y}) rotate(${l.angle})`
        return (
          <g key={i} transform={g}>
            <path d={`M0 0V${-l.stem}`} stroke={C.leafDeep} strokeWidth="1.6" strokeLinecap="round" />
            <g transform={`translate(0 ${-l.stem}) scale(${l.size})`}>
              <path d="M0 4C-13 -4 -16 -24 0 -42 16 -24 13 -4 0 4z" fill={l.color} />
              <path d="M0 2V-34" stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          </g>
        )
      })}
    </>
  )
}

export function Plant({ taps }: ArtProps) {
  const rustle = taps ? 'nudge-rustle' : ''
  return (
    <>
      <Svg W={W} H={H}>
        <SoftShadow cx={46} cy={178} rx={34} ry={5} opacity={0.22} />
      </Svg>
      <div className="idle sway absolute inset-0" style={{ transformOrigin: '50% 70%', ['--a' as string]: '1.2deg', ['--t' as string]: '9s' }}>
        <div key={`b${taps}`} className={`absolute inset-0 ${rustle}`} style={{ transformOrigin: '50% 70%' }}>
          <Svg W={W} H={H}>
            <Leaves leaves={BACK} />
          </Svg>
        </div>
      </div>
      <div className="idle sway absolute inset-0" style={{ transformOrigin: '50% 70%', ['--a' as string]: '1.6deg', ['--t' as string]: '7s', animationDelay: '-2s' }}>
        <div key={`f${taps}`} className={`absolute inset-0 ${rustle}`} style={{ transformOrigin: '50% 70%', animationDelay: '60ms' }}>
          <Svg W={W} H={H}>
            <Leaves leaves={FRONT} />
          </Svg>
        </div>
      </div>
      <Svg W={W} H={H}>
        {/* the pot, in front of the stems */}
        <path d="M22 132h48l-5 45H27z" fill={C.clay} />
        <path d="M22 132h48l-1 9H23z" fill={C.clayDeep} opacity=".5" />
        <rect x="18" y="126" width="56" height="10" rx="5" fill={C.clayDeep} />
      </Svg>
    </>
  )
}
