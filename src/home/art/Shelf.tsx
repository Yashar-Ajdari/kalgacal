import { At, C, Svg, heartPath, serif, useUid } from './kit'

// A wooden wall shelf with a few little things on it: a succulent, a candle, and our name in
// a little frame with our two hearts. Our Book hangs from a hook underneath (see Book.tsx).

const W = 198
const H = 76

/** Where the book's hook goes, in the shelf's own units (under the board). */
export const SHELF_HOOK = { x: 134, y: 64 }

export function Shelf() {
  const id = useUid()
  return (
    <>
      {/* candle glow, behind everything */}
      <At W={W} H={H} x={50} y={8} w={50} h={50} className="idle glow pointer-events-none" style={{ ['--t' as string]: '3.6s' }}>
        <div className="h-full w-full rounded-full" style={{ background: 'radial-gradient(closest-side, rgb(255 222 190 / .7), rgb(255 222 190 / 0))' }} />
      </At>
      <Svg W={W} H={H}>
        <defs>
          <linearGradient id={`${id}-board`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={C.woodLight} />
            <stop offset="1" stopColor={C.wood} />
          </linearGradient>
        </defs>
        {/* shadow on the wall, brackets, board */}
        <rect x="9" y="62" width="182" height="7" rx="3.5" fill={`rgb(${C.shadow} / .08)`} />
        {[30, 168].map((x) => (
          <path key={x} d={`M${x - 4} 62h8v4c0 5-4 8-8 9z`} fill={C.woodDeep} />
        ))}
        <rect x="6" y="54" width="186" height="10" rx="3" fill={`url(#${id}-board)`} />
        <rect x="6" y="61" width="186" height="3" rx="1.5" fill={C.woodDeep} opacity=".6" />

        {/* succulent in a little pot */}
        <path d="M18 38h30l-3 16H21z" fill={C.clay} />
        <rect x="16" y="35" width="34" height="5" rx="2.5" fill={C.clayDeep} />
        {[
          [-50, 11],
          [-22, 13],
          [0, 14],
          [22, 13],
          [50, 11],
        ].map(([a, l], i) => (
          <ellipse key={i} cx="33" cy={35 - l / 2} rx="4.2" ry={l / 2} transform={`rotate(${a} 33 35)`} fill={i % 2 ? C.leaf : C.leafLight} />
        ))}

        {/* candle in a jar */}
        <rect x="65" y="36" width="20" height="18" rx="4" fill="#fff" opacity=".55" />
        <rect x="68" y="40" width="14" height="14" rx="2.5" fill="#fffaf2" />
        <path d="M75 40v-4" stroke={C.inkSoft} strokeWidth="1" strokeLinecap="round" />

        {/* our name, in a little wooden frame with our two hearts, leaning on the wall */}
        <g transform="rotate(-3 143 54)">
          <rect x="99" y="10" width="88" height="44" rx="3.5" fill={C.woodDeep} />
          <rect x="99" y="10" width="88" height="44" rx="3.5" fill="none" stroke={C.woodDark} strokeOpacity=".35" strokeWidth=".8" />
          <rect x="103.5" y="14.5" width="79" height="35" rx="2" fill={C.cream} />
          <rect x="106.5" y="17.5" width="73" height="29" rx="1.2" fill="none" stroke={C.blush} strokeWidth=".7" />
          <text x="143" y="34.5" textAnchor="middle" fontSize="14.5" fill="#6a605c" style={{ ...serif, fontStyle: 'italic', letterSpacing: '.02em' }}>
            Kalgacal
          </text>
          <path d={heartPath(6.4)} transform="translate(139.3 41.6) rotate(-8)" fill={C.pink} />
          <path d={heartPath(6.4)} transform="translate(146.7 41.9) rotate(8)" fill={C.green} />
        </g>
      </Svg>
      {/* the flame */}
      <At W={W} H={H} x={71.5} y={26} w={7} h={11} className="idle flicker" style={{ transformOrigin: '50% 100%', ['--t' as string]: '2.3s' }}>
        <svg viewBox="0 0 10 16" className="h-full w-full" aria-hidden="true">
          <path d="M5 0C7 4 10 7 10 10.5A5 5 0 0 1 0 10.5C0 7 3 4 5 0z" fill="#ffd59e" />
          <path d="M5 6c1.2 2 2.4 3 2.4 5A2.4 2.4 0 0 1 2.6 11C2.6 9 3.8 8 5 6z" fill="#fff4dc" />
        </svg>
      </At>
    </>
  )
}
