import { Heart } from '../../components/Heart'
import { At, C, SoftShadow, Svg, heartPath, sans, serif, useUid } from './kit'
import type { ArtProps } from '../objects'

// A little round retro TV on a wooden cabinet. Tap it to switch it on and flick through its
// few channels; tap past the last one to switch it off again.
// (Later: film night invites can live on here.)

const W = 172
const H = 234

/** The screen, in the drawing's units. */
const SCREEN = { x: 31, y: 39, w: 86, h: 82 }

const CHANNELS = [Us, Moon, FilmNight]

export function Tv({ taps }: ArtProps) {
  const id = useUid()
  const channel = taps % (CHANNELS.length + 1) // 0 = off
  const Show = channel ? CHANNELS[channel - 1] : null

  return (
    <>
      {/* a warm glow on the wall when it's on */}
      <At W={W} H={H} x={-30} y={-6} w={208} h={170} className="pointer-events-none transition-opacity duration-700" style={{ opacity: channel ? 1 : 0 }}>
        <div className="h-full w-full rounded-full" style={{ background: 'radial-gradient(closest-side, rgb(250 214 200 / .55), rgb(250 214 200 / 0))' }} />
      </At>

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
        <circle cx="139" cy="123" r="2.2" fill={channel ? C.green : '#d9c4b4'} style={{ transition: 'fill 400ms' }} />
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
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{ background: 'linear-gradient(160deg, #d7dfd6, #c3cec3)', opacity: channel ? 0 : 1 }}
        />
        {Show && (
          <div key={channel} className="tv-channel absolute inset-0">
            <Show />
          </div>
        )}
        {/* glass sheen */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: 'linear-gradient(150deg, rgb(255 255 255 / .38) 0%, rgb(255 255 255 / 0) 42%)' }}
        />
      </At>
    </>
  )
}

const caption = 'absolute inset-x-0 bottom-[9%] text-center leading-none'

function Us() {
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(170deg, #fde9e1, #f9d9dc)' }}>
      <div className="idle bob absolute left-[22%] top-[22%] text-pink" style={{ width: '26%', ['--t' as string]: '2.6s' }}>
        <Heart size={100} className="h-auto w-full" />
      </div>
      <div className="idle bob absolute right-[22%] top-[22%] text-green" style={{ width: '26%', ['--t' as string]: '2.6s', animationDelay: '-1.3s' }}>
        <Heart size={100} className="h-auto w-full" />
      </div>
      <p className={caption} style={{ ...serif, fontSize: '13cqw', color: C.ink }}>
        us
      </p>
    </div>
  )
}

function Moon() {
  const stars = [
    [18, 22, 0],
    [72, 16, 1.2],
    [82, 44, 0.5],
    [26, 52, 2],
    [58, 30, 2.6],
  ]
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #c9c5e6, #e7dcef)' }}>
      {stars.map(([x, y, d], i) => (
        <div
          key={i}
          className="idle twinkle absolute rounded-full bg-white"
          style={{ left: `${x}%`, top: `${y}%`, width: '4%', height: '4%', animationDelay: `-${d}s`, ['--t' as string]: '3.4s' }}
        />
      ))}
      <svg viewBox="0 0 40 40" className="absolute left-[33%] top-[16%] w-[34%]" aria-hidden="true">
        <path d="M27 31A14 14 0 1 1 22 6a11 11 0 0 0 5 25z" fill="#fff8e9" />
      </svg>
      <p className={caption} style={{ ...sans, fontSize: '9cqw', color: '#6e6690' }}>
        the moon says hi
      </p>
    </div>
  )
}

function FilmNight() {
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(170deg, #f7ebdf, #f1dfcf)' }}>
      <svg viewBox="0 0 40 40" className="absolute left-[34%] top-[12%] w-[32%]" aria-hidden="true">
        {/* a little popcorn box */}
        <circle cx="13" cy="12" r="5" fill="#fff9ef" />
        <circle cx="20" cy="9" r="5.5" fill="#fff9ef" />
        <circle cx="27" cy="12" r="5" fill="#fff9ef" />
        <path d="M9 14h22l-3 22H12z" fill="#fff" />
        <path d="M13 14l1.5 22M20 14v22M27 14l-1.5 22" stroke={C.pink} strokeWidth="2.6" />
        <path d={heartPath(7)} transform="translate(20 25)" fill={C.pinkDeep} />
      </svg>
      <p className={caption} style={{ ...serif, fontSize: '11cqw', color: C.ink, bottom: '20%' }}>
        film night
      </p>
      <p className={caption} style={{ ...sans, fontSize: '7.5cqw', color: C.inkSoft }}>
        coming soon
      </p>
    </div>
  )
}
