import { C, SoftShadow, Svg, heartPath, useUid } from './kit'
import type { ArtProps } from '../objects'

// Soft things: two floor cushions (one each) for the phone layout, and a sofa with our two
// pillows for the wide layout. The cushions squish a little when touched.

const CW = 70
const CH = 50

function Cushion({ taps, color, deep }: ArtProps & { color: string; deep: string }) {
  return (
    <>
      <Svg W={CW} H={CH}>
        <SoftShadow cx={35} cy={45} rx={36} ry={6} opacity={0.22} />
      </Svg>
      <div key={taps} className={`absolute inset-0 ${taps ? 'nudge-squish' : ''}`} style={{ transformOrigin: '50% 90%' }}>
        <Svg W={CW} H={CH}>
          <path d="M6 22c0-8 6-12 29-12s29 4 29 12v12c0 6-6 9-29 9S6 40 6 34z" fill={deep} />
          <path d="M6 22c0-8 6-12 29-12s29 4 29 12-6 11-29 11S6 30 6 22z" fill={color} />
          <ellipse cx="26" cy="18" rx="14" ry="3.6" fill="#fff" opacity=".28" />
          <circle cx="35" cy="22" r="2.4" fill={deep} />
        </Svg>
      </div>
    </>
  )
}

export const PinkCushion = (p: ArtProps) => <Cushion {...p} color="#f2c4cf" deep="#e6a8b8" />
export const GreenCushion = (p: ArtProps) => <Cushion {...p} color="#c8e0c9" deep="#a9cbab" />

const SW = 340
const SH = 172

export function Sofa({ taps }: ArtProps) {
  const id = useUid()
  return (
    <>
      <Svg W={SW} H={SH}>
        <defs>
          <linearGradient id={`${id}-sofa`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dbe9d8" />
            <stop offset="1" stopColor="#c6dcc3" />
          </linearGradient>
        </defs>
        <SoftShadow cx={170} cy={166} rx={176} ry={8} opacity={0.2} />
        {/* legs */}
        <path d="M30 150l-3 15h7l3-15zM310 150l3 15h-7l-3-15z" fill={C.woodDark} />
        {/* back */}
        <rect x="26" y="14" width="288" height="96" rx="30" fill={`url(#${id}-sofa)`} />
        <path d="M170 22v80" stroke="#c3d9c0" strokeWidth="2" strokeLinecap="round" />
        {/* seat */}
        <rect x="30" y="92" width="280" height="50" rx="16" fill="#cfe2cc" />
        <rect x="34" y="92" width="134" height="22" rx="10" fill="#d9e9d6" />
        <rect x="172" y="92" width="134" height="22" rx="10" fill="#d9e9d6" />
        <rect x="26" y="128" width="288" height="24" rx="10" fill="#bcd5b9" />
        {/* arms */}
        <rect x="0" y="58" width="52" height="96" rx="24" fill="#c9dec6" />
        <rect x="288" y="58" width="52" height="96" rx="24" fill="#c9dec6" />
        <ellipse cx="26" cy="68" rx="20" ry="8" fill="#e2eee0" />
        <ellipse cx="314" cy="68" rx="20" ry="8" fill="#e2eee0" />
      </Svg>
      {/* our pillows */}
      <div key={taps} className={`absolute inset-0 ${taps ? 'nudge-squish' : ''}`} style={{ transformOrigin: '50% 62%' }}>
        <Svg W={SW} H={SH}>
          <g transform="rotate(-9 96 74)">
            <rect x="64" y="46" width="64" height="56" rx="18" fill="#f2c4cf" />
            <path d={heartPath(16)} transform="translate(96 74)" fill="#fff" opacity=".7" />
          </g>
          <g transform="rotate(9 244 74)">
            <rect x="212" y="46" width="64" height="56" rx="18" fill="#c8e0c9" />
            <path d={heartPath(16)} transform="translate(244 74)" fill="#fff" opacity=".7" />
          </g>
        </Svg>
      </div>
    </>
  )
}
