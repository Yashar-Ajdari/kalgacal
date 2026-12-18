import { C, heartPath, useUid } from './kit'

// The heart where our two prayer mats overlap: one gold-outlined heart split down the middle,
// Yashar's half on his black mat and Mariam's on her ivory one, filled with tiny gold hearts.
//
// Each half fills in (from the bottom up) as that person ticks off today's prayers, with a hint
// of their colour, green for Yashar and pink for Mariam, and a soft glow around it. With all
// five done, that half is full and gently glows.
//
// Drawn centred on 0,0 and `s` wide, so it can sit inside the mats' drawing or on its own.

/** the mats' colours */
export const MAT = {
  black: '#34302f',
  blackLine: '#4a4442',
  ivory: '#faf3e6',
  ivoryShade: '#efe3cf',
  gold: '#dcb978',
  goldDeep: '#c9a05c',
  goldPale: '#ecd5a3',
} as const

const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)'

type Props = {
  /** how wide the heart is, in the units it's drawn in */
  s: number
  /** how many of their five prayers each of us has done (0 to 5) */
  green: number
  pink: number
  /** leave out the tiny hearts (when it's drawn very small) */
  plain?: boolean
  /** a thin gold line down the middle (the mats' edge does this job in the room) */
  seam?: boolean
  /** the class that makes things pause or rest in the room */
  idleClass?: string
}

export function MatHeart({ s, green, pink, plain = false, seam = false, idleClass = '' }: Props) {
  const id = useUid()
  const k = s / 24
  const top = -8.3 * k
  const h = 16.6 * k
  const path = heartPath(s)
  const tile = s * 0.1

  const half = (side: 'l' | 'r') => {
    const left = side === 'l'
    const n = Math.max(0, Math.min(5, left ? green : pink))
    const tint = left ? C.green : C.pink
    return (
      <g clipPath={`url(#${id}-${side})`}>
        <rect x={-s} y={top} width={2 * s} height={h} fill={left ? MAT.black : MAT.ivory} />
        {/* fills up as the prayers are ticked off */}
        <rect
          x={-s}
          y={top}
          width={2 * s}
          height={h + 1}
          fill={tint}
          opacity={n === 5 ? (left ? 0.72 : 0.78) : left ? 0.55 : 0.62}
          style={{ transform: `translateY(${((5 - n) / 5) * (h + 1)}px)`, transition: `transform 1.1s ${EASE}` }}
        />
        {!plain && <rect x={-s} y={top} width={2 * s} height={h} fill={`url(#${id}-p${side})`} />}
      </g>
    )
  }

  const glow = (side: 'l' | 'r') => {
    const n = Math.max(0, Math.min(5, side === 'l' ? green : pink))
    const opacity = n === 0 ? 0 : n === 5 ? 1 : 0.2 + n * 0.11
    // each glow sits over its own half and fades out across the middle into the other's
    return (
      <g style={{ opacity, transition: `opacity 1.2s ${EASE}` }}>
        <g className={n === 5 ? `breathe ${idleClass}` : undefined}>
          <ellipse cx={side === 'l' ? -s * 0.3 : s * 0.3} cy={s * 0.03} rx={s * 0.62} ry={s * 0.52} fill={`url(#${id}-g${side})`} />
        </g>
      </g>
    )
  }

  const motif = (fill: string) => (
    <>
      <path d={heartPath(tile * 0.46)} transform={`translate(${tile * 0.25} ${tile * 0.27})`} fill={fill} />
      <path d={heartPath(tile * 0.46)} transform={`translate(${tile * 0.75} ${tile * 0.77})`} fill={fill} />
    </>
  )

  return (
    <g>
      <defs>
        <clipPath id={`${id}-l`}>
          <rect x={-s} y={-s} width={s} height={2 * s} />
        </clipPath>
        <clipPath id={`${id}-r`}>
          <rect x={0} y={-s} width={s} height={2 * s} />
        </clipPath>
        <clipPath id={`${id}-h`}>
          <path d={path} />
        </clipPath>
        <pattern id={`${id}-pl`} width={tile} height={tile} patternUnits="userSpaceOnUse" x={-tile * 0.5} y={top}>
          {motif(MAT.gold)}
        </pattern>
        <pattern id={`${id}-pr`} width={tile} height={tile} patternUnits="userSpaceOnUse" x={-tile * 0.5} y={top}>
          {motif(MAT.goldDeep)}
        </pattern>
        <radialGradient id={`${id}-gl`}>
          <stop offset="0" stopColor="#c6e8c4" stopOpacity=".95" />
          <stop offset=".45" stopColor={C.green} stopOpacity=".45" />
          <stop offset="1" stopColor={C.green} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-gr`}>
          <stop offset="0" stopColor="#ffd9e3" stopOpacity=".95" />
          <stop offset=".45" stopColor={C.pink} stopOpacity=".45" />
          <stop offset="1" stopColor={C.pink} stopOpacity="0" />
        </radialGradient>
      </defs>

      {glow('l')}
      {glow('r')}

      <g clipPath={`url(#${id}-h)`}>
        {half('l')}
        {half('r')}
      </g>

      {seam && (
        <path d={`M0 ${(-5.7 * k).toFixed(2)}V${(8.2 * k).toFixed(2)}`} stroke={MAT.goldDeep} strokeWidth={s * 0.012} opacity=".55" />
      )}
      {/* the gold outline: a touch deeper on the ivory side, so it shows */}
      <g fill="none" strokeWidth={s * 0.036} strokeLinejoin="round">
        <path d={path} stroke={MAT.gold} clipPath={`url(#${id}-l)`} />
        <path d={path} stroke={MAT.goldDeep} clipPath={`url(#${id}-r)`} />
      </g>
    </g>
  )
}
