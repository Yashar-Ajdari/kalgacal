import { useEffect, useId, useState, type CSSProperties, type ReactNode } from 'react'

// Small shared pieces for drawing the room: the colours, and a few helpers.

/** The room's colours: warm, light and soft. Pink is Mariam's, green is Yashar's. */
export const C = {
  wall: '#f8eee8',
  wallLow: '#f4e5dd',
  wallDot: '#ecd8ce',
  trim: '#fffaf6',
  trimShade: '#efe0d6',
  floor: '#efdcc9',
  floorLow: '#e8d0ba',
  plank: '#e3c8b0',
  wood: '#e4c6a4',
  woodLight: '#efd7bb',
  woodDeep: '#d2ad88',
  woodDark: '#bb9470',
  pink: '#e9a6b8',
  pinkDeep: '#d7849b',
  pinkSoft: '#f8e3e9',
  blush: '#f3d2da',
  rose: '#e6a9b8',
  green: '#9dc3a0',
  greenDeep: '#6fa076',
  greenSoft: '#e3efe4',
  sage: '#d5e6d3',
  sageDeep: '#bcd6bb',
  leaf: '#94c09a',
  leafDeep: '#79ab81',
  leafLight: '#b4d6b6',
  clay: '#ebbfa9',
  clayDeep: '#dfaa92',
  paper: '#fffdfa',
  cream: '#fbf3ea',
  ink: '#4a4340',
  inkSoft: '#8a807b',
  brass: '#e2c38d',
  brassDeep: '#cfa96c',
  shadow: '120 90 80',
} as const

export const serif: CSSProperties = { fontFamily: 'var(--font-serif)', fontWeight: 500 }
export const sans: CSSProperties = { fontFamily: 'var(--font-sans)', fontWeight: 600 }
export const script: CSSProperties = { fontFamily: 'var(--font-script)', fontWeight: 400 }

/** A unique id for gradients inside one drawing (each object can appear more than once). */
export const useUid = () => useId().replace(/[^a-zA-Z0-9-]/g, '')

/** The heart shape used everywhere, centred on 0,0 and about `s` wide. */
export const heartPath = (s: number) => {
  const k = s / 24
  const f = (x: number, y: number) => `${((x - 12) * k).toFixed(2)} ${((y - 12.75) * k).toFixed(2)}`
  return (
    `M${f(12, 21)}C${f(12, 21)} ${f(4.5, 16.4)} ${f(2.4, 11.8)}C${f(0.9, 8.4)} ${f(3, 4.5)} ${f(6.7, 4.5)}` +
    `C${f(8.8, 4.5)} ${f(10.3, 5.7)} ${f(11, 6.9)}C${f(11.7, 5.7)} ${f(13.2, 4.5)} ${f(15.3, 4.5)}` +
    `C${f(19, 4.5)} ${f(21.1, 8.4)} ${f(19.6, 11.8)}C${f(19.5, 16.4)} ${f(12, 21)} ${f(12, 21)}Z`
  )
}

/**
 * Places a piece of a drawing inside its object's box, using the drawing's own units
 * (W × H is the drawing's size). Handy for the parts that move on their own.
 */
export function At({
  W,
  H,
  x,
  y,
  w,
  h,
  className = '',
  style,
  children,
}: {
  W: number
  H: number
  x: number
  y: number
  w: number
  h: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <div
      className={`absolute ${className}`}
      style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`, ...style }}
    >
      {children}
    </div>
  )
}

/** An <svg> that fills its box, drawn in its own W × H units. */
export function Svg({ W, H, children, className = '' }: { W: number; H: number; children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`absolute inset-0 h-full w-full overflow-visible ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

/** A soft round shadow (no blur filter, so it costs nothing to draw). */
export function SoftShadow({ cx, cy, rx, ry, opacity = 0.16 }: { cx: number; cy: number; rx: number; ry: number; opacity?: number }) {
  const id = useUid()
  return (
    <>
      <defs>
        <radialGradient id={`${id}-sh`}>
          <stop offset="0" stopColor={`rgb(${C.shadow})`} stopOpacity={opacity} />
          <stop offset="0.6" stopColor={`rgb(${C.shadow})`} stopOpacity={opacity * 0.55} />
          <stop offset="1" stopColor={`rgb(${C.shadow})`} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id}-sh)`} />
    </>
  )
}

/** The time now, refreshed every minute (for the calendar and the sky outside). */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setNow(new Date())
    const id = window.setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return now
}
