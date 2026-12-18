import { usePhotos } from '../../lib/photos'
import { At, C, SoftShadow, Svg, useUid } from './kit'
import { MAGNETS, Magnet, PlaceholderStrip } from './strips'
import type { ArtProps } from '../objects'

// A little rounded retro fridge, with our photobooth strips stuck on the door with magnets
// (the newest few). Tap it to open it up big and see them all (see FridgeView.tsx).
// Until we've added any, soft empty strips keep their places warm.

const W = 100
const H = 180

/** Where the strips go on the door, in the fridge's units (a bit overlapping, a bit tilted). */
const SLOTS = [
  { x: 18, y: 63, w: 22, h: 68, r: -5 },
  { x: 36, y: 70, w: 22, h: 68, r: 3.5 },
  { x: 54, y: 61, w: 22, h: 68, r: -2.5 },
  { x: 67, y: 75, w: 20, h: 62, r: 5 },
]

export function Fridge(_: ArtProps) {
  const id = useUid()
  const { status, photos } = usePhotos()
  const settled = status !== 'idle' && status !== 'loading'
  const shown = photos.filter((p) => p.thumb).slice(0, SLOTS.length)

  return (
    <>
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#dfeadb" />
            <stop offset=".22" stopColor="#eef5eb" />
            <stop offset=".78" stopColor="#e9f2e6" />
            <stop offset="1" stopColor="#d6e5d2" />
          </linearGradient>
          <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={C.brass} />
            <stop offset="1" stopColor={C.brassDeep} />
          </linearGradient>
        </defs>
        <SoftShadow cx={50} cy={175} rx={52} ry={5} opacity={0.22} />
        {/* feet */}
        {[16, 74].map((x) => (
          <rect key={x} x={x} y="163" width="10" height="10" rx="3" fill="#cdbdb0" />
        ))}
        {/* body, with a soft kick plate at the bottom */}
        <rect x="6" y="4" width="88" height="164" rx="17" fill={`url(#${id}-body)`} />
        <path d="M6 150h88v1a17 17 0 0 1-17 17H23A17 17 0 0 1 6 151z" fill="#cfe0cb" opacity=".6" />
        <rect x="6" y="4" width="88" height="164" rx="17" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.2" />
        {/* the freezer door and the big door */}
        <rect x="6" y="52" width="88" height="2.4" fill="#cddfca" />
        <rect x="6" y="54.4" width="88" height="1" fill="#fff" opacity=".7" />
        {/* a little badge and the handles */}
        <rect x="41" y="11" width="18" height="3.6" rx="1.8" fill="#fff" opacity=".75" />
        <rect x="10.5" y="23" width="4.4" height="21" rx="2.2" fill={`url(#${id}-brass)`} />
        <rect x="10.5" y="61" width="4.4" height="36" rx="2.2" fill={`url(#${id}-brass)`} />
      </Svg>

      {/* a couple of magnets on the freezer door */}
      <At W={W} H={H} x={64} y={18} w={11} h={11} style={{ rotate: '-10deg' }}>
        <Magnet kind="heart" className="h-full w-full" />
      </At>
      <At W={W} H={H} x={77} y={30} w={7.5} h={7.5}>
        <Magnet kind={C.green} className="h-full w-full" />
      </At>

      {/* our strips (or, until there are some, soft empty ones) */}
      {shown.length > 0
        ? shown.map((p, i) => {
            const s = SLOTS[i]
            return (
              <At key={p.name} W={W} H={H} {...s} className="flex items-start justify-center" style={{ rotate: `${s.r}deg`, transformOrigin: '50% 3%' }}>
                <img
                  src={p.thumb ?? undefined}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="block max-h-full max-w-full rounded-[1px] bg-white opacity-0 transition-opacity duration-700"
                  style={{ boxShadow: '0 0.5px 1.5px rgb(120 90 80 / .35)' }}
                  onLoad={(e) => (e.currentTarget.style.opacity = '1')}
                />
                <Magnet kind={MAGNETS[i % MAGNETS.length]} className="absolute left-1/2 top-0" style={{ width: '34%', translate: '-50% -38%' }} />
              </At>
            )
          })
        : settled &&
          SLOTS.slice(0, 3).map((s, i) => (
            <At key={i} W={W} H={H} {...s} style={{ rotate: `${s.r}deg`, transformOrigin: '50% 3%' }}>
              <PlaceholderStrip tone={i} className="absolute inset-0 h-full w-full" />
              <Magnet kind={MAGNETS[i]} className="absolute left-1/2 top-0" style={{ width: '34%', translate: '-50% -38%' }} />
            </At>
          ))}
    </>
  )
}
