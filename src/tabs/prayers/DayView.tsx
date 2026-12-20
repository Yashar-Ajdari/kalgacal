import type { MouseEvent } from 'react'
import { Heart } from '../../components/Heart'
import { ALL_FIVE, PRAYERS, STARTS, addDays, countsFor, parseDay, togglePrayer, type PrayersView, type Who } from '../../lib/prayers'
import { calm } from './motion'
import { Problems, SaveNote, Stepper, TONE, Tick, TodayButton, dateLong } from './parts'

// One day: my five prayers, big, to tick off. Just mine: the other person's only show
// underneath (smaller, just to see) if they've chosen to share them. No counts or scores, only
// a little heart once all five are done. Before someone's own start date their card is empty:
// no circles, just a note of when they begin.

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
  // (if my profile can't be found: an empty card, nothing to tick)
  const main: Who = v.mine ?? 'green'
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
      <Mine key={`m${day}`} who={main} name={v.names[main]} bits={v.mine ? m[main] : 0} day={day} canTick={ready && v.mine === main} ready={ready} />
      {v.theirs && <Theirs key={`t${day}`} who={v.theirs} name={v.names[v.theirs]} bits={m[v.theirs]} day={day} ready={ready} />}
      <SaveNote at={v.saveFailedAt} />
    </div>
  )
}

/** "From 1 January" (with the year too, if it's not the same year as the day). */
const fromLabel = (who: Who, day: string) =>
  `From ${parseDay(STARTS[who]).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(STARTS[who].slice(0, 4) !== day.slice(0, 4) && { year: 'numeric' }) })}`

/** My five prayers: a big row each, the whole row a tap target. */
function Mine({ who, name, bits, day, canTick, ready }: { who: Who; name: string; bits: number; day: string; canTick: boolean; ready: boolean }) {
  const active = countsFor(who, day)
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
        {active ? <AllFive on={bits === ALL_FIVE} who={who} /> : <span className="text-[14px] text-ink-soft">{fromLabel(who, day)}</span>}
      </header>
      {active ? (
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
      ) : (
        // not started yet: the five names, faded, with nothing to tick
        <ul className="opacity-45">
          {PRAYERS.map((p) => (
            <li key={p} className="flex h-[62px] items-center pl-3.5 font-serif text-[20px] text-ink-soft">
              {p}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** The other person's day, when they share it: smaller, just to see. */
function Theirs({ who, name, bits, day, ready }: { who: Who; name: string; bits: number; day: string; ready: boolean }) {
  if (!countsFor(who, day)) {
    // not started yet: just their name and when they begin
    return (
      <section className="mt-4 rounded-[24px] bg-card/60 px-3 py-2.5 shadow-soft" aria-label={`${name}'s prayers: ${fromLabel(who, day)}`}>
        <header className="flex items-center justify-between px-1.5">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full opacity-60" style={{ background: TONE[who].main }} />
            <span className="font-serif text-[15px] text-ink-soft">{name}</span>
          </span>
          <span className="text-[13px] text-ink-soft">{fromLabel(who, day)}</span>
        </header>
      </section>
    )
  }
  return (
    <section className="mt-4 rounded-[24px] bg-card/75 px-3 pt-2.5 pb-3 shadow-soft" aria-label={`${name}'s prayers`}>
      <header className="flex items-center justify-between px-1.5">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: TONE[who].main }} />
          <span className="font-serif text-[15px]">{name}</span>
        </span>
        <AllFive on={bits === ALL_FIVE} who={who} small />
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

/** A little heart, once all five are done (and nothing at all before that). */
function AllFive({ on, who, small = false }: { on: boolean; who: Who; small?: boolean }) {
  return (
    <span
      className={`grid place-items-center transition duration-500 ease-gentle ${on ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}`}
      role="img"
      aria-label="All five"
      aria-hidden={!on}
    >
      <Heart size={small ? 12 : 15} className={who === 'green' ? 'text-green' : 'text-pink'} />
    </span>
  )
}
