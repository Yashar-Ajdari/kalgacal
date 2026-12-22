import { At, C, Svg, heartPath, useUid } from './kit'
import type { ArtProps } from '../objects'

// Mariam's black cap (inspiration/her cap pic 1 frontside.png), seen straight on and drawn
// symmetrical so it reads as a cap: a soft six-panel crown with "You can just ship things."
// stitched on the front in off-white, a seam down the middle, two stitched eyelets, a stitched
// band round the bottom, rows of stitching on the peak and the round silver sticker still on
// it. No logo on the front (the real one has none).
// It hangs by its strap from a brass hook under the shelf, sways softly like the book, swings
// when touched and lets a little pink heart float up.
// The words are stitched on exactly as they are on the cap: never change them.

const W = 100
const H = 106
export const CAP_RATIO = H / W
/** Where the hook's shaft is, as a share of the cap's box. */
export const CAP_HOOK_X = 0.482

type Pt = readonly [number, number]
type Seg = readonly [Pt, Pt, Pt]

/** Over the top of the crown, bottom left to bottom right, then back along where the peak joins. */
const CROWN = 'M9 71C8.4 58 10.2 45 15.6 35 22.4 23 35 17.5 50 17.5S77.6 23 84.4 35C89.8 45 91.6 58 91 71Q50 77.5 9 71z'
/** Where the peak is stitched onto the crown (it dips a little: we see it from just above). */
const JOIN = 'M9 71Q50 77.5 91 71'

/** The peak's edge, from its right corner round the front to its left corner. */
const EDGE_FROM: Pt = [91, 71]
const EDGE: Seg[] = [
  [[93.4, 74.6], [94.9, 81.5], [94.9, 88]],
  [[94.9, 96.6], [75.5, 102.6], [50, 102.6]],
  [[24.5, 102.6], [5.1, 96.6], [5.1, 88]],
  [[5.1, 81.5], [6.6, 74.6], [9, 71]],
]
const draw = (from: Pt, segs: readonly Seg[]) => `M${from.join(' ')}` + segs.map((s) => `C${s.map((p) => p.map((n) => +n.toFixed(2)).join(' ')).join(' ')}`).join('')
const EDGE_PATH = draw(EDGE_FROM, EDGE)
const PEAK = `${JOIN}${EDGE_PATH.replace(/^M[^C]+/, '')}z`

/** The rows of stitching that follow the peak's edge, each a little further in. */
const ROWS = [0.92, 0.84, 0.76, 0.68, 0.6].map((f) => {
  const q: Pt = [50, 73.5]
  const s = ([x, y]: Pt): Pt => [q[0] + (x - q[0]) * f, q[1] + (y - q[1]) * f]
  return draw(s(EDGE_FROM), EDGE.map((seg) => seg.map(s) as unknown as Seg))
})

const STITCH = '#efebe3'
const TEXT_FONT = "'Inter', 'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif"

/** The two lines, each stretched to the same share of the front as on the real cap. */
function Words({ fill, dx = 0, dy = 0 }: { fill: string; dx?: number; dy?: number }) {
  return (
    <text fill={fill} fontSize="6.6" transform={`translate(${dx} ${dy})`} style={{ fontFamily: TEXT_FONT, fontWeight: 600 }}>
      <tspan x="30.5" y="55.6" textLength="39" lengthAdjust="spacingAndGlyphs">
        You can just
      </tspan>
      <tspan x="30.9" y="62.3" textLength="38.2" lengthAdjust="spacingAndGlyphs">
        ship things.
      </tspan>
    </text>
  )
}

/** The round silver sticker, drawn round 0,0 (no brand on it here, just its look). */
function Sticker({ id }: { id: string }) {
  return (
    <>
      <ellipse rx="17.8" ry="13.5" fill="#1b1a1a" />
      <ellipse rx="17.1" ry="12.9" fill={`url(#${id}-ring)`} />
      <ellipse rx="15.7" ry="11.85" fill="none" stroke="#5c5b57" strokeWidth=".4" strokeDasharray="1.3 .8" />
      <ellipse rx="14.3" ry="10.8" fill={`url(#${id}-face)`} stroke="#3f3e3c" strokeWidth=".35" />
      <g clipPath={`url(#${id}-face-clip)`}>
        <rect x="-16.2" y="-4.2" width="33" height="7.6" fill="#2a2928" />
        <path d="M-16.2 -3.1H16.8M-16.2 2.3H16.8" stroke="#cfcfcb" strokeOpacity=".5" strokeWidth=".35" />
        <path d="M-11.2 -.4H11.2" stroke="#9d9c98" strokeWidth=".9" strokeOpacity=".75" />
        <rect x="-5.8" y="-9.8" width="5.4" height="4.1" rx=".6" fill="#3a3937" />
        <rect x=".6" y="-9.6" width="5.2" height="3.8" rx=".5" fill="none" stroke="#3a3937" strokeWidth=".5" />
        <path d="M-7.3 5.7H7.3" stroke="#6b6a66" strokeWidth=".9" />
      </g>
      <path d="M-13.7 -4.9C-11.6 -9.7 -6.2 -12.1 0 -12.5" stroke="#fff" strokeOpacity=".55" strokeWidth="1" fill="none" strokeLinecap="round" />
      <ellipse cx="6.8" cy="8.3" rx="4.5" ry="1.2" fill="#fff" opacity=".18" transform="rotate(-14 6.8 8.3)" />
    </>
  )
}

export function Cap({ taps }: ArtProps) {
  const id = useUid()
  const u = (s: string) => `url(#${id}-${s})`
  return (
    <>
      <Svg W={W} H={H}>
        {/* the brass hook, screwed into the underside of the shelf */}
        <rect x="44.2" y="0" width="8" height="2.4" rx="1.2" fill={C.brassDeep} />
        <path d="M48.2 2v5.8a1.8 1.8 0 0 0 3.6 0v-1.2" stroke={C.brassDeep} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </Svg>
      <div className="idle sway absolute inset-0" style={{ transformOrigin: '50% 9%', ['--a' as string]: '1.3deg', ['--t' as string]: '8s', animationDelay: '-3s' }}>
        <div key={taps} className={`hang absolute inset-0 ${taps ? 'nudge-swing' : ''}`} style={{ transformOrigin: '50% 9%' }}>
          <Svg W={W} H={H}>
            <defs>
              <radialGradient id={`${id}-crown`} cx=".38" cy=".3" r=".8">
                <stop offset="0" stopColor="#46413e" />
                <stop offset=".6" stopColor="#302c2b" />
                <stop offset="1" stopColor="#232020" />
              </radialGradient>
              <linearGradient id={`${id}-band`} gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="75">
                <stop offset="0" stopColor="#000" stopOpacity="0" />
                <stop offset="1" stopColor="#000" stopOpacity=".3" />
              </linearGradient>
              <linearGradient id={`${id}-peak`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#211e1e" />
                <stop offset=".22" stopColor="#2e2a29" />
                <stop offset=".5" stopColor="#383332" />
                <stop offset=".78" stopColor="#2e2a29" />
                <stop offset="1" stopColor="#211e1e" />
              </linearGradient>
              <linearGradient id={`${id}-seam`} gradientUnits="userSpaceOnUse" x1="0" y1="18" x2="0" y2="47">
                <stop offset="0" stopColor="#141212" stopOpacity=".75" />
                <stop offset=".75" stopColor="#141212" stopOpacity=".5" />
                <stop offset="1" stopColor="#141212" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${id}-under`} gradientUnits="userSpaceOnUse" x1="0" y1="72" x2="0" y2="85">
                <stop offset="0" stopColor="#000" stopOpacity=".4" />
                <stop offset="1" stopColor="#000" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#cfcfcb" />
                <stop offset=".35" stopColor="#f3f3f0" />
                <stop offset=".7" stopColor="#a4a39f" />
                <stop offset="1" stopColor="#d3d3cf" />
              </linearGradient>
              <linearGradient id={`${id}-face`} x1="0" y1="0" x2=".3" y2="1">
                <stop offset="0" stopColor="#ececea" />
                <stop offset=".6" stopColor="#c9c8c4" />
                <stop offset="1" stopColor="#dcdbd7" />
              </linearGradient>
              <clipPath id={`${id}-face-clip`}>
                <ellipse rx="14.3" ry="10.8" />
              </clipPath>
              <clipPath id={`${id}-peak-clip`}>
                <path d={PEAK} />
              </clipPath>
            </defs>

            {/* its soft shadow on the wall */}
            <g transform="translate(1.4 2.4)" fill={`rgb(${C.shadow})`} opacity=".13">
              <path d={CROWN} />
              <path d={PEAK} />
            </g>

            {/* the strap it hangs by, over the hook's curl and down behind the crown, with its
                little metal slide */}
            <path d="M43.6 19.6C44.4 14.4 47.2 10.4 50 10.4S55.6 14.4 56.4 19.6" stroke="#2a2626" strokeWidth="2.4" fill="none" />
            <path d="M44.9 16.6C45.9 13.2 47.9 11 50 11" stroke="#fff" strokeOpacity=".1" strokeWidth=".45" fill="none" />
            <g transform="rotate(58 54.65 13.65)">
              <rect x="53" y="12.5" width="3.3" height="2.3" rx=".5" fill="#cfccc6" stroke="#8c8984" strokeWidth=".3" />
            </g>

            {/* the crown */}
            <path d={CROWN} fill={u('crown')} />
            <path d={CROWN} fill={u('band')} />
            {/* seams: down the middle, and either side where the front panels meet the side ones */}
            <path d="M50 19V47" stroke={u('seam')} strokeWidth=".55" />
            <path d="M50.6 19.2V42" stroke="#fff" strokeOpacity=".06" strokeWidth=".4" strokeLinecap="round" />
            <path d="M47.2 18.1C34.5 19.7 21.6 27.6 17 44 15 51 14.3 57 14.2 64M52.8 18.1C65.5 19.7 78.4 27.6 83 44 85 51 85.7 57 85.8 64" stroke="#141212" strokeOpacity=".28" strokeWidth=".45" fill="none" strokeLinecap="round" />
            {/* the stitched eyelets */}
            {[
              [31.5, 29, -12],
              [68.5, 29, 12],
            ].map(([x, y, a]) => (
              <g key={x} transform={`rotate(${a} ${x} ${y})`}>
                <ellipse cx={x} cy={y} rx="1.5" ry="1.05" fill="#3d3836" />
                <ellipse cx={x} cy={y} rx="1.5" ry="1.05" fill="none" stroke="#5e5855" strokeWidth=".35" strokeDasharray=".5 .35" />
                <ellipse cx={x} cy={y + 0.1} rx=".72" ry=".48" fill="#0f0e0e" />
              </g>
            ))}
            {/* the stitched band round the bottom of the crown */}
            <path d="M10.5 67.2Q50 73.6 89.5 67.2" stroke="#fff" strokeOpacity=".13" strokeWidth=".35" strokeDasharray=".9 .6" fill="none" />

            {/* the words, stitched on (a hair raised, so a hint of shadow under them) */}
            <g opacity=".45">
              <Words fill="#000" dx={0.12} dy={0.28} />
            </g>
            <Words fill={STITCH} />

            {/* the button on top */}
            <ellipse cx="50" cy="17.7" rx="3.3" ry="1.5" fill="#1d1a1a" />
            <ellipse cx="49.3" cy="17.2" rx="1.4" ry=".5" fill="#fff" opacity=".14" />

            {/* the peak, its rows of stitching, and its edge */}
            <path d={PEAK} fill={u('peak')} />
            <g clipPath={u('peak-clip')}>
              {ROWS.map((d, i) => (
                <path key={i} d={d} stroke="#fff" strokeOpacity=".075" strokeWidth=".35" strokeDasharray=".8 .55" fill="none" />
              ))}
            </g>
            <path d={PEAK} fill={u('under')} />
            <path d={EDGE_PATH} stroke="#5a5451" strokeOpacity=".8" strokeWidth=".6" fill="none" />
            <path d={JOIN} stroke="#121010" strokeWidth=".8" fill="none" />
            <path d={JOIN} stroke="#fff" strokeOpacity=".08" strokeWidth=".35" fill="none" transform="translate(0 .7)" />

            {/* the sticker, on the middle of the peak */}
            <g transform="translate(50 88.4) scale(.72 .64)">
              <Sticker id={id} />
            </g>
          </Svg>
        </div>
      </div>
      {/* a little pink heart when it's touched */}
      {taps > 0 && (
        <At W={W} H={H} x={66} y={4} w={16} h={16} className="pointer-events-none">
          <div key={taps} className="heart-puff absolute inset-0">
            <svg viewBox="-8 -8 16 16" className="h-full w-full" aria-hidden="true">
              <path d={heartPath(14)} fill={C.pink} />
            </svg>
          </div>
        </At>
      )}
    </>
  )
}
