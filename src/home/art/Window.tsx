import { At, C, Svg, useNow, useUid } from './kit'

// The window, with the real sky outside: soft morning, day, a pink evening, or a gentle
// lavender night with the moon and a few stars. Clouds drift by; the curtains move a little.

const W = 192
const H = 190

/** The glass, in the drawing's units (the top is a half circle). */
const GLASS = { x: 32, y: 22, w: 128, h: 138 }

type Sky = { top: string; bottom: string; cloud: string; clouds: number; sun?: string; moon?: boolean }

function skyAt(hour: number): Sky {
  if (hour >= 5 && hour < 8) return { top: '#f5d6cb', bottom: '#fcebdc', cloud: '#fff6f1', clouds: 2, sun: '#fff1d6' }
  if (hour >= 8 && hour < 17) return { top: '#cfe2ee', bottom: '#eef5f2', cloud: '#ffffff', clouds: 2, sun: '#fff7df' }
  if (hour >= 17 && hour < 20) return { top: '#f0c4cf', bottom: '#fde3d1', cloud: '#fff1ef', clouds: 2, sun: '#fff0dc' }
  return { top: '#bdb8db', bottom: '#ddd3ea', cloud: '#ece6f5', clouds: 1, moon: true }
}

const STARS = [
  [20, 18, 0],
  [62, 12, 1.4],
  [78, 32, 2.2],
  [36, 36, 0.7],
  [50, 24, 3],
]

export function Window() {
  const id = useUid()
  const sky = skyAt(useNow().getHours())
  return (
    <>
      {/* frame */}
      <Svg W={W} H={H}>
        <path d="M24 166V86a72 72 0 0 1 144 0v80z" fill={C.trim} />
        <path d="M24 166V86a72 72 0 0 1 144 0v80z" fill="none" stroke={C.trimShade} strokeWidth="1.2" />
      </Svg>

      {/* the sky outside */}
      <At W={W} H={H} {...GLASS} className="overflow-hidden" style={{ borderRadius: '9999px 9999px 0 0', background: `linear-gradient(${sky.top}, ${sky.bottom})` }}>
        {sky.sun && (
          <div
            className="absolute rounded-full"
            style={{ left: '58%', top: '20%', width: '22%', aspectRatio: '1', background: sky.sun, boxShadow: `0 0 0 6px ${sky.sun}66, 0 0 22px 10px ${sky.sun}88` }}
          />
        )}
        {sky.moon && (
          <>
            {STARS.map(([x, y, d], i) => (
              <div
                key={i}
                className="idle twinkle absolute rounded-full bg-white"
                style={{ left: `${x}%`, top: `${y}%`, width: '2.6%', aspectRatio: '1', animationDelay: `-${d}s`, ['--t' as string]: '4.2s' }}
              />
            ))}
            <svg viewBox="0 0 40 40" className="absolute left-[56%] top-[14%] w-[24%]" aria-hidden="true">
              <path d="M27 31A14 14 0 1 1 22 6a11 11 0 0 0 5 25z" fill="#fff9ec" />
            </svg>
          </>
        )}
        {Array.from({ length: sky.clouds }, (_, i) => (
          <div
            key={i}
            className="idle drift absolute inset-x-0"
            style={{ top: i ? '52%' : '30%', height: '22%', ['--t' as string]: i ? '95s' : '70s', animationDelay: i ? '-60s' : '-18s', ['--rest' as string]: i ? '62%' : '-6%' }}
          >
            <svg viewBox="0 0 60 24" className="absolute left-0 top-0 h-full" style={{ width: '46%' }} aria-hidden="true">
              <path d="M8 22h44a8 8 0 0 0 0-16 10 10 0 0 0-18-3 9 9 0 0 0-16 6 7 7 0 0 0-10 13z" fill={sky.cloud} opacity=".95" />
            </svg>
          </div>
        ))}
        {/* soft reflection on the glass */}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgb(255 255 255 / .35), rgb(255 255 255 / 0) 45%)' }} />
      </At>

      {/* the bars, the inner edge and the sill */}
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${id}-sill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.trim} />
            <stop offset="1" stopColor={C.trimShade} />
          </linearGradient>
        </defs>
        <path d="M32 160V86a64 64 0 0 1 128 0v74" fill="none" stroke={C.trimShade} strokeWidth="2" />
        <rect x="94" y="22" width="4" height="138" fill={C.trim} />
        <rect x="32" y="98" width="128" height="4" fill={C.trim} />
        <rect x="16" y="160" width="160" height="10" rx="3" fill={`url(#${id}-sill)`} />
        <rect x="22" y="170" width="148" height="5" rx="2.5" fill={`rgb(${C.shadow} / .08)`} />
      </Svg>

      {/* curtains, on a little wooden rod */}
      <div className="idle sway absolute inset-0" style={{ transformOrigin: '12% 3%', ['--a' as string]: '0.7deg', ['--t' as string]: '8s' }}>
        <Svg W={W} H={H}>
          <Curtain side="left" />
        </Svg>
      </div>
      <div className="idle sway absolute inset-0" style={{ transformOrigin: '88% 3%', ['--a' as string]: '0.7deg', ['--t' as string]: '9s', animationDelay: '-3s' }}>
        <Svg W={W} H={H}>
          <Curtain side="right" />
        </Svg>
      </div>
      <Svg W={W} H={H}>
        <rect x="4" y="3" width="184" height="5" rx="2.5" fill={C.woodDeep} />
        <circle cx="5" cy="5.5" r="4.5" fill={C.woodDark} />
        <circle cx="187" cy="5.5" r="4.5" fill={C.woodDark} />
      </Svg>
    </>
  )
}

function Curtain({ side }: { side: 'left' | 'right' }) {
  // drawn for the left, mirrored for the right
  const flip = side === 'right' ? `translate(${W} 0) scale(-1 1)` : undefined
  return (
    <g transform={flip}>
      <path d="M8 6h40c-3 30-8 70-18 112 6 22 8 46 12 68H6c-2-28 1-52 8-68C9 80 7 40 8 6z" fill={C.sage} />
      <path d="M20 8c2 34 2 72 2 110-3 20-4 44-4 68" stroke={C.sageDeep} strokeWidth="2.2" fill="none" strokeLinecap="round" opacity=".8" />
      <path d="M34 8c-2 34-5 72-10 110 2 22 6 46 8 68" stroke="#e6f0e4" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* tie-back */}
      <path d="M11 114c8 4 16 4 22 0" stroke={C.pink} strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  )
}
