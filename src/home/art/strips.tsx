import type { CSSProperties } from 'react'
import { C, heartPath } from './kit'

// Little pieces for our photobooth strips: the round magnets that hold them up, and the soft
// empty strips that wait on the fridge until we've added real ones.

export const MAGNETS = [C.pink, C.green, '#f5dfb3', 'heart'] as const
export type MagnetKind = (typeof MAGNETS)[number]

/** A fridge magnet, drawn in a 10 × 10 box. */
export function Magnet({ kind, className = '', style }: { kind: MagnetKind; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 10 10" className={className} style={style} aria-hidden="true">
      {kind === 'heart' ? (
        <>
          <path d={heartPath(9.6)} transform="translate(5 5.7)" fill={`rgb(${C.shadow} / .18)`} />
          <path d={heartPath(9.2)} transform="translate(5 5.1)" fill={C.pink} />
          <path d={heartPath(4)} transform="translate(3.6 3.8)" fill="#fff" opacity=".45" />
        </>
      ) : (
        <>
          <circle cx="5" cy="5.6" r="4.2" fill={`rgb(${C.shadow} / .18)`} />
          <circle cx="5" cy="5" r="4.1" fill={kind} />
          <circle cx="5" cy="5" r="4.1" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".6" />
          <ellipse cx="3.7" cy="3.6" rx="1.4" ry="1" fill="#fff" opacity=".5" />
        </>
      )}
    </svg>
  )
}

/** An empty photobooth strip (four soft frames), drawn in a 30 × 92 box. */
export function PlaceholderStrip({ tone = 0, className = '' }: { tone?: number; className?: string }) {
  const fills = tone % 2 ? ['#f7e8ec', '#eef4ee', '#f7e8ec', '#faf1e8'] : ['#eef4ee', '#f7e8ec', '#faf1e8', '#f7e8ec']
  return (
    <svg viewBox="0 0 30 92" className={className} aria-hidden="true">
      <rect x=".8" y="1.2" width="29" height="91" rx="1" fill={`rgb(${C.shadow} / .12)`} />
      <rect x="0" y="0" width="29" height="91" rx="1" fill="#fffdfa" />
      {fills.map((f, i) => (
        <rect key={i} x="3" y={3 + i * 21.6} width="23" height="19" rx=".8" fill={f} />
      ))}
      <path d={heartPath(6)} transform={`translate(14.5 ${tone % 2 ? 56.4 : 34.8})`} fill={C.pink} opacity=".35" />
    </svg>
  )
}
