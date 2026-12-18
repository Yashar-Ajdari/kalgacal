import { C, Svg } from './kit'
import type { ArtProps } from '../objects'

// A string of tiny fairy lights pinned across the top of the wall, softly twinkling.
// It stretches to whatever width the room gives it (the box is in room units).
//
// Two tiny white notes hang from it, side by side between two bulbs. From the room they're
// just little white specks; tap the lights (or pinch to zoom in) and they can be read.
// "georgeous" is spelled that way ON PURPOSE (an inside joke): never correct it.

const COLORS = ['#f3a6b9', '#ffe2b0', '#a3d2a7']

/** The notes, in room units: how wide, how far below the string they hang, and their tilt. */
export const NOTES = [
  { text: 'georgeous', w: 9.6, h: 4.4, dx: -5.3, drop: 1.5, tilt: -5, t: '6.5s', delay: '0s' },
  { text: 'butt ahh', w: 8.2, h: 4.4, dx: 4.7, drop: 3.1, tilt: 6, t: '7.6s', delay: '-2.4s' },
] as const

/** Where everything goes along the string, for a garland w × h room units big. */
export function garlandGeometry(w: number, h: number) {
  const nail = 6
  const sag = Math.min(h - 26, 24)
  const sags = Math.max(2, Math.round(w / 280))
  const span = (w - nail * 2) / sags

  const curves: string[] = []
  const bulbs: { x: number; y: number; i: number }[] = []
  for (let s = 0; s < sags; s++) {
    const x0 = nail + s * span
    const x1 = x0 + span
    const cx = (x0 + x1) / 2
    curves.push(`M${x0} ${nail}Q${cx} ${nail + sag * 2} ${x1} ${nail}`)
    for (const t of [0.18, 0.39, 0.61, 0.82]) {
      // a point on the curve
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1
      const y = (1 - t) * (1 - t) * nail + 2 * (1 - t) * t * (nail + sag * 2) + t * t * nail
      bulbs.push({ x, y, i: bulbs.length })
    }
  }

  // the notes hang at the bottom of one of the dips (left of the middle), between two bulbs
  const dip = Math.max(0, Math.floor(sags / 2) - 1)
  const spot = { x: nail + (dip + 0.5) * span, y: nail + sag }
  return { nail, curves, bulbs, spot }
}

export function Garland({ w, h, closeUp = false }: ArtProps & { closeUp?: boolean }) {
  const { nail, curves, bulbs, spot } = garlandGeometry(w, h)
  // up close the string and stems are drawn finer, so they don't look like rope
  const line = closeUp ? 0.26 : 1.1
  const stem = closeUp ? 0.5 : 1.6

  return (
    <>
      <Svg W={w} H={h}>
        {curves.map((d, i) => (
          <path key={i} d={d} stroke={C.inkSoft} strokeOpacity=".35" strokeWidth={line} fill="none" />
        ))}
        {/* a wide invisible band along the string: the part you can tap */}
        {!closeUp &&
          curves.map((d, i) => (
            <path key={`hit${i}`} d={d} stroke="transparent" strokeWidth="30" fill="none" style={{ pointerEvents: 'stroke' }} />
          ))}
        {[nail, w - nail].map((x) => (
          <circle key={x} cx={x} cy={nail} r="2.4" fill={C.brassDeep} />
        ))}
        {bulbs.map((b) =>
          closeUp ? (
            // up close: a little wire down to a socket on top of the bulb
            <g key={b.i}>
              <path d={`M${b.x} ${b.y}v6`} stroke={C.inkSoft} strokeOpacity=".45" strokeWidth={stem} />
              <rect x={b.x - 1.15} y={b.y + 5.6} width="2.3" height="3.4" rx=".6" fill="#cdbfb6" />
            </g>
          ) : (
            <path key={b.i} d={`M${b.x} ${b.y}v3`} stroke={C.inkSoft} strokeOpacity=".45" strokeWidth={stem} />
          ),
        )}
      </Svg>
      {bulbs.map((b) => {
        const color = COLORS[b.i % COLORS.length]
        const size = 20 // room units, glow included
        return (
          <div
            key={b.i}
            className="idle twinkle pointer-events-none absolute"
            style={{
              left: `${((b.x - size / 2) / w) * 100}%`,
              top: `${((b.y + 2) / h) * 100}%`,
              width: `${(size / w) * 100}%`,
              aspectRatio: '1',
              ['--t' as string]: `${3.6 + ((b.i * 7) % 5) * 0.55}s`,
              animationDelay: `-${(b.i * 1.37) % 4}s`,
              background: `radial-gradient(closest-side, ${color} 0 32%, ${color}99 40%, ${color}00 100%)`,
            }}
          />
        )
      })}
      {NOTES.map((n) => {
        const boxH = n.drop + n.h + 1
        const r = n.h * 0.1 // corner
        const f = n.h * 0.22 // folded corner
        const top = n.drop
        return (
          // each note sways from where its thread is tied to the string
          <div
            key={n.text}
            className="idle sway pointer-events-none absolute"
            style={{
              left: `${((spot.x + n.dx - n.w / 2) / w) * 100}%`,
              top: `${((spot.y - 0.3) / h) * 100}%`,
              width: `${(n.w / w) * 100}%`,
              height: `${(boxH / h) * 100}%`,
              transformOrigin: '50% 0',
              ['--a' as string]: '2.5deg',
              ['--t' as string]: n.t,
              animationDelay: n.delay,
            }}
          >
            <svg viewBox={`0 0 ${n.w} ${boxH}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <g transform={`rotate(${n.tilt} ${n.w / 2} 0)`}>
                <path d={`M${n.w / 2} 0V${top + 0.7}`} stroke={C.inkSoft} strokeOpacity=".45" strokeWidth={closeUp ? 0.14 : 0.25} />
                {/* paper, with a soft shadow and a little folded corner */}
                <rect x=".2" y={top + 0.28} width={n.w} height={n.h} rx={r} fill={`rgb(${C.shadow} / .1)`} />
                <path d={`M${r} ${top}H${n.w - f}L${n.w} ${top + f}V${top + n.h - r}a${r} ${r} 0 0 1-${r} ${r}H${r}a${r} ${r} 0 0 1-${r}-${r}V${top + r}a${r} ${r} 0 0 1 ${r}-${r}z`} fill="#fffefc" />
                <path d={`M${n.w - f} ${top}v${f}H${n.w}z`} fill="#efe6e0" />
                <circle cx={n.w / 2} cy={top + 0.6} r=".24" fill="none" stroke={C.inkSoft} strokeOpacity=".45" strokeWidth=".12" />
                <text
                  x={n.w / 2}
                  y={top + n.h * 0.74}
                  textAnchor="middle"
                  fontSize="1.95"
                  fill="#857a75"
                  style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontWeight: 450 }}
                >
                  {n.text}
                </text>
              </g>
            </svg>
          </div>
        )
      })}
    </>
  )
}
