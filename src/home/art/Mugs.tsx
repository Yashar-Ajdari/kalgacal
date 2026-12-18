import { At, C, SoftShadow, Svg, heartPath, useUid } from './kit'
import type { ArtProps } from '../objects'

// A little round coffee table with our two mugs on it, pink and green, gently steaming.
// Now and then a tiny heart floats up with the steam; touching the mugs sends one up too.

const W = 128
const H = 92

function Mug({ x, color, deep, handle }: { x: number; color: string; deep: string; handle: 'left' | 'right' }) {
  return (
    <g>
      <path
        d={handle === 'left' ? `M${x + 1} 42c-8 0-8 10 0 10` : `M${x + 19} 42c8 0 8 10 0 10`}
        stroke={deep}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path d={`M${x} 36h20v16a6 6 0 0 1-6 6h-8a6 6 0 0 1-6-6z`} fill={color} />
      <ellipse cx={x + 10} cy="36" rx="10" ry="2.6" fill={deep} />
      <ellipse cx={x + 10} cy="36.4" rx="8" ry="1.8" fill="#c9a084" />
      <path d={heartPath(7)} transform={`translate(${x + 10} 47)`} fill="#fff" opacity=".85" />
    </g>
  )
}

function Steam({ x, delay }: { x: number; delay: number }) {
  return (
    <At W={W} H={H} x={x - 7} y={0} w={14} h={34} className="pointer-events-none">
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
        </defs>
        <SoftShadow cx={64} cy={88} rx={62} ry={7} opacity={0.2} />
        {/* legs */}
        <path d="M24 62l-6 26h5l9-24zM104 62l6 26h-5l-9-24zM62 66l-1 22h5l-1-22z" fill={C.woodDeep} />
        {/* top */}
        <path d="M4 58a60 15 0 0 0 120 0v5a60 15 0 0 1-120 0z" fill={C.woodDeep} />
        <ellipse cx="64" cy="58" rx="60" ry="15" fill={`url(#${id}-top)`} />
        <ellipse cx="64" cy="57" rx="46" ry="9.5" fill="#fff" opacity=".18" />
        <Mug x={33} color={C.pink} deep={C.pinkDeep} handle="left" />
        <Mug x={75} color={C.green} deep={C.greenDeep} handle="right" />
      </Svg>
      <Steam x={43} delay={0} />
      <Steam x={85} delay={1.2} />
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
