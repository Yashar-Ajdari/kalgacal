import { C, Svg, heartPath, useUid } from './kit'
import type { ArtProps } from '../objects'

// Our little book, hanging on a ribbon from a brass hook under the shelf. Opens Our Book.
// It sways softly all the time, and swings a little more when touched.

const W = 80
const H = 120

export function Book({ taps }: ArtProps) {
  const id = useUid()
  return (
    <>
      <Svg W={W} H={H}>
        {/* the hook, screwed into the underside of the shelf */}
        <rect x="35" y="0" width="10" height="3" rx="1.5" fill={C.brassDeep} />
        <path d="M40 2.5v4.5a3.6 3.6 0 1 0 3.6 3.6" stroke={C.brassDeep} strokeWidth="2" fill="none" strokeLinecap="round" />
      </Svg>
      <div className="idle sway absolute inset-0" style={{ transformOrigin: '50% 8%', ['--a' as string]: '1.6deg', ['--t' as string]: '7s' }}>
        <div key={taps} className={`hang absolute inset-0 ${taps ? 'nudge-swing' : ''}`} style={{ transformOrigin: '50% 8%' }}>
          <Svg W={W} H={H}>
            <defs>
              <linearGradient id={`${id}-cover`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#efb9c6" />
                <stop offset="1" stopColor={C.rose} />
              </linearGradient>
            </defs>
            {/* ribbon */}
            <path d="M40 10 L29 33 M40 10 L51 33" stroke={C.pinkDeep} strokeWidth="2" fill="none" strokeLinecap="round" />
            {/* pages peeking out, then the cover and spine */}
            <rect x="16" y="33" width="58" height="80" rx="4" fill="#efe2d4" />
            <rect x="15" y="32" width="57" height="80" rx="4" fill={C.cream} />
            <rect x="10" y="30" width="58" height="82" rx="5" fill={`url(#${id}-cover)`} />
            <rect x="10" y="30" width="10" height="82" rx="4" fill={C.pinkDeep} opacity=".55" />
            <rect x="26" y="40" width="34" height="62" rx="3.5" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" />
            <path d={heartPath(17)} transform="translate(43 67)" fill="#fff6f4" />
            {/* where the ribbon ties on */}
            <circle cx="29" cy="33" r="2.2" fill={C.pinkDeep} />
            <circle cx="51" cy="33" r="2.2" fill={C.pinkDeep} />
          </Svg>
        </div>
      </div>
    </>
  )
}
