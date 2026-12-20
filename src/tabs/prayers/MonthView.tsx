import { START, countOf, countsFor, daysOf, parseDay, type PrayersView } from '../../lib/prayers'
import { Problems, Stepper, TONE, TodayButton, dateLong, monthName } from './parts'

// A month as a calendar, just for me: under each day, a little dot in my colour for each
// prayer I ticked off. Only what was prayed shows: no empty dots, nothing that looks like a
// gap or a score. Tap a day to open it.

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
  const mine = v.mine

  return (
    <div className="mx-auto w-full max-w-md">
      <Stepper
        title={monthName(month)}
        under={month !== today.slice(0, 7) ? <TodayButton onClick={onToday} /> : null}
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
            const n = open && mine && countsFor(mine, d) ? countOf(v.marks(d)[mine]) : 0
            const isToday = d === today
            const picked = d === focus && !isToday
            return (
              <button
                key={d}
                type="button"
                data-pt={`day:${d}`}
                disabled={!open}
                onClick={() => onPick(d)}
                aria-label={`${dateLong(d, false)}${n ? `: ${n} ${n === 1 ? 'prayer' : 'prayers'} ticked` : ''}`}
                className="flex h-[60px] flex-col items-center justify-center gap-[9px] rounded-2xl transition-colors duration-200 enabled:hover:bg-page/70 enabled:active:bg-page disabled:opacity-40"
                style={picked ? { boxShadow: 'inset 0 0 0 1.5px var(--color-line)' } : undefined}
              >
                <span
                  className={`grid h-[22px] min-w-[22px] place-items-center rounded-full px-1 text-[13px] leading-none tabular-nums ${
                    isToday ? 'bg-ink-soft/85 font-semibold text-white' : open ? 'text-ink' : 'text-ink-soft'
                  }`}
                >
                  {Number(d.slice(8))}
                </span>
                {/* the same height whether there are dots or not, so the days line up */}
                <span className="flex h-[5px] gap-[2.5px]" aria-hidden="true">
                  {mine &&
                    Array.from({ length: n }, (_, i) => <span key={i} className="h-[5px] w-[5px] rounded-full" style={{ background: TONE[mine].main }} />)}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
