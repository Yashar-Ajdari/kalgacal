import { Heart } from '../../components/Heart'
import { daysOf, parseDay } from '../../lib/prayers'
import type { TogetherView } from '../../lib/together'
import { Stepper, TodayButton, monthName } from '../prayers/parts'
import { monthsOf } from '../prayers/YearView'
import { FIRST_MONTH, Legend, Problems, counts } from './parts'

// A whole year of our together calendar at a glance: every day a little square, blue when we
// were together (days in a row join up, like in the month), with a red heart on the extra
// special ones. Tap a month to open it. Months before we met can't be opened, and the days
// before we met are left pale.

type Props = {
  year: string
  today: string
  v: TogetherView
  onPrev?: () => void
  onNext?: () => void
  onToday: () => void
  onPick: (month: string) => void
}

const ON = '#f1e8e0' // a day
const OFF = '#f8f3ee' // a day before we met

export function YearView({ year, today, v, onPrev, onNext, onToday, onPick }: Props) {
  const all = monthsOf(year)
  const isTogether = (d: string) => counts(d) && v.entry(d).together
  const together = all.reduce((n, m) => n + daysOf(m).filter(isTogether).length, 0)

  return (
    <div className="mx-auto w-full max-w-md sm:max-w-3xl">
      <div className="mx-auto max-w-md">
        <Stepper
          title={year}
          under={
            year !== today.slice(0, 4) ? (
              <TodayButton onClick={onToday} />
            ) : v.status === 'ready' && together > 0 ? (
              `Together ${together} ${together === 1 ? 'day' : 'days'} this year`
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
          <MiniMonth key={m} month={m} today={today} v={v} isTogether={isTogether} onPick={() => onPick(m)} />
        ))}
      </div>
      <Legend journal={false} />
    </div>
  )
}

function MiniMonth({
  month,
  today,
  v,
  isTogether,
  onPick,
}: {
  month: string
  today: string
  v: TogetherView
  isTogether: (day: string) => boolean
  onPick: () => void
}) {
  const lead = (parseDay(`${month}-01`).getDay() + 6) % 7
  const days = daysOf(month)
  const open = month >= FIRST_MONTH
  const isNow = month === today.slice(0, 7)
  const together = days.filter(isTogether).length
  const r = (joined: boolean) => (joined ? '0' : '3px')
  return (
    <button
      type="button"
      data-pt={`month:${month}`}
      disabled={!open}
      onClick={onPick}
      aria-label={`${monthName(month)}${together ? `: together ${together} ${together === 1 ? 'day' : 'days'}` : ''}`}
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
        {days.map((d, i) => {
          const col = (lead + i) % 7
          const on = isTogether(d)
          // reaching halfway into the 2px gap either side joins it up with its neighbours
          const joinLeft = on && col > 0 && i > 0 && isTogether(days[i - 1])
          const joinRight = on && col < 6 && i < days.length - 1 && isTogether(days[i + 1])
          return (
            <span key={d} className="relative grid aspect-square place-items-center rounded-[3px]" style={{ background: counts(d) ? ON : OFF }}>
              {on && (
                <span
                  className="absolute inset-y-0 bg-together"
                  style={{
                    left: joinLeft ? -1 : 0,
                    right: joinRight ? -1 : 0,
                    borderRadius: `${r(joinLeft)} ${r(joinRight)} ${r(joinRight)} ${r(joinLeft)}`,
                  }}
                />
              )}
              {counts(d) && v.entry(d).special && <Heart className="relative text-special" size="82%" />}
              {d === today && <span className="absolute inset-0 rounded-[3px]" style={{ boxShadow: '0 0 0 1.25px rgb(138 128 123 / .7)' }} />}
            </span>
          )
        })}
      </span>
    </button>
  )
}
