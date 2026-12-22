import { At, C, Svg, heartPath, serif, useUid } from './kit'

// A wooden wall shelf with a few little things on it: our fawn plant pot, a candle, and our
// name in a little frame with our two hearts. Our Book hangs from a hook underneath (see Book.tsx).

const W = 198
const H = 76

/**
 * Our real plant pot (inspiration/our plantpot.png): a little caramel fawn with two ears on
 * the rim, white spots, sleepy closed eyes and a red nose, with a wooden stick in the soil.
 */
function FawnPot({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-fawn`} cx=".38" cy=".35" r=".75">
          <stop offset="0" stopColor="#e6b386" />
          <stop offset=".7" stopColor="#d59c6d" />
          <stop offset="1" stopColor="#c48a5c" />
        </radialGradient>
      </defs>
      <ellipse cx="33" cy="54" rx="15" ry="1.6" fill={`rgb(${C.shadow} / .12)`} />
      {/* the inside of the rim at the back, and the soil */}
      <ellipse cx="33" cy="30.8" rx="15" ry="2.3" fill="#b97f53" />
      <ellipse cx="33" cy="31.3" rx="13" ry="1.5" fill="#8a6650" />
      {/* the wooden stick */}
      <path d="M25.6 31.5L24.3 15" stroke="#c99a68" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M24.2 15.4l-.3-3.2c0-.9 1.7-1 1.8-.1l.3 3.2z" fill="#d6ab7a" />
      <path d="M24.1 15.6h1.9" stroke="#b07f50" strokeWidth=".4" />
      {/* the little plant */}
      {[
        [-48, 10],
        [-20, 12],
        [2, 13],
        [24, 12],
        [50, 10],
      ].map(([a, l], i) => (
        <ellipse key={i} cx="34" cy={31.5 - l / 2} rx="3.8" ry={l / 2} transform={`rotate(${a} 34 31.5)`} fill={i % 2 ? C.leaf : C.leafLight} />
      ))}
      {/* the pot: front of the rim, two ears, and a round little body */}
      <path
        d="M18 30.5Q33 34 48 30.5C48.8 38 48.6 46 45.6 50.5 43.2 54 38 54.3 33 54.3S22.8 54 20.4 50.5C17.4 46 17.2 38 18 30.5z"
        fill={`url(#${id}-fawn)`}
      />
      <path d="M19 31.9C19.5 28.6 21.4 26 23 25.8s3.4 2.9 4.6 6.9zM47 31.9C46.5 28.6 44.6 26 43 25.8s-3.4 2.9-4.6 6.9z" fill="#dba578" />
      <path d="M21.3 30.4c.6-1.7 1.2-2.6 1.8-2.8M44.7 30.4c-.6-1.7-1.2-2.6-1.8-2.8" stroke="#fff" strokeOpacity=".35" strokeWidth=".6" strokeLinecap="round" />
      <path d="M18 30.5Q33 34 48 30.5" fill="none" stroke="#ecc39d" strokeWidth=".8" strokeLinecap="round" />
      <ellipse cx="21.4" cy="40" rx="1.1" ry="4" fill="#fff" opacity=".2" />
      {/* spots */}
      {[
        [29.5, 35.9, 0.72],
        [33, 36.1, 0.92],
        [36.6, 36.2, 0.72],
        [31.4, 38.3, 0.72],
        [35.1, 38.4, 0.72],
        [33.1, 40.4, 0.72],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fffaf2" />
      ))}
      {/* sleepy eyes and the red nose */}
      <path d="M25.8 42.2q1.5 1.3 3 0M37.8 42.2q1.5 1.3 3 0" fill="none" stroke="#6e4a33" strokeWidth=".55" strokeLinecap="round" />
      <ellipse cx="33.3" cy="47.4" rx="2.7" ry="2" fill="#d65d6d" />
      <ellipse cx="32.5" cy="46.8" rx=".8" ry=".45" fill="#fff" opacity=".55" />
    </>
  )
}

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

        <FawnPot id={id} />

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
