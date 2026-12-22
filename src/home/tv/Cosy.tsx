import type { CSSProperties, ReactNode } from 'react'
import { heartPath, useUid } from '../art/kit'

// The cosy channel: a crackling fireplace, rain running down a window, and snow falling on a
// little town at night. Wordless, softly looping; each time the TV comes back to this channel
// it shows the next one. Each is drawn in a 160 × 104 box, and the TV's nearly square screen
// shows the middle of it (`view`).

export const COSY_SCENES = [Fireplace, RainyWindow, SnowyTown]

const vars = (v: Record<string, string>) => v as CSSProperties

function Scene({ view, children, label }: { view: string; children: ReactNode; label: string }) {
  return (
    <svg viewBox={view} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="img" aria-label={label}>
      {children}
    </svg>
  )
}

/** A flame standing on its base at (x, y), flickering. */
function Flame({ x, y, d, fill, t, delay = 0 }: { x: number; y: number; d: string; fill: string; t: string; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={d} fill={fill} className="idle tv-flame" style={vars({ '--t': t, animationDelay: `-${delay}s` })} />
    </g>
  )
}

const FLAME_BIG = 'M0 0 C-11 -3 -10 -15 -2 -27 C-1 -19 9 -15 7 -6 C6 -2 3 0 0 0Z'
const FLAME_MID = 'M0 0 C-7 -2 -7 -10 -1 -18 C0 -12 6 -10 5 -4 C4 -1 2 0 0 0Z'
const FLAME_SMALL = 'M0 0 C-5 -1.5 -5 -7 -0.5 -12 C0.5 -8 4 -6.5 3.5 -3 C3 -1 1.5 0 0 0Z'

/* ---- a fireplace, with our two stockings ------------------------------------------------ */

function Fireplace() {
  const id = useUid()
  return (
    <Scene view="22 8 116 96" label="A fireplace, gently crackling">
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4e2d6" />
          <stop offset="1" stopColor="#ecd2c2" />
        </linearGradient>
        <radialGradient id={`${id}-fire`}>
          <stop offset="0" stopColor="#ffc27a" />
          <stop offset="1" stopColor="#ffc27a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.75" r="0.6">
          <stop offset="0" stopColor="#ffcf8f" />
          <stop offset="1" stopColor="#ffcf8f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="104" fill={`url(#${id}-wall)`} />
      {/* warm light on the wall around it */}
      <ellipse cx="80" cy="74" rx="72" ry="40" fill={`url(#${id}-glow)`} className="idle tv-glow" style={vars({ '--t': '3.4s' })} />

      <rect x="30" y="24" width="100" height="76" rx="5" fill="#e9cdb9" />
      <rect x="23" y="18" width="114" height="8" rx="3" fill="#d8b190" />
      <path d="M50 100 V60 Q50 42 80 42 Q110 42 110 60 V100Z" fill="#6c5149" />
      <ellipse cx="80" cy="84" rx="30" ry="20" fill={`url(#${id}-fire)`} className="idle tv-glow" style={vars({ '--t': '2.6s' })} />

      <Flame x={80} y={89} d={FLAME_BIG} fill="#f5a65c" t="1.7s" />
      <Flame x={70} y={90} d={FLAME_MID} fill="#f39a55" t="1.4s" delay={0.5} />
      <Flame x={91} y={90} d={FLAME_MID} fill="#f39a55" t="1.55s" delay={0.9} />
      <Flame x={80} y={89} d={FLAME_SMALL} fill="#fcd79c" t="1.2s" delay={0.3} />
      {[
        [76, 2.8, 0, '2px'],
        [84, 3.4, 1.2, '-3px'],
        [80, 3.1, 2.1, '4px'],
      ].map(([x, t, d, dx]) => (
        <circle key={x} cx={x} cy="66" r=".9" fill="#ffd9a0" className="idle tv-ember" style={vars({ '--t': `${t}s`, '--dx': String(dx), animationDelay: `-${d}s` })} />
      ))}
      <rect x="62" y="88" width="36" height="6" rx="3" fill="#a77b5e" />
      <rect x="66" y="91" width="30" height="5" rx="2.5" fill="#94694f" transform="rotate(-6 81 93.5)" />

      {/* our stockings, green and pink, hanging from the mantel */}
      {[
        [37, '#9dc3a0'],
        [110, '#e9a6b8'],
      ].map(([x, c]) => (
        <g key={x} transform={`translate(${x} 26)`}>
          <path d="M0 0h7v10q0 3 3 3h2.5q2.5 0 2.5 2.7q0 2.8 -2.8 2.8h-7.2q-5 0 -5 -5Z" fill={c as string} />
          <rect x="-1" y="-1" width="9" height="4" rx="1.6" fill="#fffaf6" />
        </g>
      ))}
      <rect x="18" y="98" width="124" height="6" rx="2" fill="#dcc0ab" />
    </Scene>
  )
}

/* ---- rain running down a window --------------------------------------------------------- */

const DROPS: [number, number, number, number, number][] = [
  // x, y, how far it slides, how long (s), delay (s)
  [18, 12, 22, 7, 0],
  [34, 30, 14, 9, 3],
  [54, 8, 30, 6, 1.5],
  [64, 34, 12, 8, 5],
  [22, 60, 20, 7.5, 2],
  [46, 66, 18, 6.5, 4.2],
  [96, 14, 26, 8, 0.8],
  [112, 30, 16, 6, 3.6],
  [134, 10, 28, 7, 2.4],
  [146, 36, 12, 9, 5.5],
  [102, 62, 18, 7, 1.1],
  [124, 70, 14, 6.5, 4.6],
  [140, 58, 22, 8.5, 0.3],
]
const STREAKS = [12, 28, 44, 60, 74, 90, 106, 120, 136, 150]

function RainyWindow() {
  const id = useUid()
  return (
    <Scene view="26 0 108 104" label="Rain running down a window">
      <defs>
        <linearGradient id={`${id}-out`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b8c5d6" />
          <stop offset="1" stopColor="#d9dfe7" />
        </linearGradient>
        <radialGradient id={`${id}-candle`}>
          <stop offset="0" stopColor="#fff1cf" />
          <stop offset="1" stopColor="#fff1cf" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* outside: soft grey, a few rooftops and blurry lights */}
      <rect width="160" height="104" fill={`url(#${id}-out)`} />
      <path d="M0 80 L0 66 L14 58 L28 66 L28 62 L46 54 L64 62 L64 70 L84 60 L104 70 L104 64 L122 56 L140 64 L160 58 V80Z" fill="#a9b6c8" opacity=".7" />
      {[
        [20, 70, 2.6],
        [56, 72, 2.2],
        [92, 68, 2.8],
        [132, 72, 2.4],
      ].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#fff0cf" opacity=".75" className="idle tv-twinkle" style={vars({ '--t': `${4 + (x % 3)}s` })} />
      ))}
      {STREAKS.map((x, i) => (
        <line
          key={x}
          x1={x}
          y1={-14}
          x2={x - 1.2}
          y2={-8}
          stroke="#eef2f7"
          strokeOpacity=".55"
          strokeWidth=".8"
          strokeLinecap="round"
          className="idle tv-rain"
          style={vars({ '--t': '1.3s', animationDelay: `-${(((i * 0.618) % 1) * 1.3).toFixed(2)}s` })}
        />
      ))}
      {/* drops on the glass */}
      {DROPS.map(([x, y, fall, t, d], i) => (
        <g key={i} className="idle tv-drop" style={vars({ '--t': `${t}s`, '--fall': `${fall}px`, animationDelay: `-${d}s` })}>
          <path d={`M${x} ${y - 2.2} q1.6 2.2 1.6 3.3 a1.6 1.6 0 0 1 -3.2 0 q0 -1.1 1.6 -3.3z`} fill="#f4f7fb" fillOpacity=".85" stroke="#9fb0c4" strokeOpacity=".5" strokeWidth=".4" />
        </g>
      ))}
      {[
        [40, 44],
        [118, 46],
        [82, 22],
        [28, 84],
        [70, 86],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r=".9" fill="#f4f7fb" fillOpacity=".7" />
      ))}
      {/* the window frame and the sill, with a candle and a little plant */}
      <rect x="28.5" y="2.5" width="103" height="99" fill="none" stroke="#f6eee6" strokeWidth="5" />
      <rect x="77.5" y="0" width="5" height="104" fill="#f6eee6" />
      <rect x="0" y="45" width="160" height="5" fill="#f6eee6" />
      <rect x="0" y="92" width="160" height="12" fill="#efe2d6" />
      <rect x="0" y="91" width="160" height="3" fill="#f8f0e8" />
      <rect x="42" y="78" width="7" height="13" rx="1.5" fill="#fffaf3" />
      <Flame x={45.5} y={77.5} d="M0 0 C-2.2 -0.6 -2.2 -3.6 0 -6.5 C2.2 -3.6 2.2 -0.6 0 0Z" fill="#f7b267" t="1.8s" />
      <circle cx="45.5" cy="73" r="9" fill={`url(#${id}-candle)`} className="idle tv-glow" />
      <path d="M106 82 h12 l-1.5 9 h-9z" fill="#e3ad99" />
      <path d="M112 82 q-6 -4 -7 -10 q5 2 7 10 q1 -7 6 -9 q0 6 -6 9" fill="#94c09a" />
      <path d={heartPath(4)} transform="translate(112 87)" fill="#fbeff1" />
    </Scene>
  )
}

/* ---- snow on a little town at night ----------------------------------------------------- */

const FLAKES: [number, number, number][] = Array.from({ length: 24 }, (_, i) => [
  (i * 41 + 7) % 160, // x
  (i * 29 + 11) % 104, // y (where it rests with reduced motion)
  0.7 + ((i * 7) % 5) * 0.18, // size
])

type House = { x: number; w: number; h: number; body: string; windows: [number, number][]; tower?: boolean }
const HOUSES: House[] = [
  { x: 10, w: 22, h: 18, body: '#8e8bb8', windows: [[5, 7]] },
  { x: 36, w: 26, h: 24, body: '#9b91bb', windows: [[5, 7], [16, 7], [5, 15]] },
  { x: 68, w: 18, h: 34, body: '#a59abf', windows: [], tower: true },
  { x: 92, w: 24, h: 20, body: '#958fbb', windows: [[4, 7], [14, 7]] },
  { x: 122, w: 28, h: 16, body: '#a096be', windows: [[6, 6], [18, 6]] },
]

function SnowyTown() {
  const id = useUid()
  const ground = 86
  return (
    <Scene view="26 0 108 104" label="Snow falling on a little town at night">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f5789" />
          <stop offset="1" stopColor="#8583b4" />
        </linearGradient>
        <radialGradient id={`${id}-moon`}>
          <stop offset="0" stopColor="#fff6df" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff6df" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="104" fill={`url(#${id}-sky)`} />
      <circle cx="116" cy="20" r="16" fill={`url(#${id}-moon)`} />
      <circle cx="116" cy="20" r="7" fill="#fff6df" />
      <path d="M0 78 Q40 66 80 74 T160 70 V104 H0Z" fill="#dfe2f1" opacity=".55" />

      {HOUSES.map((h, i) => {
        const top = ground - h.h
        return (
          <g key={i}>
            <rect x={h.x} y={top} width={h.w} height={h.h} fill={h.body} />
            {h.tower ? (
              <>
                <path d={`M${h.x - 2} ${top} L${h.x + h.w / 2} ${top - 14} L${h.x + h.w + 2} ${top}Z`} fill="#6c6a99" />
                <path d={`M${h.x + h.w / 2 - 4.5} ${top - 7.5} L${h.x + h.w / 2} ${top - 13} L${h.x + h.w / 2 + 4.5} ${top - 7.5}Z`} fill="#fff" />
                <path d={heartPath(8)} transform={`translate(${h.x + h.w / 2} ${top + 10})`} fill="#ffd98a" className="idle tv-window" style={vars({ '--t': '5s' })} />
                <rect x={h.x + h.w / 2 - 3} y={ground - 9} width="6" height="9" rx="3" fill="#6c6a99" />
              </>
            ) : (
              <>
                <path d={`M${h.x - 2} ${top} L${h.x + h.w / 2} ${top - 10} L${h.x + h.w + 2} ${top}Z`} fill="#6c6a99" />
                <path d={`M${h.x - 2} ${top} L${h.x + h.w / 2} ${top - 10} L${h.x + h.w + 2} ${top} Q${h.x + h.w / 2} ${top - 5} ${h.x - 2} ${top}Z`} fill="#fff" opacity=".95" />
              </>
            )}
            {h.windows.map(([wx, wy], j) => (
              <rect
                key={j}
                x={h.x + wx}
                y={top + wy}
                width="4.5"
                height="4.5"
                rx=".8"
                fill="#ffd98a"
                className={(i + j) % 2 ? 'idle tv-window' : undefined}
                style={vars({ '--t': `${5 + i}s`, animationDelay: `-${j * 1.7}s` })}
              />
            ))}
          </g>
        )
      })}
      <path d={`M0 ${ground - 1} Q80 ${ground - 6} 160 ${ground - 1} V104 H0Z`} fill="#f2f3fa" />
      <path d={`M0 ${ground + 8} Q70 ${ground + 3} 160 ${ground + 9} V104 H0Z`} fill="#fbfbff" />

      {FLAKES.map(([x, y, r], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill="#fff"
          opacity=".9"
          className="idle tv-snow"
          style={vars({ '--y': String(y), '--t': `${8 + (i % 5) * 1.3}s`, animationDelay: `-${((i * 37) % 100) / 10}s` })}
        />
      ))}
    </Scene>
  )
}
