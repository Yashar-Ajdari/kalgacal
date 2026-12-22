import { useRef } from 'react'
import { Heart } from '../../components/Heart'
import { daysOf, parseDay } from '../../lib/prayers'
import type { Entry, TogetherView } from '../../lib/together'
import { Stepper, TodayButton, dateLong, monthName } from '../prayers/parts'
import { useDragSelect } from './dragSelect'
import { Legend, Problems, counts } from './parts'

// A month of our together calendar. Days we were together are blue (days in a row join up
// into a ribbon), extra special days have a little red heart, and a tiny dot means there's a
// journal entry. Tap days to choose them (tap again to let go), or drag across a few
// (dragSelect.ts: on a phone, hold a day until it gives a soft pop, then slide). Days before we met are faded and
// can't be chosen.

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

type Props = {
  month: string
  today: string
  v: TogetherView
  chosen: string[]
  onTap: (day: string) => void
  /** after dragging across days: everything chosen now */
  onChoose: (days: string[]) => void
  onPrev?: () => void
  onNext?: () => void
  onToday: () => void
}

export function MonthView({ month, today, v, chosen, onTap, onChoose, onPrev, onNext, onToday }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const drag = useRef({ chosen, onChoose })
  drag.current = { chosen, onChoose }
  useDragSelect(grid, drag)

  const lead = (parseDay(`${month}-01`).getDay() + 6) % 7 // weeks start on Monday
  const days = daysOf(month)
  const isTogether = (d: string) => counts(d) && v.entry(d).together
  const together = days.filter(isTogether).length

  return (
    <div className="mx-auto w-full max-w-md">
      <Stepper
        title={monthName(month)}
        under={
          month !== today.slice(0, 7) ? (
            <TodayButton onClick={onToday} />
          ) : v.status === 'ready' && together > 0 ? (
            `Together ${together} ${together === 1 ? 'day' : 'days'} this month`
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

      <div data-pt-frame className={`rounded-[28px] bg-card px-1.5 pt-2 pb-1.5 shadow-soft transition-opacity duration-500 ${v.status === 'ready' ? '' : 'opacity-60'}`}>
        <div className="grid grid-cols-7 pb-1 text-center text-[12px] text-ink-soft" aria-hidden="true">
          {WEEKDAYS.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
        {/* (no text highlight or "copy" menu when a day is held on a phone) */}
        <div ref={grid} className="grid grid-cols-7 select-none [-webkit-touch-callout:none]">
          {Array.from({ length: lead }, (_, i) => (
            <span key={`x${i}`} />
          ))}
          {days.map((d, i) => {
            const col = (lead + i) % 7
            const on = isTogether(d)
            return (
              <Day
                key={d}
                day={d}
                entry={counts(d) ? v.entry(d) : null}
                joinLeft={on && col > 0 && i > 0 && isTogether(days[i - 1])}
                joinRight={on && col < 6 && i < days.length - 1 && isTogether(days[i + 1])}
                isToday={d === today}
                chosen={chosen.includes(d)}
                onTap={() => onTap(d)}
              />
            )
          })}
        </div>
      </div>
      <Legend journal />
    </div>
  )
}

/** One day in the month: its date, a blue ribbon if we were together, a heart, a journal dot. */
function Day({
  day,
  entry,
  joinLeft,
  joinRight,
  isToday,
  chosen,
  onTap,
}: {
  day: string
  /** null = before we met: faded, nothing to choose */
  entry: Entry | null
  joinLeft: boolean
  joinRight: boolean
  isToday: boolean
  chosen: boolean
  onTap: () => void
}) {
  const wrote = !!entry && entry.note.trim() !== ''
  const r = (joined: boolean) => (joined ? '0' : '19px')
  const label = [dateLong(day, true), entry?.together && 'together', entry?.special && 'extra special', wrote && 'has a journal entry']
    .filter(Boolean)
    .join(', ')
  return (
    <button
      type="button"
      data-pt={`day:${day}`}
      aria-pressed={chosen}
      aria-label={label}
      disabled={!entry}
      onClick={onTap}
      className="group relative h-[60px] rounded-2xl outline-none focus-visible:bg-page disabled:opacity-40"
    >
      {entry?.together && (
        <span
          className="absolute top-[7px] h-[38px] bg-together"
          style={{
            left: joinLeft ? 0 : 'calc(50% - 19px)',
            right: joinRight ? 0 : 'calc(50% - 19px)',
            borderRadius: `${r(joinLeft)} ${r(joinRight)} ${r(joinRight)} ${r(joinLeft)}`,
          }}
          aria-hidden="true"
        />
      )}
      {entry && (
        // the soft ring that spreads out when a day is held to start choosing (dragSelect.ts)
        <span
          data-halo
          className="pointer-events-none absolute top-[7px] left-1/2 h-[38px] w-[38px] -translate-x-1/2 rounded-full bg-ink/20 opacity-0"
          aria-hidden="true"
        />
      )}
      <span
        data-face
        className={`absolute top-[7px] left-1/2 grid h-[38px] w-[38px] -translate-x-1/2 place-items-center rounded-full text-[15px] tabular-nums transition duration-200 ease-gentle ${
          isToday ? 'bg-ink-soft/85 font-semibold text-white' : entry ? 'text-ink group-hover:bg-ink/5' : 'text-ink-soft'
        } ${entry ? 'group-active:scale-95' : ''}`}
        style={chosen ? { boxShadow: '0 0 0 2px var(--color-card), 0 0 0 3.5px rgb(74 67 64 / 0.6)' } : undefined}
        aria-hidden="true"
      >
        {Number(day.slice(8))}
      </span>
      <span className="absolute inset-x-0 top-[48px] flex h-[10px] items-center justify-center gap-[3px]" aria-hidden="true">
        {entry?.special && <Heart className="text-special" size={11} />}
        {wrote && <span className="h-[4px] w-[4px] rounded-full bg-ink-soft/55" />}
      </span>
    </button>
  )
}
