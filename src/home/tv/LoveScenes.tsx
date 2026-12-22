import type { ComponentType, CSSProperties, ReactNode } from 'react'
import { heartPath, useUid } from '../art/kit'

// Tiny love scenes on the TV: the two of us as little stick figures (green = Yashar,
// pink = Mariam) doing cosy things together. Wordless. Each is a little moment that plays
// through once (she leans in, a heart or two floats up, the sun goes down) over
// `length` milliseconds, with gentle loops underneath (rain, steam, twinkling stars). The TV
// waits for one to finish before it moves on to the next channel.
//
// Each is drawn in a 160 × 104 box (ground at about y 92), and the TV's nearly square screen
// shows the part around the two of us (`view`), so we aren't too tiny.

export type LoveScene = { Scene: ComponentType; length: number }

export const LOVE_SCENES: LoveScene[] = [
  { Scene: Sunset, length: 15500 },
  { Scene: Umbrella, length: 15500 },
  { Scene: Stars, length: 16000 },
  { Scene: Cocoa, length: 15500 },
]

const G = '#6fa076'
const P = '#d7849b'
/** lighter, for the night sky */
const G_NIGHT = '#a9d4ad'
const P_NIGHT = '#f2b6c6'
const HEART = '#e0707b'

const vars = (v: Record<string, string>) => v as CSSProperties
/** a moment in the scene, `s` seconds in */
const at = (s: number, more: Record<string, string> = {}) => vars({ animationDelay: `${s}s`, ...more })

function Scene({ view, children, label }: { view: string; children: ReactNode; label: string }) {
  return (
    <svg viewBox={view} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="img" aria-label={label}>
      {children}
    </svg>
  )
}

/** A stick figure: its lines (body, arms, legs) in one path, and its head. */
function Figure({ color, head, r, d }: { color: string; head: [number, number]; r: number; d: string }) {
  return (
    <g>
      <path d={d} stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx={head[0]} cy={head[1]} r={r} fill={color} />
    </g>
  )
}

/** A little heart that floats up from (x, y) once, `s` seconds in. */
function Heart({ x, y, s, size = 7, color = HEART }: { x: number; y: number; s: number; size?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={heartPath(size)} fill={color} className="idle tv-heart-once" style={at(s)} />
    </g>
  )
}

/** Turns (or moves) what's inside around (x, y): a lean, a gentle rocking about the feet. */
function Around({ x, y, className, style, children }: { x: number; y: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={className} style={style}>
        <g transform={`translate(${-x} ${-y})`}>{children}</g>
      </g>
    </g>
  )
}

/* ---- hand in hand while the sun goes down ----------------------------------------------- */

function Sunset() {
  const id = useUid()
  return (
    <Scene view="38 23 84 81" label="The two of us holding hands while the sun goes down">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbd3c3" />
          <stop offset="0.75" stopColor="#fdebe0" />
        </linearGradient>
        <linearGradient id={`${id}-dusk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9a9b4" />
          <stop offset="0.8" stopColor="#f6c8b4" />
        </linearGradient>
      </defs>
      <rect width="160" height="104" fill={`url(#${id}-sky)`} />
      {/* the sky warms as the sun sinks behind the hill */}
      <rect width="160" height="104" fill={`url(#${id}-dusk)`} className="idle tv-dusk" />
      <circle cx="80" cy="76" r="22" fill="#fff4e8" opacity=".92" className="idle tv-sink" />
      <path d="M0 84 Q40 75 80 82 T160 80 V104 H0Z" fill="#f4cfbc" />
      <path d="M0 93 Q60 86 160 93 V104 H0Z" fill="#efc2ad" />

      <Around x={80} y={91} className="idle tv-rock" style={vars({ '--t': '5.3s' })}>
        <Figure color={G} head={[70, 58]} r={5.6} d="M70 64.5V78 M70 78L66 91 M70 78L74 91 M70 67L64.5 77 M70 67L80 74" />
        <Figure color={P} head={[90, 62]} r={5.2} d="M90 68.5V80.5 M90 80.5L86.6 91 M90 80.5L93.4 91 M90 70.5L95.5 79.5 M90 70.5L80 74" />
      </Around>
      <Heart x={80} y={62} s={3} />
      <Heart x={80} y={62} s={9} />
    </Scene>
  )
}

/* ---- sharing an umbrella in the rain ---------------------------------------------------- */

const RAIN = Array.from({ length: 13 }, (_, i) => 36 + i * 7.4)

function Umbrella() {
  const id = useUid()
  return (
    <Scene view="34 17 92 87" label="The two of us sharing an umbrella in the rain">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dde5ee" />
          <stop offset="1" stopColor="#f0f1f4" />
        </linearGradient>
        {/* everywhere but under the umbrella, where it's dry */}
        <clipPath id={`${id}-dry`}>
          <path clipRule="evenodd" d="M0 -20H160V104H0Z M48 45 Q80 12 112 45 L114 93 H46Z" />
        </clipPath>
      </defs>
      <rect width="160" height="104" fill={`url(#${id}-sky)`} />
      <g clipPath={`url(#${id}-dry)`}>
        {RAIN.map((x, i) => (
          <line
            key={x}
            x1={x}
            y1={-6}
            x2={x - 1.6}
            y2={2}
            stroke="#a7b7cb"
            strokeWidth="1.1"
            strokeLinecap="round"
            className="idle tv-rain"
            style={vars({
              '--t': '1.1s',
              animationDelay: `-${(((i * 0.618) % 1) * 1.1).toFixed(2)}s`,
            })}
          />
        ))}
      </g>
      <rect y="92" width="160" height="12" fill="#e5e9ef" />
      <ellipse cx="80" cy="95.5" rx="44" ry="3.6" fill="#d6dfea" />
      {[
        [47, 0],
        [113, 0.9],
      ].map(([x, d]) => (
        <g key={x} transform={`translate(${x} 95)`}>
          <ellipse rx="5" ry="1.4" fill="none" stroke="#b5c3d4" strokeWidth=".8" className="idle tv-ripple" style={{ animationDelay: `-${d}s` }} />
        </g>
      ))}

      <Figure color={G} head={[72, 58]} r={5.6} d="M72 64.5V78 M72 78L68 91 M72 78L76 91 M72 67L66.5 77 M72 67L79 61" />
      {/* a moment in, she leans in: her head on his shoulder, her arm around him */}
      <Around x={88} y={91} className="idle tv-lean" style={at(2.5, { '--to': '-7deg' })}>
        <Figure color={P} head={[88, 62]} r={5.2} d="M88 68.5V80.5 M88 80.5L84.6 91 M88 80.5L91.4 91 M88 70.5L93.5 79.5 M88 70.5L77 76" />
      </Around>
      <Around x={80} y={61} className="idle tv-rock" style={vars({ '--t': '4.5s' })}>
        <path d="M80 36V62 q0 3.5 -3 3.5" stroke="#8a807b" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        <path d="M49 45 Q80 13 111 45 Q103.25 40 95.5 45 Q87.75 40 80 45 Q72.25 40 64.5 45 Q56.75 40 49 45Z" fill="#f4c6cf" />
        <path d="M64.5 45 Q70.5 33 80 29.2 M95.5 45 Q89.5 33 80 29.2" stroke="#eaaab7" strokeWidth=".9" fill="none" />
        <path d="M80 29.5V25" stroke="#8a807b" strokeWidth="1.6" strokeLinecap="round" />
      </Around>
      <Heart x={80} y={52} s={5.5} size={6} />
      <Heart x={80} y={52} s={10} size={6} />
    </Scene>
  )
}

/* ---- looking up at the stars, from behind ---------------------------------------------- */

const STARS: [number, number, number][] = [
  [42, 26, 1.1],
  [50, 44, 0.8],
  [60, 21, 1.2],
  [72, 34, 0.9],
  [88, 22, 1.0],
  [98, 42, 0.8],
  [122, 54, 1.1],
  [40, 60, 0.7],
  [112, 62, 0.8],
]

function Stars() {
  const id = useUid()
  return (
    <Scene view="34 17 92 87" label="The two of us looking up at the stars">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b6294" />
          <stop offset="0.85" stopColor="#9290bf" />
        </linearGradient>
      </defs>
      <rect width="160" height="104" fill={`url(#${id}-sky)`} />
      {STARS.map(([x, y, r], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill="#fff"
          className="idle tv-twinkle"
          style={vars({
            '--t': `${2.6 + (i % 4) * 0.7}s`,
            animationDelay: `-${i * 0.9}s`,
          })}
        />
      ))}
      <path d="M110 24a10 10 0 1 0 9 15 8 8 0 0 1 -9 -15z" fill="#fff6df" />
      {/* two shooting stars, a few seconds apart */}
      {[3, 9.5].map((s) => (
        <line key={s} x1="44" y1="26" x2="53" y2="29.2" stroke="#fff" strokeWidth="1" strokeLinecap="round" className="idle tv-shoot-once" style={at(s)} />
      ))}
      <path d="M0 86 Q50 70 100 78 T160 80 V104 H0Z" fill="#6a6f9d" />

      {/* sitting side by side, his arm around her; a moment in, she rests her head on him */}
      <Figure color={G_NIGHT} head={[72, 65]} r={5.6} d="M72 71.5V92 M72 76Q80 73.5 88.2 77.6" />
      <Around x={87} y={92} className="idle tv-lean" style={at(1.5, { '--to': '-8deg' })}>
        <Figure color={P_NIGHT} head={[86.5, 69]} r={5.2} d="M87 75V93" />
      </Around>
      <path d="M0 94 Q80 80 160 96 V104 H0Z" fill="#555b8a" />
      <Heart x={79} y={60} s={6} size={6} color="#f6c2cf" />
      <Heart x={79} y={60} s={10.5} size={6} color="#f6c2cf" />
    </Scene>
  )
}

/* ---- hot cocoa under a blanket ---------------------------------------------------------- */

/** A mug held at (x, y) (its top-left), with a wisp of steam; `flip` puts the handle on the left. */
function Mug({ x, y, flip, delay }: { x: number; y: number; flip: boolean; delay: number }) {
  const handle = flip ? `M${x} ${y + 1.8}q-2.2 0 -2.2 1.6t2.2 1.6` : `M${x + 6.5} ${y + 1.8}q2.2 0 2.2 1.6t-2.2 1.6`
  return (
    <g>
      <rect x={x} y={y} width="6.5" height="6.2" rx="1.6" fill="#fffaf6" />
      <path d={handle} stroke="#fffaf6" strokeWidth="1.1" fill="none" />
      <path
        d={`M${x + 3.2} ${y - 1.5} q-1.6 -2.4 0 -4.8 q1.6 -2.4 0 -4.8`}
        stroke="#fff"
        strokeWidth="1.1"
        strokeLinecap="round"
        fill="none"
        className="idle tv-steam"
        style={{ animationDelay: `-${delay}s` }}
      />
    </g>
  )
}

function Cocoa() {
  const id = useUid()
  return (
    <Scene view="32 22 96 82" label="The two of us on the sofa under a blanket with hot drinks">
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f9e6dc" />
          <stop offset="1" stopColor="#f4d8cc" />
        </linearGradient>
      </defs>
      <rect width="160" height="104" fill={`url(#${id}-wall)`} />
      {/* a little heart picture on the wall */}
      <rect x="99" y="28" width="14" height="12" rx="2" fill="#fffaf6" stroke="#e7c9b9" strokeWidth="1.2" />
      <path d={heartPath(6)} transform="translate(106 34.3)" fill="#eaa3b3" />
      <rect y="91" width="160" height="13" fill="#ecd3c3" />

      {/* the sofa */}
      <rect x="36" y="52" width="88" height="30" rx="11" fill="#e9bba9" />
      <rect x="27" y="64" width="15" height="26" rx="7" fill="#e3ad99" />
      <rect x="118" y="64" width="15" height="26" rx="7" fill="#e3ad99" />
      <rect x="36" y="76" width="88" height="14" rx="6" fill="#e3ad99" />
      <rect x="40" y="89" width="5" height="4" rx="1.5" fill="#c99682" />
      <rect x="115" y="89" width="5" height="4" rx="1.5" fill="#c99682" />

      <Figure color={G} head={[67, 52]} r={5.6} d="M67 58.5V80 M67 61.5L71 66.5" />
      <Mug x={70.5} y={62.5} flip={false} delay={0} />
      {/* a moment in, she snuggles in towards him */}
      <Around x={92} y={80} className="idle tv-lean" style={at(2, { '--to': '-10deg' })}>
        <Figure color={P} head={[92, 55.5]} r={5.2} d="M92 62V81 M92 64.5L88 69" />
        <Mug x={82.5} y={65} flip delay={1.6} />
      </Around>
      {/* the blanket over our laps */}
      <path d="M50 80 Q56 74.5 66 76.5 Q74 72.5 80 76 Q86 73.5 94 76.5 Q104 74.5 110 80 L112 89.5 Q80 94 48 89.5Z" fill="#fbeff1" />
      <path d="M57 77 Q58.5 84 56 90.8 M70 75 Q71 84 69.5 92 M84 75.5 Q85 84 84 92.2 M98 76 Q99 84 100 91.5" stroke="#f1cdd6" strokeWidth="2" fill="none" />
      <Heart x={80} y={50} s={5} size={6} />
      <Heart x={80} y={50} s={9.5} size={6} />
    </Scene>
  )
}
