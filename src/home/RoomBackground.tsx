import { memo } from 'react'
import { C, useUid } from './art/kit'
import { HOME_OBJECTS, boxOf } from './objects'
import { ROOM, type Stage } from './stage'

// The room itself: the wall (with a faint dotted wallpaper and a soft glow round the window),
// the skirting board and the wooden floor. The wall and floor run on past the
// room's edges so they always fill the screen, whatever its shape.

export const RoomBackground = memo(function RoomBackground({ stage }: { stage: Stage }) {
  const id = useUid()
  const { layout, k, ox, oy, vw, vh } = stage
  const floor = ROOM[layout].floor

  // The visible area, in room units, plus a margin so gentle zooms never show an edge.
  const x0 = -ox / k
  const y0 = -oy / k
  const w = vw / k
  const h = vh / k
  const pad = Math.max(w, h) * 0.25
  const L = x0 - pad
  const T = y0 - pad
  const R = x0 + w + pad
  const B = y0 + h + pad

  const win = HOME_OBJECTS.find((o) => o.id === 'window')
  const wb = win && boxOf(win, layout)

  // Floorboards: seams further apart as they come towards us, with staggered joints.
  const seams: number[] = []
  for (let d = 20, step = 24; floor + d < B; d += step, step *= 1.2) seams.push(floor + d)
  const rows = [floor, ...seams]
  const joints: string[] = []
  rows.forEach((top, i) => {
    const bottom = rows[i + 1] ?? B
    const gap = 170 + i * 30
    const start = L + ((i * 97) % gap)
    for (let x = start; x < R; x += gap) joints.push(`M${x.toFixed(1)} ${top.toFixed(1)}V${bottom.toFixed(1)}`)
  })

  return (
    <svg
      className="absolute inset-0"
      width={vw}
      height={vh}
      viewBox={`${x0} ${y0} ${w} ${h}`}
      preserveAspectRatio="none"
      style={{ overflow: 'visible' }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-wall`} gradientUnits="userSpaceOnUse" x1="0" y1={T} x2="0" y2={floor}>
          <stop offset="0" stopColor={C.wall} />
          <stop offset="0.6" stopColor={C.wall} />
          <stop offset="1" stopColor={C.wallLow} />
        </linearGradient>
        <linearGradient id={`${id}-floor`} gradientUnits="userSpaceOnUse" x1="0" y1={floor} x2="0" y2={Math.min(B, floor + 420)}>
          <stop offset="0" stopColor={C.floorLow} />
          <stop offset="0.25" stopColor={C.floor} />
          <stop offset="1" stopColor="#f2e2d2" />
        </linearGradient>
        <pattern id={`${id}-dots`} width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="1.3" fill={C.wallDot} />
          <circle cx="21" cy="21" r="1.3" fill={C.wallDot} />
        </pattern>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#fff8ef" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff8ef" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* wall */}
      <rect x={L} y={T} width={R - L} height={floor - T} fill={`url(#${id}-wall)`} />
      <rect x={L} y={T} width={R - L} height={floor - T} fill={`url(#${id}-dots)`} opacity=".6" />
      {wb && <ellipse cx={wb.x + wb.w / 2} cy={wb.y + wb.h * 0.5} rx={wb.w * 0.85} ry={wb.h * 0.75} fill={`url(#${id}-glow)`} />}

      {/* floor */}
      <rect x={L} y={floor} width={R - L} height={B - floor} fill={`url(#${id}-floor)`} />
      <path d={seams.map((y) => `M${L} ${y.toFixed(1)}H${R}`).join('')} stroke={C.plank} strokeWidth="1.1" opacity=".75" />
      <path d={joints.join('')} stroke={C.plank} strokeWidth="1" opacity=".55" />

      {/* skirting board, with a soft shadow on the floor */}
      <rect x={L} y={floor} width={R - L} height="7" fill={`rgb(${C.shadow} / .07)`} />
      <rect x={L} y={floor - 13} width={R - L} height="13" fill={C.trim} />
      <rect x={L} y={floor - 13} width={R - L} height="1.6" fill={C.trimShade} />

    </svg>
  )
})
