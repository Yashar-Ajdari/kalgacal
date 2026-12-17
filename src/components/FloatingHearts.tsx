import { Heart } from './Heart'

// A few faint hearts in the background. Fixed positions so they never jump around.
const HEARTS = [
  { top: '8%', left: '6%', size: 14, color: 'text-pink', delay: '0s', r: '-12deg' },
  { top: '18%', left: '88%', size: 18, color: 'text-green', delay: '2s', r: '10deg' },
  { top: '46%', left: '3%', size: 12, color: 'text-green', delay: '4s', r: '8deg' },
  { top: '62%', left: '92%', size: 14, color: 'text-pink', delay: '1s', r: '-6deg' },
  { top: '84%', left: '12%', size: 16, color: 'text-pink', delay: '3s', r: '14deg' },
  { top: '90%', left: '78%', size: 12, color: 'text-green', delay: '5s', r: '-10deg' },
]

export function FloatingHearts() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {HEARTS.map((h, i) => (
        <span
          key={i}
          className={`absolute animate-float opacity-25 ${h.color}`}
          style={{ top: h.top, left: h.left, animationDelay: h.delay, ['--r' as string]: h.r }}
        >
          <Heart size={h.size} />
        </span>
      ))}
    </div>
  )
}
