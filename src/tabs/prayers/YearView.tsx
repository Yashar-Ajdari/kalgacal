import { ALL_FIVE, START, countOf, countsFor, daysOf, parseDay, type PrayersView, type Who } from '../../lib/prayers'
import { Problems, Stepper, TONE, TodayButton, monthName } from './parts'

// A whole year at a glance: every day a little square, its left half tinted green as far as
// Yashar got that day and its right half pink as far as Mariam got. Tap a month to open it.
// Before someone's own start date their half is left pale, like a day still to come.

type Props = {
  year: string
  today: string
  v: PrayersView
  onPrev?: () => void
  onNext?: () => void
  onToday: () => void
  onPick: (month: string) => void
}

export const monthsOf = (year: string) => Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)

export function YearView({ year, today, v, onPrev, onNext, onToday, onPick }: Props) {
  const all = monthsOf(year)
  let both = 0
  for (const m of all) {
    for (const d of daysOf(m)) {
      const x = v.marks(d)
      if (x.green === ALL_FIVE && x.pink === ALL_FIVE) both++
    }
  }

  return (
    <div className="mx-auto w-full max-w-md sm:max-w-3xl">
      <div className="mx-auto max-w-md">
        <Stepper
          title={year}
          under={
            year !== today.slice(0, 4) ? (
              <TodayButton onClick={onToday} />
            ) : v.status === 'ready' && both > 0 ? (
              `Both of us, all five: ${both} ${both === 1 ? 'day' : 'days'}`
            ) : null
          }
          prevLabel="The year before"
          nextLabel="The year after"
          onPrev={onPrev}
          onNext={onNext}
        />
        <div className="mt-3">
          <Problems v={v} />
        </div>
      </div>
      <div className={`grid grid-cols-3 gap-2 transition-opacity duration-500 sm:grid-cols-4 sm:gap-3 ${v.status === 'ready' ? '' : 'opacity-60'}`}>
        {all.map((m) => (
          <MiniMonth key={m} month={m} today={today} v={v} onPick={() => onPick(m)} />
        ))}
      </div>
      <Scale />
    </div>
  )
}

const tint = (who: Who, n: number) => `rgb(${TONE[who].rgb} / ${(0.22 + (0.78 * n) / 5).toFixed(2)})`
const ON = '#f1e8e0' // a day that counts, nothing prayed yet
const OFF = '#f8f3ee' // a day that doesn't count (yet)

function MiniMonth({ month, today, v, onPick }: { month: string; today: string; v: PrayersView; onPick: () => void }) {
  const lead = (parseDay(`${month}-01`).getDay() + 6) % 7
  const open = month >= START.slice(0, 7) && month <= today.slice(0, 7)
  const isNow = month === today.slice(0, 7)
  return (
    <button
      type="button"
      data-pt={`month:${month}`}
      disabled={!open}
      onClick={onPick}
      aria-label={monthName(month)}
      className="flex flex-col justify-start rounded-[18px] bg-card px-2 pt-1.5 pb-2 text-left shadow-soft transition duration-300 ease-gentle enabled:hover:shadow-[0_8px_26px_-10px_rgb(120_90_80/0.28)] enabled:active:scale-[0.97] disabled:bg-card/50 disabled:shadow-none sm:px-3 sm:pt-2.5 sm:pb-3"
    >
      <span className={`mb-1 block pl-0.5 font-serif text-[14px] ${open ? 'text-ink' : 'text-ink-soft/60'}`}>
        {monthName(month, false)}
        {isNow && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-pink align-middle" aria-hidden="true" />}
      </span>
      <span className="grid grid-cols-7 gap-[2px]" aria-hidden="true">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`x${i}`} />
        ))}
        {daysOf(month).map((d) => {
          const on = d >= START && d <= today
          const m = v.marks(d)
          const half = (who: Who) => {
            if (!countsFor(who, d)) return { background: OFF }
            const n = countOf(m[who])
            return n ? { background: tint(who, n) } : undefined
          }
          return (
            <span
              key={d}
              data-pt={`day:${d}`}
              className="flex aspect-square overflow-hidden rounded-[3px]"
              style={{ background: on ? ON : OFF, boxShadow: d === today ? '0 0 0 1.25px rgb(138 128 123 / .7)' : undefined }}
            >
              {on && (
                <>
                  <span className="h-full w-1/2" style={half('green')} />
                  <span className="h-full w-1/2" style={half('pink')} />
                </>
              )}
            </span>
          )
        })}
      </span>
    </button>
  )
}

/** How to read the squares. */
function Scale() {
  return (
    <div className="mt-4 flex items-center justify-center gap-2 text-[12.5px] text-ink-soft" aria-hidden="true">
      <span>None</span>
      {[0, 1, 3, 5].map((n) => (
        <span key={n} className="flex h-3 w-3 overflow-hidden rounded-[3px]" style={{ background: ON }}>
          {n > 0 && (
            <>
              <span className="h-full w-1/2" style={{ background: tint('green', n) }} />
              <span className="h-full w-1/2" style={{ background: tint('pink', n) }} />
            </>
          )}
        </span>
      ))}
      <span>All five</span>
    </div>
  )
}
