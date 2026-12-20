import { heartPath, useUid } from './kit'

// The heart where our two prayer mats overlap: one gold-outlined heart split down the middle,
// Yashar's half on his black mat and Mariam's on her ivory one, filled with tiny gold hearts.
// Just part of the mats' pattern: it doesn't fill in, glow or show anyone's prayers.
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

type Props = {
  /** how wide the heart is, in the units it's drawn in */
  s: number
  /** leave out the tiny hearts (when it's drawn very small) */
  plain?: boolean
  /** a thin gold line down the middle (the mats' edge does this job in the room) */
  seam?: boolean
}

export function MatHeart({ s, plain = false, seam = false }: Props) {
  const id = useUid()
  const k = s / 24
  const top = -8.3 * k
  const h = 16.6 * k
  const path = heartPath(s)
  const tile = s * 0.1

  const half = (side: 'l' | 'r') => (
    <g clipPath={`url(#${id}-${side})`}>
      <rect x={-s} y={top} width={2 * s} height={h} fill={side === 'l' ? MAT.black : MAT.ivory} />
      {!plain && <rect x={-s} y={top} width={2 * s} height={h} fill={`url(#${id}-p${side})`} />}
    </g>
  )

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
      </defs>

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
