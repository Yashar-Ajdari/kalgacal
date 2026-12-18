import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Heart } from '../components/Heart'
import { HomeButton } from '../components/HomeButton'
import { START, addDays, addMonths, daysInMonth, monthOf, parseDay, prefetchPrayers, usePrayers, useToday } from '../lib/prayers'
import { DayView } from './prayers/DayView'
import { MonthView } from './prayers/MonthView'
import { YearView, monthsOf } from './prayers/YearView'
import { isZooming, slideAway, slideIn, useGestures, zoomLevel, type Gestures } from './prayers/motion'
import './prayers/prayers.css'

// Our prayer tracker, opened by tapping the prayer mats in the room.
//
//   Day:   my five prayers, big, to tick off; the other person's underneath, smaller, just
//          to see. Always opens on today (UK time) and moves on by itself at midnight.
//   Month: a calendar; each day shows how many we each prayed. Tap a day to open it.
//   Year:  every day of the year as a little square. Tap a month to open it.
//
// Switch with Day / Month / Year at the top, or pinch on a phone; it zooms like a calendar
// app. Arrows, a sideways swipe or the ← → keys go to the day (or month, or year) before or
// after. Nothing before the start date in src/config.ts is shown, and nothing after today.

type Level = 'day' | 'month' | 'year'
const DEPTH: Record<Level, number> = { year: 0, month: 1, day: 2 }
const pad = (n: number) => String(n).padStart(2, '0')

export function Prayers() {
  const today = useToday()
  const [level, setLevel] = useState<Level>('day')
  // the day picked, or null to stay on today (so it moves on at midnight)
  const [picked, setPicked] = useState<string | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const mover = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)

  const started = today >= START
  const within = (d: string) => (d < START ? START : d > today ? today : d)
  const focus = within(picked ?? today)
  const month = monthOf(focus)
  const year = focus.slice(0, 4)
  const open = (m: string) => m >= monthOf(START) && m <= monthOf(today)

  const v = usePrayers(!started ? [] : level === 'year' ? monthsOf(year).filter(open) : [month])
  // the rest of this year (and the month before) fetched ahead, so moving around is instant
  const ahead = [...monthsOf(year), addMonths(month, -1)].filter(open).join(',')
  useEffect(() => {
    if (ahead) prefetchPrayers(ahead.split(','))
  }, [ahead])

  const pick = (d: string) => setPicked(d >= today ? null : within(d))
  /** the same date in another month, as near as it can be */
  const sameDayIn = (m: string) => within(`${m}-${pad(Math.min(Number(focus.slice(8)), daysInMonth(m)))}`)
  /** a month's day to open: the one we're on, today, or the same date */
  const dayIn = (m: string) => (m === month ? focus : m === monthOf(today) ? today : sameDayIn(m))

  /** where the arrows go: the day, month or year before (-1) or after (1), if there is one */
  const next = (dir: -1 | 1): string | null => {
    if (level === 'day') {
      const d = addDays(focus, dir)
      return d < START || d > today ? null : d
    }
    if (level === 'month') {
      const m = addMonths(month, dir)
      return open(m) ? sameDayIn(m) : null
    }
    const y = String(Number(year) + dir)
    return y < START.slice(0, 4) || y > today.slice(0, 4) ? null : sameDayIn(`${y}-${focus.slice(5, 7)}`)
  }

  const step = (dir: -1 | 1) => {
    const d = next(dir)
    if (!d || isZooming()) return
    flushSync(() => pick(d))
    if (mover.current) slideIn(mover.current, dir)
  }
  const toToday = () => {
    if (isZooming()) return
    flushSync(() => setPicked(null))
    if (mover.current) slideIn(mover.current, 1)
  }

  /** zoom to another level, landing on `to` (a day) */
  const zoomTo = (lvl: Level, to = focus) => {
    if (lvl === level || isZooming() || !stage.current) return
    const dir = DEPTH[lvl] > DEPTH[level] ? 'in' : 'out'
    const finer = dir === 'in' ? lvl : level
    const key = finer === 'day' ? `day:${to}` : `month:${monthOf(to)}`
    zoomLevel(dir, key, stage.current, top.current, () => {
      setLevel(lvl)
      pick(to)
      window.scrollTo(0, 0)
    })
  }

  // swipes and pinches (the handlers always see the latest state)
  const gestures = useRef<Gestures>(null!)
  gestures.current = {
    canStep: (dir) => next(dir) !== null,
    step: (dir, dx) => {
      const d = next(dir)
      if (d && mover.current && !isZooming()) slideAway(mover.current, dir, dx, () => pick(d))
    },
    canZoom: (dir) => (dir === 'in' ? level !== 'day' : level !== 'year'),
    zoom: (dir, x, y) => {
      if (dir === 'out') return zoomTo(level === 'day' ? 'month' : 'year')
      // zoom into whatever's between the fingers, if it can be opened
      const hit = document.elementFromPoint(x, y)?.closest<HTMLButtonElement>(level === 'year' ? '[data-pt^="month:"]' : '[data-pt^="day:"]')
      const there = hit && !hit.disabled ? hit.dataset.pt!.split(':')[1] : null
      if (level === 'year') zoomTo('month', there ? dayIn(there) : focus)
      else zoomTo('day', there ?? focus)
    },
  }
  useGestures(stage, mover, gestures, started)

  // ← → on a keyboard
  const keys = useRef(step)
  keys.current = step
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      if (e.key === 'ArrowLeft') keys.current(-1)
      else if (e.key === 'ArrowRight') keys.current(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const prev = next(-1) ? () => step(-1) : undefined
  const after = next(1) ? () => step(1) : undefined

  return (
    <div
      className="mx-auto min-h-dvh max-w-3xl"
      style={{
        paddingTop: 'max(env(safe-area-inset-top), 0.75rem)',
        paddingBottom: 'max(env(safe-area-inset-bottom), 1.5rem)',
        paddingLeft: 'max(env(safe-area-inset-left), 1rem)',
        paddingRight: 'max(env(safe-area-inset-right), 1rem)',
      }}
    >
      <div ref={top} className="grid grid-cols-[44px_1fr_44px] items-center gap-2 sm:grid-cols-[7rem_1fr_7rem]">
        <HomeButton compact />
        {started ? <Levels level={level} onChange={(l) => zoomTo(l)} /> : <span />}
        <span />
      </div>

      {!started ? (
        <NotYet />
      ) : (
        <div ref={stage} className="pt-stage mt-5">
          <div ref={mover} key={level}>
            {level === 'day' && <DayView day={focus} today={today} v={v} onPrev={prev} onNext={after} onToday={toToday} />}
            {level === 'month' && (
              <MonthView
                month={month}
                focus={focus}
                today={today}
                v={v}
                onPrev={prev}
                onNext={after}
                onToday={toToday}
                onPick={(d) => zoomTo('day', d)}
              />
            )}
            {level === 'year' && (
              <YearView year={year} today={today} v={v} onPrev={prev} onNext={after} onToday={toToday} onPick={(m) => zoomTo('month', dayIn(m))} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** Day / Month / Year, with a little pill that slides across. */
function Levels({ level, onChange }: { level: Level; onChange: (l: Level) => void }) {
  const all: [Level, string][] = [
    ['day', 'Day'],
    ['month', 'Month'],
    ['year', 'Year'],
  ]
  const at = all.findIndex(([l]) => l === level)
  return (
    <div className="relative mx-auto grid w-full max-w-[16.5rem] grid-cols-3 rounded-full bg-line/80 p-1">
      <span
        className="absolute top-1 bottom-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-card shadow-soft transition-transform duration-300 ease-gentle"
        style={{ transform: `translateX(${at * 100}%)` }}
        aria-hidden="true"
      />
      {all.map(([l, label]) => (
        <button
          key={l}
          type="button"
          aria-pressed={level === l}
          onClick={() => onChange(l)}
          className={`relative h-10 rounded-full text-[15px] transition-colors duration-300 ${level === l ? 'text-ink' : 'text-ink-soft hover:text-ink'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

/** Before the start date: nothing to tick yet. */
function NotYet() {
  const start = parseDay(START).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section className="mx-auto mt-10 max-w-sm animate-fade-in rounded-[28px] bg-card px-6 py-8 text-center shadow-soft">
      <Heart className="mx-auto mb-3 text-pink" size={18} />
      <h1 className="text-[24px] font-medium">Our prayers</h1>
      <p className="mt-2 text-ink">Our prayer tracker begins on {start}.</p>
      <p className="mt-1 text-[15px] text-ink-soft">Until then, our mats are resting.</p>
    </section>
  )
}
