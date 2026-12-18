import type { Ref } from 'react'
import { heartPath } from '../../home/art/kit'
import type { Pt } from './heart'

// Our front door, for the end of the "Welcome home" animation: a soft arched door in a
// cream frame, a lantern either side, two round little bushes in pots, a step and a doormat.
// The glowing heart hangs on it from a ribbon.
//
// Everything is drawn in screen pixels as the door scene looks once the camera has pulled
// back (WelcomeHeart moves it from there). The door panel is drawn separately from the rest
// so it can swing open, and the warm light behind it is waiting in the doorway.

/** Colours of the light inside, as "r g b": the bright middle, and the soft pink edges. */
export const LIGHT = { core: '255 243 239', edge: '246 192 206', wash: '252 234 235' }

const WALL_TOP = '#f6e8e2'
const WALL_LOW = '#f1ddd4'
const TRIM = '#fffaf6'
const TRIM_SHADE = '#ecdcd1'
const DOOR = '#f4e5d4'
const DOOR_LOW = '#ecd9c4'
const DOOR_INSET = '#ead6c0'
const BRASS = '#dfbd85'
const GROUND = '#eaddd2'
const PATH = '#f2e8df'

export function layoutDoor(w: number, h: number) {
  const portrait = w < h
  const dw = Math.min(w * 0.56, h * 0.26, 280) // door width
  const dh = dw * 2.05 // door height, arch included
  const cx = w / 2
  const bottom = h * (portrait ? 0.75 : 0.79)
  const top = bottom - dh
  const left = cx - dw / 2
  const right = cx + dw / 2
  const r = dw / 2
  const trim = dw * 0.085
  const stepH = dw * 0.07
  const arch = (l: number, rt: number, t: number, b: number) => {
    const rr = (rt - l) / 2
    return `M${l} ${b}V${t + rr}A${rr} ${rr} 0 0 1 ${rt} ${t + rr}V${b}Z`
  }
  return {
    w,
    h,
    dw,
    dh,
    cx,
    top,
    bottom,
    left,
    right,
    r,
    trim,
    stepH,
    ground: bottom + stepH,
    /** the doorway (and the door, which fills it exactly) */
    opening: arch(left, right, top, bottom),
    frame: arch(left - trim, right + trim, top - trim, bottom),
    /** the middle of the doorway: where the light comes from and where we drift through */
    centre: { x: cx, y: top + dh * 0.56 } as Pt,
    /** the door swings on its left edge */
    hinge: { x: left, y: top + dh / 2 } as Pt,
    /** how wide the heart is on the door, where the tops of its letters reach, and its hook */
    heartWidth: dw * 0.64,
    heartTop: top + dh * 0.165,
    hook: { x: cx, y: top + dh * 0.08 } as Pt,
    knob: { x: right - dw * 0.13, y: top + dh * 0.58 } as Pt,
    side: portrait ? 0.22 : 0.34, // how far out the lanterns and bushes sit, in door widths
  }
}

export type DoorLayout = ReturnType<typeof layoutDoor>

/** The wall, ground, frame, lanterns, bushes, step and doormat, and the light in the doorway. */
export function DoorBackdrop({ d, id }: { d: DoorLayout; id: string }) {
  const { w, h, dw, dh, cx, top, bottom, left, right, ground } = d
  const ext = Math.max(w, h) * 0.3 // a little extra round the edges, in case the camera shows them
  const lanternY = top + dh * 0.36
  const lx = [left - dw * d.side, right + dw * d.side]
  const bx = [left - dw * (d.side - 0.02), right + dw * (d.side - 0.02)]
  const u = dw / 100 // drawing unit for the small things
  return (
    <svg className="absolute inset-0 overflow-visible" width={w} height={h} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={WALL_TOP} />
          <stop offset="1" stopColor={WALL_LOW} />
        </linearGradient>
        <radialGradient id={`${id}-inside`} gradientUnits="userSpaceOnUse" cx={cx} cy={top + dh * 0.62} r={dh * 0.7}>
          <stop offset="0" stopColor={`rgb(${LIGHT.core})`} />
          <stop offset="0.3" stopColor={`rgb(${LIGHT.core})`} />
          <stop offset="0.7" stopColor="rgb(250 218 224)" />
          <stop offset="1" stopColor={`rgb(${LIGHT.edge})`} />
        </radialGradient>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor="rgb(255 226 196)" stopOpacity=".75" />
          <stop offset="1" stopColor="rgb(255 226 196)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* wall and ground */}
      <rect x={-ext} y={-ext} width={w + ext * 2} height={ground + ext} fill={`url(#${id}-wall)`} />
      <rect x={-ext} y={ground - dw * 0.1} width={w + ext * 2} height={dw * 0.1} fill="#eedad1" />
      <rect x={-ext} y={ground} width={w + ext * 2} height={h - ground + ext} fill={GROUND} />
      <path d={`M${left - dw * 0.05} ${ground}H${right + dw * 0.05}L${cx + dw * 1.05} ${h + ext}H${cx - dw * 1.05}Z`} fill={PATH} />

      {/* lantern glows on the wall */}
      {lx.map((x) => (
        <circle key={x} cx={x} cy={lanternY} r={dw * 0.3} fill={`url(#${id}-lamp)`} />
      ))}

      {/* the frame, with a little heart at the top */}
      <path d={d.frame} fill={TRIM} />
      <path d={d.frame} fill="none" stroke={TRIM_SHADE} strokeWidth={u * 0.8} />
      <path d={heartPath(dw * 0.085)} transform={`translate(${cx} ${top - d.trim * 0.48})`} fill="#eeb3c2" />

      {/* the warm light inside, waiting behind the door */}
      <path d={d.opening} fill={`url(#${id}-inside)`} />
      <path d={d.opening} fill="none" stroke={TRIM_SHADE} strokeWidth={u * 1.2} />

      {/* step and doormat */}
      <rect x={left - dw * 0.14} y={bottom} width={dw * 1.28} height={d.stepH} rx={u * 2.5} fill="#e9d6c8" />
      <rect x={left - dw * 0.14} y={bottom} width={dw * 1.28} height={u * 1.6} rx={u} fill="#f3e6dc" />
      <rect x={cx - dw * 0.4} y={ground + u * 3} width={dw * 0.8} height={dw * 0.14} rx={u * 4} fill="#eec4cc" />
      <rect
        x={cx - dw * 0.4 + u * 3}
        y={ground + u * 6}
        width={dw * 0.8 - u * 6}
        height={dw * 0.14 - u * 6}
        rx={u * 2.5}
        fill="none"
        stroke="#fff"
        strokeOpacity=".6"
        strokeWidth={u * 0.9}
        strokeDasharray={`${u * 2.4} ${u * 2.4}`}
      />
      <path d={heartPath(dw * 0.07)} transform={`translate(${cx} ${ground + u * 3 + dw * 0.07}) scale(1 .8)`} fill="#fff" opacity=".85" />

      {/* lanterns */}
      {lx.map((x) => (
        <g key={x} transform={`translate(${x} ${lanternY}) scale(${u})`}>
          <path d="M0 -12v-6" stroke="#b9a596" strokeWidth="1.6" />
          <circle cy="-19" r="2.4" fill="#b9a596" />
          <path d="M-6 -12h12l3 4h-18z" fill="#b9a596" />
          <rect x="-6" y="-8" width="12" height="17" rx="2" fill="#fff0da" />
          <rect x="-6" y="-8" width="12" height="17" rx="2" fill="none" stroke="#c9b5a6" strokeWidth="1.4" />
          <path d="M0 -8v17" stroke="#c9b5a6" strokeWidth="1" />
          <rect x="-7" y="9" width="14" height="3" rx="1.5" fill="#b9a596" />
        </g>
      ))}

      {/* two round bushes in pots */}
      {bx.map((x) => (
        <g key={x} transform={`translate(${x} ${ground}) scale(${u})`}>
          <ellipse cx="0" cy="1" rx="15" ry="3" fill="rgb(120 90 80 / .12)" />
          <circle cx="-6" cy="-24" r="9" fill="#8fbd95" />
          <circle cx="6" cy="-25" r="9.5" fill="#86b48d" />
          <circle cx="0" cy="-31" r="10" fill="#a2cca6" />
          <circle cx="-3" cy="-34" r="3.5" fill="#fff" opacity=".18" />
          <path d="M-11 -16h22l-2.5 16h-17z" fill="#ebbfa9" />
          <rect x="-12.5" y="-18" width="25" height="4" rx="2" fill="#dfaa92" />
        </g>
      ))}
    </svg>
  )
}

/** The light falling out of the open door onto the step and the path. */
export function DoorSpill({ d, id, spillRef }: { d: DoorLayout; id: string; spillRef: Ref<SVGSVGElement> }) {
  const { w, h, dw, cx, left, right, bottom } = d
  return (
    <svg ref={spillRef} className="absolute inset-0 overflow-visible" width={w} height={h} aria-hidden="true" style={{ opacity: 0, willChange: 'opacity' }}>
      <defs>
        <linearGradient id={`${id}-spill`} gradientUnits="userSpaceOnUse" x1="0" y1={bottom} x2="0" y2={h}>
          <stop offset="0" stopColor={`rgb(${LIGHT.edge})`} stopOpacity=".7" />
          <stop offset="1" stopColor={`rgb(${LIGHT.edge})`} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`M${left + dw * 0.02} ${bottom}H${right - dw * 0.02}L${cx + dw * 0.95} ${h}H${cx - dw * 0.95}Z`} fill={`url(#${id}-spill)`} />
    </svg>
  )
}

/** The door itself (it swings open), with the brass hook and ribbon the heart hangs from. */
export function DoorPanel({ d, id, ribbonTo, ribbon }: { d: DoorLayout; id: string; ribbonTo: Pt; ribbon: string }) {
  const { w, h, dw, dh, cx, top, left, right, knob, hook } = d
  const u = dw / 100
  const inset = dw * 0.13
  const upper = (() => {
    const l = left + inset
    const r = right - inset
    const rr = (r - l) / 2
    const t = top + inset
    const b = top + dh * 0.52
    return `M${l} ${b}V${t + rr}A${rr} ${rr} 0 0 1 ${r} ${t + rr}V${b}Z`
  })()
  const lowerTop = top + dh * 0.62
  const lowerH = dh * 0.31
  const pw = (dw - inset * 2 - dw * 0.07) / 2
  return (
    <svg className="absolute inset-0 overflow-visible" width={w} height={h} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-door`} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={top + dh}>
          <stop offset="0" stopColor={DOOR} />
          <stop offset="1" stopColor={DOOR_LOW} />
        </linearGradient>
      </defs>
      <path d={d.opening} fill={`url(#${id}-door)`} />
      <path d={d.opening} fill="none" stroke="#e3cfba" strokeWidth={u * 1.2} />
      {/* panels */}
      <path d={upper} fill="#f7ebde" stroke={DOOR_INSET} strokeWidth={u * 1.3} />
      {[left + inset, cx + dw * 0.035].map((x) => (
        <g key={x}>
          <rect x={x} y={lowerTop} width={pw} height={lowerH} rx={u * 3} fill={DOOR_INSET} />
          <rect x={x + u * 1.6} y={lowerTop + u * 1.6} width={pw - u * 3.2} height={lowerH - u * 3.2} rx={u * 2} fill="#f2e2d0" />
        </g>
      ))}
      {/* knob */}
      <rect x={knob.x - u * 3} y={knob.y - u * 8} width={u * 6} height={u * 16} rx={u * 3} fill="#e8cfa4" />
      <circle cx={knob.x} cy={knob.y} r={u * 4.2} fill={BRASS} />
      <circle cx={knob.x - u * 1.3} cy={knob.y - u * 1.3} r={u * 1.4} fill="#fff" opacity=".55" />
      {/* the ribbon the heart hangs from, tied in a bow at the hook */}
      <path d={`M${hook.x} ${hook.y}L${ribbonTo.x} ${ribbonTo.y}`} stroke={ribbon} strokeWidth={u * 1.8} strokeLinecap="round" />
      <g transform={`translate(${hook.x} ${hook.y}) scale(${u})`} fill={ribbon}>
        <path d="M0 0C-4 -6 -12 -6 -11 -1S-4 3 0 0z" />
        <path d="M0 0C4 -6 12 -6 11 -1S4 3 0 0z" />
        <path d="M-1 0l-5 9 3 0.5 3-8zM1 0l5 9-3 0.5-3-8z" />
        <circle r="2.2" fill={BRASS} />
      </g>
    </svg>
  )
}
