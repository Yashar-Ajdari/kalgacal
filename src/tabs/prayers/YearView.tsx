import { START, countOf, countsFor, daysOf, parseDay, type PrayersView, type Who } from '../../lib/prayers'
import { Problems, Stepper, TONE, TodayButton, monthName } from './parts'

// A whole year at a glance, just for me: every day a little square, softly tinted in my colour
// on the days I prayed. Every other day looks the same, gone or still to come, so nothing
// stands out as missed. Tap a month to open it. Before my own start date the squares are paler.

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

  return (
    <div className="mx-auto w-full max-w-md sm:max-w-3xl">
      <div className="mx-auto max-w-md">
        <Stepper
          title={year}
          under={year !== today.slice(0, 4) ? <TodayButton onClick={onToday} /> : null}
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
    </div>
  )
}

const tint = (who: Who, n: number) => `rgb(${TONE[who].rgb} / ${(0.3 + (0.7 * n) / 5).toFixed(2)})`
const DAY = '#f1e8e0' // any day from my start date on
const BEFORE = '#f8f3ee' // a day before my start date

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
      <span className={`mb-1 block pl-0.5 font-serif text-[14px] whitespace-nowrap ${open ? 'text-ink' : 'text-ink-soft/60'}`}>
        {monthName(month, false)}
        {isNow && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-pink align-middle" aria-hidden="true" />}
      </span>
      <span className="grid grid-cols-7 gap-[2px]" aria-hidden="true">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`x${i}`} />
        ))}
        {daysOf(month).map((d) => {
          const mine = v.mine && countsFor(v.mine, d) ? v.mine : null
          const n = mine ? countOf(v.marks(d)[mine]) : 0
          return (
            <span
              key={d}
              data-pt={`day:${d}`}
              className="aspect-square rounded-[3px]"
              style={{
                // (the tint laid over the day's own colour)
                background: mine && n ? `linear-gradient(${tint(mine, n)}, ${tint(mine, n)}), ${DAY}` : mine ? DAY : BEFORE,
                boxShadow: d === today ? '0 0 0 1.25px rgb(138 128 123 / .7)' : undefined,
              }}
            />
          )
        })}
      </span>
    </button>
  )
}
