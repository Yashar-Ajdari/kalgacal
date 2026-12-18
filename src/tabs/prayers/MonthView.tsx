import { ALL_FIVE, START, countOf, countsFor, daysOf, parseDay, type PrayersView } from '../../lib/prayers'
import { BOTH, Legend, Problems, Stepper, TONE, TodayButton, dateLong, monthName } from './parts'

// A month as a calendar: each day shows how many of the five we each prayed, as a row of
// five little dots each (Yashar's green above, Mariam's pink below). Tap a day to open it.
// Before someone's own start date their row of dots is left out (the space stays, so the
// days line up).

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

type Props = {
  month: string
  focus: string
  today: string
  v: PrayersView
  onPrev?: () => void
  onNext?: () => void
  onToday: () => void
  onPick: (day: string) => void
}

export function MonthView({ month, focus, today, v, onPrev, onNext, onToday, onPick }: Props) {
  const lead = (parseDay(`${month}-01`).getDay() + 6) % 7 // weeks start on Monday
  const days = daysOf(month)
  const both = days.filter((d) => {
    const m = v.marks(d)
    return m.green === ALL_FIVE && m.pink === ALL_FIVE
  }).length

  return (
    <div className="mx-auto w-full max-w-md">
      <Stepper
        title={monthName(month)}
        under={
          month !== today.slice(0, 7) ? (
            <TodayButton onClick={onToday} />
          ) : v.status === 'ready' && both > 0 ? (
            `Both of us, all five: ${both} ${both === 1 ? 'day' : 'days'}`
          ) : null
        }
        prevLabel="The month before"
        nextLabel="The month after"
        onPrev={onPrev}
        onNext={onNext}
      />
      <div className="mt-3">
        <Problems v={v} />
      </div>
      <div data-pt-frame className={`rounded-[28px] bg-card px-1.5 pt-2 pb-2 shadow-soft transition-opacity duration-500 ${v.status === 'ready' ? '' : 'opacity-60'}`}>
        <div className="grid grid-cols-7 pb-1 text-center text-[12px] text-ink-soft" aria-hidden="true">
          {WEEKDAYS.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {Array.from({ length: lead }, (_, i) => (
            <span key={`x${i}`} />
          ))}
          {days.map((d) => {
            const open = d >= START && d <= today
            const m = v.marks(d)
            const isToday = d === today
            const picked = d === focus && !isToday
            const who = BOTH.filter((w) => countsFor(w, d))
            return (
              <button
                key={d}
                type="button"
                data-pt={`day:${d}`}
                disabled={!open}
                onClick={() => onPick(d)}
                aria-label={`${dateLong(d, false)}${open ? `: ${who.map((w) => `${v.names[w]} ${countOf(m[w])} of 5`).join(', ')}` : ''}`}
                className="flex h-[60px] flex-col items-center justify-center gap-[7px] rounded-2xl transition-colors duration-200 enabled:hover:bg-page/70 enabled:active:bg-page disabled:opacity-40"
                style={picked ? { boxShadow: 'inset 0 0 0 1.5px var(--color-line)' } : undefined}
              >
                <span
                  className={`grid h-[22px] min-w-[22px] place-items-center rounded-full px-1 text-[13px] leading-none tabular-nums ${
                    isToday ? 'bg-ink-soft/85 font-semibold text-white' : open ? 'text-ink' : 'text-ink-soft'
                  }`}
                >
                  {Number(d.slice(8))}
                </span>
                <span className="flex flex-col gap-[3px]" aria-hidden="true">
                  {BOTH.map((w) => (
                    <Dots key={w} hidden={!who.includes(w)} n={open ? countOf(m[w]) : 0} color={TONE[w].main} faint={open ? TONE[w].soft : '#f5efe9'} />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <Legend names={v.names} />
    </div>
  )
}

function Dots({ n, color, faint, hidden }: { n: number; color: string; faint: string; hidden: boolean }) {
  return (
    <span className={`flex gap-[2.5px] ${hidden ? 'invisible' : ''}`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="h-[5px] w-[5px] rounded-full" style={{ background: i < n ? color : faint }} />
      ))}
    </span>
  )
}
