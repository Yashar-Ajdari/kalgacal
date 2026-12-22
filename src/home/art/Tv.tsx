import { useEffect } from 'react'
import { prefetchTogether } from '../../lib/together'
import { prefetchTv } from '../../lib/tv'
import { TvScreen } from '../tv/TvScreen'
import type { ArtProps } from '../objects'
import { At, C, SoftShadow, Svg, useUid } from './kit'

// A little round retro TV on a wooden cabinet, always on, playing our little channel
// (src/home/tv/TvScreen.tsx). A tap flicks it over to the next channel.

const W = 172
const H = 234

/** The screen, in the drawing's units. */
const SCREEN = { x: 31, y: 39, w: 86, h: 82 }

export function Tv({ taps, paused }: ArtProps) {
  const id = useUid()

  // start fetching what the TV shows (which channels are on, our calendar)
  useEffect(() => {
    prefetchTv()
    prefetchTogether()
  }, [])

  return (
    <>
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6e9de" />
            <stop offset="1" stopColor="#edd8c8" />
          </linearGradient>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.wood} />
            <stop offset="1" stopColor={C.woodDeep} />
          </linearGradient>
        </defs>
        <SoftShadow cx={86} cy={232} rx={92} ry={6} opacity={0.2} />

        {/* antenna */}
        <path d="M86 26 L63 4 M86 26 L110 7" stroke={C.inkSoft} strokeOpacity=".55" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="63" cy="4" r="2.8" fill={C.pink} />
        <circle cx="110" cy="7" r="2.8" fill={C.green} />
        <ellipse cx="86" cy="26" rx="10" ry="4.5" fill="#e6cfbe" />

        {/* body */}
        <rect x="16" y="24" width="140" height="113" rx="22" fill={`url(#${id}-body)`} />
        <rect x="16" y="24" width="140" height="113" rx="22" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.2" />
        <rect x="26" y="34" width="96" height="92" rx="17" fill="#e4cdbb" />
        {/* knobs and speaker */}
        {[58, 82].map((y) => (
          <g key={y}>
            <circle cx="139" cy={y} r="7.5" fill="#e6cfbd" />
            <circle cx="139" cy={y} r="5" fill="#f3e3d6" />
            <path d={`M139 ${y - 4}v3.5`} stroke={C.inkSoft} strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        ))}
        {[101, 107, 113].map((y) => (
          <path key={y} d={`M132 ${y}h14`} stroke="#dcc2ae" strokeWidth="2.4" strokeLinecap="round" />
        ))}
        <circle cx="139" cy="123" r="2.2" fill={C.green} />
        {/* feet */}
        <rect x="36" y="135" width="12" height="8" rx="3" fill="#dcc2ae" />
        <rect x="124" y="135" width="12" height="8" rx="3" fill="#dcc2ae" />

        {/* cabinet */}
        <rect x="2" y="141" width="168" height="84" rx="10" fill={`url(#${id}-wood)`} />
        <rect x="2" y="141" width="168" height="9" rx="4.5" fill={C.woodLight} />
        <rect x="12" y="157" width="70" height="58" rx="7" fill={C.woodDeep} opacity=".45" />
        <rect x="90" y="157" width="70" height="58" rx="7" fill={C.woodDeep} opacity=".45" />
        <rect x="14" y="159" width="66" height="54" rx="6" fill={C.wood} />
        <rect x="92" y="159" width="66" height="54" rx="6" fill={C.wood} />
        <circle cx="74" cy="186" r="3" fill={C.brass} />
        <circle cx="98" cy="186" r="3" fill={C.brass} />
        <path d="M16 225 l3 8 h6 l1-8 M146 225 l1 8 h6 l3-8" fill={C.woodDark} />
      </Svg>

      {/* the screen */}
      <At W={W} H={H} {...SCREEN} className="overflow-hidden" style={{ borderRadius: '16% / 17%', containerType: 'size' }}>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, #d7dfd6, #c3cec3)' }} />
        <TvScreen taps={taps} still={!!paused} />
        {/* glass sheen */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(150deg, rgb(255 255 255 / .38) 0%, rgb(255 255 255 / 0) 42%)' }}
        />
      </At>
    </>
  )
}
