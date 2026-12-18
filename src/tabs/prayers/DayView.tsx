import type { MouseEvent } from 'react'
import { Heart } from '../../components/Heart'
import { PRAYERS, addDays, countOf, togglePrayer, type PrayersView, type Who } from '../../lib/prayers'
import { calm } from './motion'
import { Problems, SaveNote, Stepper, TONE, Tick, TodayButton, dateLong } from './parts'

// One day: my five prayers, big, to tick off; the other person's underneath, smaller and
// just to see. (If my profile can't be found, both are shown just to see.)

type Props = {
  day: string
  today: string
  v: PrayersView
  onPrev?: () => void
  onNext?: () => void
  onToday: () => void
}

export function DayView({ day, today, v, onPrev, onNext, onToday }: Props) {
  const m = v.marks(day)
  const main: Who = v.mine ?? 'green'
  const other: Who = main === 'green' ? 'pink' : 'green'
  const ready = v.status === 'ready'

  return (
    <div className="mx-auto w-full max-w-md" data-pt-frame>
      <Stepper
        title={dateLong(day, day.slice(0, 4) !== today.slice(0, 4))}
        under={
          day === today ? (
            'Today'
          ) : (
            <span className="flex items-center gap-2.5">
              {day === addDays(today, -1) && <span>Yesterday</span>}
              <TodayButton onClick={onToday} />
            </span>
          )
        }
        prevLabel="The day before"
        nextLabel="The day after"
        onPrev={onPrev}
        onNext={onNext}
      />
      <div className="mt-3">
        <Problems v={v} />
      </div>
      {/* keyed by day: a new day's circles just appear, only real taps animate */}
      <Mine key={`m${day}`} who={main} name={v.names[main]} bits={m[main]} day={day} canTick={ready && v.mine === main} ready={ready} />
      <Theirs key={`t${day}`} who={other} name={v.names[other]} bits={m[other]} ready={ready} />
      <SaveNote at={v.saveFailedAt} />
    </div>
  )
}

/** My five prayers: a big row each, the whole row a tap target. */
function Mine({ who, name, bits, day, canTick, ready }: { who: Who; name: string; bits: number; day: string; canTick: boolean; ready: boolean }) {
  const n = countOf(bits)
  const tap = (i: number, e: MouseEvent<HTMLButtonElement>) => {
    const on = (bits & (1 << i)) === 0
    togglePrayer(day, i)
    // a tiny, gentle pop
    const tick = e.currentTarget.querySelector('.pt-tick')
    if (tick && !calm()) {
      tick.animate(
        on
          ? [{ transform: 'scale(1)' }, { transform: 'scale(.84)', offset: 0.3 }, { transform: 'scale(1.06)', offset: 0.7 }, { transform: 'scale(1)' }]
          : [{ transform: 'scale(1)' }, { transform: 'scale(.92)', offset: 0.4 }, { transform: 'scale(1)' }],
        { duration: on ? 380 : 260, easing: 'ease-out' },
      )
    }
  }

  return (
    <section className="rounded-[28px] bg-card p-2 shadow-soft" aria-label={`${name}'s prayers`}>
      <header className="flex items-center justify-between px-3 pt-1.5 pb-1">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: TONE[who].main }} />
          <span className="font-serif text-[17px]">{name}</span>
        </span>
        <Count n={n} who={who} />
      </header>
      <ul className={`transition-opacity duration-500 ${ready ? '' : 'opacity-50'}`}>
        {PRAYERS.map((p, i) => {
          const on = (bits & (1 << i)) !== 0
          return (
            <li key={p}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={p}
                disabled={!canTick}
                onClick={(e) => tap(i, e)}
                className="flex h-[62px] w-full items-center justify-between rounded-[20px] pr-2.5 pl-3.5 text-left transition-colors duration-200 enabled:hover:bg-page/70 enabled:active:bg-page"
              >
                <span className="font-serif text-[20px] text-ink">{p}</span>
                <Tick on={on} who={who} size={40} />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The other person's day: smaller, just to see. */
function Theirs({ who, name, bits, ready }: { who: Who; name: string; bits: number; ready: boolean }) {
  const n = countOf(bits)
  return (
    <section className="mt-4 rounded-[24px] bg-card/75 px-3 pt-2.5 pb-3 shadow-soft" aria-label={`${name}'s prayers: ${n} of 5`}>
      <header className="flex items-center justify-between px-1.5">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: TONE[who].main }} />
          <span className="font-serif text-[15px]">{name}</span>
        </span>
        <Count n={n} who={who} small />
      </header>
      <ul className={`mt-2 grid grid-cols-5 transition-opacity duration-500 ${ready ? '' : 'opacity-50'}`}>
        {PRAYERS.map((p, i) => {
          const on = (bits & (1 << i)) !== 0
          return (
            <li key={p} className="flex flex-col items-center gap-1" aria-label={`${p}: ${on ? 'prayed' : 'not yet'}`}>
              <Tick on={on} who={who} size={26} quiet />
              <span className="text-[12px] text-ink-soft" aria-hidden="true">
                {p}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Count({ n, who, small = false }: { n: number; who: Who; small?: boolean }) {
  if (n === 5) {
    return (
      <span className={`flex items-center gap-1.5 text-ink-soft ${small ? 'text-[13px]' : 'text-[14px]'}`}>
        All five <Heart size={small ? 11 : 13} className={who === 'green' ? 'text-green' : 'text-pink'} />
      </span>
    )
  }
  return <span className={`text-ink-soft tabular-nums ${small ? 'text-[13px]' : 'text-[14px]'}`}>{n} of 5</span>
}
