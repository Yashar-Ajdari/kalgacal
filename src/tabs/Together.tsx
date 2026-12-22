import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { HomeButton } from '../components/HomeButton'
import { addMonths, monthOf, useToday } from '../lib/prayers'
import { useTogether } from '../lib/together'
import { isZooming, slideAway, slideIn, useGestures, zoomLevel, type Gestures } from './prayers/motion'
import { Levels } from './prayers/parts'
import { DayPanel } from './together/DayPanel'
import { MonthView } from './together/MonthView'
import { FIRST_MONTH } from './together/parts'
import { YearView } from './together/YearView'

// Our "together" calendar, opened by tapping the calendar on the wall in the room.
//
//   Month: days we were together are blue, extra special ones have a red heart. Tap days to
//          choose them (tap again to let go), or drag across a few (on a phone: hold one till it
//          gives a soft pop, then slide; the month stays put meanwhile), then mark them underneath: Together, or Special. With just one day chosen, its journal is there too, to write what we did.
//   Year:  the whole year at a glance. Tap a month to open it.
//
// Switch with Month / Year at the top, or pinch on a phone: it zooms just like the prayer
// tracker. Arrows, a sideways swipe or the ← → keys go to the month (or year) before or after.
// It all starts on the day we met (MET in src/config.ts): nothing before it.

type Level = 'month' | 'year'
const LEVELS: [Level, string][] = [
  ['month', 'Month'],
  ['year', 'Year'],
]
const notBeforeWeMet = (m: string) => (m < FIRST_MONTH ? FIRST_MONTH : m)
/** a phone or tablet (a finger, not a mouse), for how the hint is worded */
const touchFirst = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

export function Together() {
  const today = useToday()
  const v = useTogether()
  const [level, setLevel] = useState<Level>('month')
  // the month open (in the year view: the month we came from, which says which year it is)
  const [month, setMonth] = useState(() => notBeforeWeMet(monthOf(today)))
  const [chosen, setChosen] = useState<string[]>([])
  const stage = useRef<HTMLDivElement>(null)
  const mover = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const year = month.slice(0, 4)

  /** where the arrows go: the month (or year) before (-1) or after (1), if there is one */
  const next = (dir: -1 | 1): (() => void) | null => {
    if (level === 'month') {
      const m = addMonths(month, dir)
      return m < FIRST_MONTH ? null : () => setMonth(m)
    }
    const y = String(Number(year) + dir)
    return y < FIRST_MONTH.slice(0, 4) ? null : () => setMonth(notBeforeWeMet(`${y}${month.slice(4)}`))
  }

  const step = (dir: -1 | 1) => {
    const go = next(dir)
    if (!go || isZooming()) return
    flushSync(go)
    if (mover.current) slideIn(mover.current, dir)
  }
  const toToday = () => {
    const now = monthOf(today)
    if (isZooming() || now === month) return
    flushSync(() => setMonth(now))
    if (mover.current) slideIn(mover.current, now > month ? 1 : -1)
  }

  /** zoom in to a month (`to`), or out to its year */
  const zoomTo = (lvl: Level, to = month) => {
    if (lvl === level || isZooming() || !stage.current) return
    zoomLevel(lvl === 'month' ? 'in' : 'out', `month:${to}`, stage.current, top.current, () => {
      setLevel(lvl)
      setMonth(to)
      if (lvl === 'year') setChosen([]) // (a journal being written is saved as it closes)
      window.scrollTo(0, 0)
    })
  }

  const toggle = (d: string) => setChosen((c) => (c.includes(d) ? c.filter((x) => x !== d) : [...c, d].sort()))

  // swipes and pinches (the handlers always see the latest state)
  const gestures = useRef<Gestures>(null!)
  gestures.current = {
    canStep: (dir) => next(dir) !== null,
    step: (dir, dx) => {
      const go = next(dir)
      if (go && mover.current && !isZooming()) slideAway(mover.current, dir, dx, go)
    },
    canZoom: (dir) => (dir === 'in' ? level === 'year' : level === 'month'),
    zoom: (dir, x, y) => {
      if (dir === 'out') return zoomTo('year')
      // zoom into the month between the fingers, if it can be opened
      const hit = document.elementFromPoint(x, y)?.closest<HTMLButtonElement>('[data-pt^="month:"]')
      zoomTo('month', hit && !hit.disabled ? hit.dataset.pt!.slice('month:'.length) : month)
    },
  }
  useGestures(stage, mover, gestures, true)

  // ← → on a keyboard (not while writing); Esc lets go of the chosen days
  const keys = useRef({ step, clear: () => setChosen([]) })
  keys.current = { step, clear: () => setChosen([]) }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      if ((e.target as HTMLElement | null)?.closest?.('textarea, input')) return
      if (e.key === 'ArrowLeft') keys.current.step(-1)
      else if (e.key === 'ArrowRight') keys.current.step(1)
      else if (e.key === 'Escape') keys.current.clear()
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
      <h1 className="sr-only">Our together calendar</h1>
      <div ref={top} className="grid grid-cols-[44px_1fr_44px] items-center gap-2 sm:grid-cols-[7rem_1fr_7rem]">
        <HomeButton compact />
        <Levels all={LEVELS} level={level} onChange={(l) => zoomTo(l)} />
        <span />
      </div>

      {/* swipes and pinches land here; the chosen days' panel is below it, so writing isn't disturbed */}
      <div ref={stage} className="pt-stage mt-5">
        <div ref={mover} key={level}>
          {level === 'month' ? (
            <MonthView
              month={month}
              today={today}
              v={v}
              chosen={chosen}
              onTap={toggle}
              onChoose={setChosen}
              onPrev={prev}
              onNext={after}
              onToday={toToday}
            />
          ) : (
            <YearView year={year} today={today} v={v} onPrev={prev} onNext={after} onToday={toToday} onPick={(m) => zoomTo('month', m)} />
          )}
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        {level === 'month' &&
          (chosen.length ? (
            <DayPanel chosen={chosen} v={v} thisYear={today.slice(0, 4)} onDone={() => setChosen([])} />
          ) : (
            <p className="mt-6 text-center text-[14px] text-ink-soft">
              {touchFirst
                ? 'Tap a day to write about it. To choose a few, hold one for a moment and slide across.'
                : 'Click a day to write about it, or drag across a few to choose them.'}
            </p>
          ))}
        <SaveNote at={v.saveFailedAt} />
      </div>
    </div>
  )
}

/** A note for a few seconds when a mark couldn't be saved (it's already been put back). */
function SaveNote({ at }: { at: number }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!at || Date.now() - at > 6000) return
    setShown(at)
    const t = window.setTimeout(() => setShown(0), 6000)
    return () => window.clearTimeout(t)
  }, [at])
  if (!shown) return null
  return (
    <p className="mt-3 animate-fade-in text-center text-[14px] text-ink-soft" role="status">
      That didn't save. Check the connection and try again.
    </p>
  )
}
