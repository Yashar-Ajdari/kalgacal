import { C, Svg, heartPath, sans, serif, useNow, useUid } from './kit'
import type { ArtProps } from '../objects'

// A paper calendar hanging from a nail, showing today's date. One day it'll open our special
// dates (days together, anniversaries, memories); for now it swings gently on its nail when
// touched (or hovered on a laptop).

const W = 130
const H = 176

export function Calendar({ taps }: ArtProps) {
  const now = useNow()
  const id = useUid()
  const month = now.toLocaleDateString('en-GB', { month: 'long' })
  const weekday = now.toLocaleDateString('en-GB', { weekday: 'long' })
  const day = now.getDate()

  return (
    <>
      <Svg W={W} H={H}>
        <circle cx="65" cy="7" r="3.4" fill={C.brassDeep} />
        <circle cx="64.2" cy="6.2" r="1.3" fill="#fff" opacity=".5" />
      </Svg>
      <div key={taps} className={`hang absolute inset-0 ${taps ? 'nudge-swing' : ''}`} style={{ transformOrigin: '50% 4%' }}>
        <Svg W={W} H={H}>
          <defs>
            <linearGradient id={`${id}-band`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#efb5c4" />
              <stop offset="1" stopColor={C.pink} />
            </linearGradient>
          </defs>
          {/* string */}
          <path d="M65 7 L30 30 M65 7 L100 30" stroke={C.inkSoft} strokeOpacity=".45" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          {/* soft shadow on the wall, then the pages */}
          <rect x="10" y="31" width="118" height="143" rx="12" fill={`rgb(${C.shadow} / .09)`} />
          <rect x="7.5" y="29.5" width="116" height="143" rx="11" fill="#efe5dc" />
          <rect x="6" y="26" width="118" height="143" rx="11" fill={C.paper} />
          {/* the month band */}
          <path d="M6 37a11 11 0 0 1 11-11h96a11 11 0 0 1 11 11v26H6z" fill={`url(#${id}-band)`} />
          <text x="65" y="50.5" textAnchor="middle" fontSize="14" fill="#fff" style={serif}>
            {month}
          </text>
          {/* the rings it hangs by */}
          {[34, 96].map((x) => (
            <rect key={x} x={x - 2.6} y="20" width="5.2" height="13" rx="2.6" fill={C.brass} />
          ))}
          <text x="65" y="122" textAnchor="middle" fontSize="54" fill={C.ink} style={serif}>
            {day}
          </text>
          <text x="65" y="148" textAnchor="middle" fontSize="10.5" fill={C.inkSoft} letterSpacing=".4" style={sans}>
            {weekday}
          </text>
          {/* a little crescent and heart in the corners */}
          <path d="M22 158.5a6 6 0 1 1-7.2-7.6 4.6 4.6 0 0 0 7.2 7.6z" fill={C.green} opacity=".8" />
          <path d={heartPath(10)} transform="translate(108 155)" fill={C.pink} opacity=".85" />
        </Svg>
      </div>
    </>
  )
}
