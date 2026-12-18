import { useEffect, useState, type ReactNode } from 'react'
import { Heart } from '../components/Heart'
import { MatHeart } from '../home/art/MatHeart'
import { heartPath, useNow, useUid } from '../home/art/kit'
import {
  ALL_FIVE,
  PRAYERS,
  START,
  addDays,
  leaveQuote,
  takeDownQuote,
  addMonths,
  countOf,
  dayKey,
  daysInMonth,
  monthOf,
  parseDay,
  retryPrayers,
  togglePrayer,
  usePrayers,
  type PrayersView,
  type Quote,
  type Who,
} from '../lib/prayers'

// Our prayer tracker, opened from the prayer mats in the room.
//
//   Day:   both of our five prayers for one day. Each of us ticks off our own; the other's
//          show alongside. The big heart fills in just like the one on the mats. Below (or
//          beside, on a laptop): the quotes we've left on that day, and a way to leave one.
//   Month: a calendar with a little heart on every day, each half filled as far as that
//          person got, and a gold dot on days with a quote. Tap a day to see it.
//   Year:  every month at a glance. Tap a month to see it.
//
// Yashar (green) is always on the left and Mariam (pink) on the right, like our mats.
// Nothing before the start date in src/config.ts is ever shown, and nothing after today.

type View = 'day' | 'month' | 'year'

const TONE: Record<Who, { main: string; deep: string; soft: string; rgb: string }> = {
  green: { main: '#9dc3a0', deep: '#6fa076', soft: '#e3efe4', rgb: '157 195 160' },
  pink: { main: '#e9a6b8', deep: '#d7849b', soft: '#f8e3e9', rgb: '233 166 184' },
}
const SIDES: Who[] = ['green', 'pink']
const GOLD_LINE = '#e2c38d'
const GOLD_DOT = '#d4ae6a'

const longDay = (d: string, withYear: boolean) =>
  parseDay(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(withYear && { year: 'numeric' }) })
const monthName = (m: string, withYear = true) =>
  parseDay(`${m}-01`).toLocaleDateString('en-GB', { month: 'long', ...(withYear && { year: 'numeric' }) })

export function Prayers() {
  const today = dayKey(useNow())
  const [view, setView] = useState<View>('day')
  const [focus, setFocus] = useState(today)

  if (today < START) return <NotYet />

  const clamp = (d: string) => (d < START ? START : d > today ? today : d)
  const day = clamp(focus)
  // moving to another month or year: today if it's this one, otherwise its first day we can show
  const focusMonth = (m: string) => setFocus(m === monthOf(today) ? today : clamp(`${m}-01`))
  const focusYear = (y: string) => setFocus(y === today.slice(0, 4) ? today : clamp(`${y}-01-01`))

  return (
    <section className="mx-auto w-full max-w-2xl pb-4 lg:max-w-4xl">
      <h1 className="mb-4 flex items-center justify-center gap-2 text-[26px] font-medium">
        Our prayers <Heart className="text-pink" size={13} />
      </h1>
      <Tabs view={view} onChange={setView} />
      <div key={view} className="mt-5 animate-fade-in">
        {view === 'day' && <DayView day={day} today={today} onDay={setFocus} />}
        {view === 'month' && (
          <MonthView
            month={monthOf(day)}
            today={today}
            onMonth={focusMonth}
            onPick={(d) => {
              setFocus(d)
              setView('day')
            }}
          />
        )}
        {view === 'year' && (
          <YearView
            year={day.slice(0, 4)}
            today={today}
            onYear={focusYear}
            onPick={(m) => {
              focusMonth(m)
              setView('month')
            }}
          />
        )}
      </div>
    </section>
  )
}

/* ---- day ------------------------------------------------------------------------------- */

function DayView({ day, today, onDay }: { day: string; today: string; onDay: (d: string) => void }) {
  const v = usePrayers([monthOf(day)])
  const m = v.marks(day)
  const yesterday = addDays(today, -1)
  const label = day === today ? 'Today' : day === yesterday ? 'Yesterday' : longDay(day, day.slice(0, 4) !== today.slice(0, 4))

  const backToToday = (
    <button
      type="button"
      onClick={() => onDay(today)}
      className="mt-1 h-9 rounded-full bg-card px-4 text-[13px] text-ink-soft shadow-soft transition duration-300 ease-gentle hover:text-ink active:scale-[0.97]"
    >
      Back to today
    </button>
  )

  return (
    <div className="mx-auto max-w-lg lg:grid lg:max-w-none lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div>
        <Stepper
          label={label}
          sub={day === today || day === yesterday ? longDay(day, false) : backToToday}
          prevLabel="The day before"
          nextLabel="The day after"
          onPrev={day > START ? () => onDay(addDays(day, -1)) : undefined}
          onNext={day < today ? () => onDay(addDays(day, 1)) : undefined}
        />
        <BigHeart green={countOf(m.green)} pink={countOf(m.pink)} />
        <Problems v={v} />
        <div className={`grid grid-cols-2 gap-3 transition-opacity duration-500 ${v.status === 'ready' ? '' : 'opacity-60'}`}>
          {SIDES.map((who) => (
            <Column key={who} who={who} name={v.names[who]} bits={m[who]} mine={v.mine === who} ready={v.status === 'ready'} day={day} />
          ))}
        </div>
        <SaveNote at={v.saveFailedAt} />
      </div>
      {/* the quotes: under the prayers on a phone, beside them on a laptop */}
      <div className="mt-6 lg:mt-[4.25rem]">
        <Quotes key={day} day={day} today={today} v={v} />
      </div>
    </div>
  )
}

/* ---- quotes ---------------------------------------------------------------------------- */

/** The quotes left on a day, and a way to leave one. */
function Quotes({ day, today, v }: { day: string; today: string; v: PrayersView }) {
  const list = v.quotes(day)
  const [writing, setWriting] = useState(false)
  const [body, setBody] = useState('')
  const [source, setSource] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const tone = v.mine ? TONE[v.mine] : null

  const save = async () => {
    if (!body.trim() || busy) return
    setBusy(true)
    const problem = await leaveQuote(day, body, source)
    setBusy(false)
    if (problem) {
      setNote(problem)
      return
    }
    setBody('')
    setSource('')
    setNote(null)
    setWriting(false)
  }

  return (
    <section className="rounded-[26px] bg-card p-4 pb-3 shadow-soft" aria-label="Quotes">
      <h2 className="flex items-center gap-1.5 px-1 text-[18px] font-medium">
        {day === today ? 'Quotes for today' : 'Quotes for this day'} <Heart size={11} className="text-pink" />
      </h2>

      {v.quotesMissing ? (
        <p className="mt-1.5 px-1 pb-1 text-[14px] text-ink-soft">The quotes aren't set up in Supabase yet.</p>
      ) : (
        <>
          {list.length === 0 && !writing && v.status === 'ready' && (
            <p className="mt-1 px-1 text-[14px] text-ink-soft">A verse, a hadith or a du'a, left here for us both to read.</p>
          )}
          {list.length > 0 && (
            <ul className="mt-3 space-y-2.5">
              {list.map((q) => (
                <QuoteNote key={q.id} q={q} v={v} />
              ))}
            </ul>
          )}

          {writing && tone ? (
            <form
              className="mt-3 space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                void save()
              }}
            >
              <textarea
                dir="auto"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={1000}
                rows={3}
                autoFocus
                aria-label="The quote"
                placeholder="Indeed, with hardship comes ease."
                className="block w-full resize-none rounded-2xl bg-page px-4 py-3 font-serif text-[16px] leading-relaxed text-ink outline-none placeholder:text-ink-soft/60 focus:ring-2"
                style={{ ['--tw-ring-color' as string]: tone.soft }}
              />
              <input
                dir="auto"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                maxLength={120}
                aria-label="Where it's from (if you like)"
                placeholder="Where it's from, if you like: Qur'an 94:6"
                className="block h-11 w-full rounded-2xl bg-page px-4 text-[16px] text-ink outline-none placeholder:text-ink-soft/60 focus:ring-2"
                style={{ ['--tw-ring-color' as string]: tone.soft }}
              />
              {note && <p className="px-1 text-[14px] text-ink-soft">{note}</p>}
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setWriting(false)
                    setNote(null)
                  }}
                  className="h-11 rounded-full px-4 text-[15px] text-ink-soft transition duration-300 hover:text-ink active:scale-[0.97]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!body.trim() || busy}
                  className="h-11 rounded-full px-5 text-[15px] text-ink transition duration-300 active:scale-[0.97] disabled:opacity-50"
                  style={{ background: tone.soft }}
                >
                  {busy ? 'Leaving it…' : 'Leave it here'}
                </button>
              </div>
            </form>
          ) : (
            tone && (
              <button
                type="button"
                onClick={() => setWriting(true)}
                disabled={v.status !== 'ready'}
                className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-[15px] text-ink transition duration-300 ease-gentle active:scale-[0.98] disabled:opacity-50"
                style={{ background: tone.soft }}
              >
                <span aria-hidden="true" className="text-[18px] leading-none">+</span> Leave a quote
              </button>
            )
          )}
        </>
      )}
    </section>
  )
}

function QuoteNote({ q, v }: { q: Quote; v: PrayersView }) {
  const who = v.colorOf(q.user_id)
  const mine = q.user_id === v.myId
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  return (
    <li className="animate-fade-in rounded-2xl bg-[#fcf7f1] px-4 pt-3 pb-2">
      <p className="flex gap-2">
        <span aria-hidden="true" className="-mt-1 font-serif text-[30px] leading-none" style={{ color: who ? TONE[who].main : GOLD_LINE }}>
          “
        </span>
        <span dir="auto" className="min-w-0 flex-1 font-serif text-[16px] leading-relaxed whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">
          {q.body}
        </span>
      </p>
      {q.source && (
        <p dir="auto" className="mt-1 pl-6 text-[13.5px] text-ink-soft [overflow-wrap:anywhere]">
          {q.source}
        </p>
      )}
      <div className="mt-1 flex min-h-9 items-center justify-between gap-2 pl-6 text-[12.5px] text-ink-soft">
        <span className="flex items-center gap-1">
          <Heart size={10} className={who === 'green' ? 'text-green' : 'text-pink'} /> {who ? v.names[who] : ''}
        </span>
        {mine && !asking && (
          <button type="button" onClick={() => setAsking(true)} className="-mr-2 h-9 rounded-full px-2.5 transition hover:text-ink">
            Take it down
          </button>
        )}
      </div>
      {asking && (
        <div className="flex items-center justify-end gap-1 pb-1">
          <span className="mr-auto pl-6 text-[13.5px] text-ink">Take it down?</span>
          <button type="button" onClick={() => setAsking(false)} className="h-10 rounded-full px-3.5 text-[14px] text-ink-soft">
            Keep it
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              const err = await takeDownQuote(q)
              setBusy(false)
              if (err) {
                setProblem(err)
                setAsking(false)
              }
            }}
            className="h-10 rounded-full bg-card px-3.5 text-[14px] text-ink shadow-soft"
          >
            Take it down
          </button>
        </div>
      )}
      {problem && <p className="pb-1.5 pl-6 text-[13px] text-ink-soft">{problem}</p>}
    </li>
  )
}

function Column({ who, name, bits, mine, ready, day }: { who: Who; name: string; bits: number; mine: boolean; ready: boolean; day: string }) {
  const t = TONE[who]
  const n = countOf(bits)
  return (
    <div
      className="rounded-[26px] bg-card p-1.5 pt-3 shadow-soft"
      style={mine ? { boxShadow: `inset 0 0 0 1.5px ${t.soft}, var(--shadow-soft)` } : undefined}
    >
      <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: t.main }} />
          <span className="truncate font-serif text-[17px]">{name}</span>
        </span>
        <span className="shrink-0 text-[13px] text-ink-soft" aria-label={`${n} of 5 prayed`}>
          {n === 5 ? <Heart size={14} className={who === 'green' ? 'text-green' : 'text-pink'} /> : `${n} of 5`}
        </span>
      </div>
      <ul>
        {PRAYERS.map((p, i) => {
          const on = (bits & (1 << i)) !== 0
          const inner = (
            <>
              <span className={`text-[15px] ${mine ? '' : 'text-ink-soft'}`}>{p}</span>
              <Tick on={on} who={who} mine={mine} />
            </>
          )
          return (
            <li key={p}>
              {mine ? (
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`${p}${on ? ', prayed' : ''}`}
                  disabled={!ready}
                  onClick={() => togglePrayer(day, i)}
                  className="flex h-[52px] w-full items-center justify-between rounded-2xl pr-2 pl-2.5 text-left transition-colors duration-300 active:bg-page"
                >
                  {inner}
                </button>
              ) : (
                <div className="flex h-[52px] items-center justify-between pr-2 pl-2.5" aria-label={`${name}, ${p}: ${on ? 'prayed' : 'not yet'}`} role="img">
                  {inner}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Tick({ on, who, mine }: { on: boolean; who: Who; mine: boolean }) {
  const t = TONE[who]
  return (
    <span
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-[background-color,box-shadow,transform] duration-500 ease-gentle"
      style={{
        background: on ? t.main : mine ? '#fff' : 'transparent',
        boxShadow: on ? `0 3px 10px -4px rgb(${t.rgb} / .9)` : `inset 0 0 0 2px ${mine ? t.main : t.soft}`,
        transform: on ? 'scale(1)' : 'scale(.94)',
      }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        className="transition-[opacity,transform] duration-500 ease-gentle"
        style={{ opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(.4)' }}
      >
        <path d="M6.5 12.5l3.6 3.6 7.4-8.2" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

/** The heart from the mats, big: each half filled as far as that person got today. */
function BigHeart({ green, pink }: { green: number; pink: number }) {
  return (
    <div className="pointer-events-none -my-3 flex justify-center">
      <svg viewBox="-92 -60 184 120" width="230" height="150" aria-hidden="true" focusable="false" className="overflow-visible">
        <MatHeart s={100} green={green} pink={pink} seam />
      </svg>
    </div>
  )
}

/* ---- month ----------------------------------------------------------------------------- */

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function MonthView({ month, today, onMonth, onPick }: { month: string; today: string; onMonth: (m: string) => void; onPick: (d: string) => void }) {
  const v = usePrayers([month])
  const lead = (parseDay(`${month}-01`).getDay() + 6) % 7 // weeks start on Monday
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
  const both = days.filter((d) => {
    const m = v.marks(d)
    return m.green === ALL_FIVE && m.pink === ALL_FIVE
  }).length

  return (
    <div className="mx-auto max-w-lg">
      <Stepper
        label={monthName(month)}
        prevLabel="The month before"
        nextLabel="The month after"
        onPrev={month > monthOf(START) ? () => onMonth(addMonths(month, -1)) : undefined}
        onNext={month < monthOf(today) ? () => onMonth(addMonths(month, 1)) : undefined}
      />
      <Problems v={v} />
      <div className={`mt-3 rounded-[28px] bg-card p-2.5 shadow-soft transition-opacity duration-500 ${v.status === 'ready' ? '' : 'opacity-60'}`}>
        <div className="grid grid-cols-7 pt-1 pb-1.5 text-center text-[12px] text-ink-soft" aria-hidden="true">
          {WEEKDAYS.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-0.5">
          {Array.from({ length: lead }, (_, i) => (
            <span key={`x${i}`} />
          ))}
          {days.map((d) => {
            const open = d >= START && d <= today
            const m = v.marks(d)
            const quoted = open && v.quotes(d).length > 0
            return (
              <button
                key={d}
                type="button"
                disabled={!open}
                onClick={() => onPick(d)}
                aria-label={`${longDay(d, false)}${open ? `: ${v.names.green} ${countOf(m.green)} of 5, ${v.names.pink} ${countOf(m.pink)} of 5` : ''}${quoted ? ', with a quote' : ''}`}
                className="relative flex h-[58px] flex-col items-center justify-center gap-1 rounded-2xl transition-colors duration-300 enabled:active:bg-page disabled:opacity-35"
              >
                {quoted && <span className="absolute top-2 right-[18%] h-[5px] w-[5px] rounded-full" style={{ background: GOLD_DOT }} aria-hidden="true" />}
                <span
                  className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[12.5px] leading-none ${d === today ? 'bg-pink-soft text-ink' : 'text-ink-soft'}`}
                >
                  {Number(d.slice(8))}
                </span>
                <MiniHeart green={open ? countOf(m.green) : 0} pink={open ? countOf(m.pink) : 0} faint={!open} />
              </button>
            )
          })}
        </div>
      </div>
      <Legend names={v.names} />
      {v.status === 'ready' && both > 0 && (
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[14px] text-ink-soft">
          Days we both prayed all five: <span className="text-ink">{both}</span> <Heart size={11} className="text-pink" />
        </p>
      )}
    </div>
  )
}

/** A small heart for one day: Yashar's half fills with green, Mariam's with pink. */
function MiniHeart({ green, pink, faint = false, size = 24 }: { green: number; pink: number; faint?: boolean; size?: number }) {
  const id = useUid()
  const s = 22
  const k = s / 24
  const top = -8.3 * k
  const h = 16.6 * k
  const lv = (n: number) => (h * Math.max(0, Math.min(5, n))) / 5
  return (
    <svg viewBox="-12 -10 24 20" width={size} height={(size * 20) / 24} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}-h`}>
          <path d={heartPath(s)} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-h)`}>
        <rect x="-12" y={top} width="24" height={h} fill="#fdf9f4" />
        <rect x="-12" y={top + h - lv(green)} width="12" height={lv(green)} fill={TONE.green.main} />
        <rect x="0" y={top + h - lv(pink)} width="12" height={lv(pink)} fill={TONE.pink.main} />
      </g>
      <path d={heartPath(s)} fill="none" stroke={GOLD_LINE} strokeOpacity={faint ? 0.5 : 0.95} strokeWidth="1.3" strokeLinejoin="round" />
      <path d={`M0 ${(-5.6 * k).toFixed(2)}V${(8 * k).toFixed(2)}`} stroke={GOLD_LINE} strokeOpacity={faint ? 0.4 : 0.7} strokeWidth=".8" />
    </svg>
  )
}

function Legend({ names }: { names: Record<Who, string> }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
      <span className="flex items-center gap-1.5">
        <MiniHeart green={5} pink={0} size={18} /> {names.green}
      </span>
      <span className="flex items-center gap-1.5">
        <MiniHeart green={0} pink={5} size={18} /> {names.pink}
      </span>
      <span>a full half is all five</span>
      <span className="flex items-center gap-1.5">
        <span className="h-[5px] w-[5px] rounded-full" style={{ background: GOLD_DOT }} /> a quote
      </span>
    </div>
  )
}

/* ---- year ------------------------------------------------------------------------------ */

function YearView({ year, today, onYear, onPick }: { year: string; today: string; onYear: (y: string) => void; onPick: (m: string) => void }) {
  const all = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)
  const open = all.filter((m) => m >= monthOf(START) && m <= monthOf(today))
  const v = usePrayers(open)
  let both = 0
  for (const m of open) {
    for (let i = 1; i <= daysInMonth(m); i++) {
      const d = v.marks(`${m}-${String(i).padStart(2, '0')}`)
      if (d.green === ALL_FIVE && d.pink === ALL_FIVE) both++
    }
  }
  const y = Number(year)

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mx-auto max-w-lg">
        <Stepper
          label={year}
          prevLabel="The year before"
          nextLabel="The year after"
          onPrev={year > START.slice(0, 4) ? () => onYear(String(y - 1)) : undefined}
          onNext={year < today.slice(0, 4) ? () => onYear(String(y + 1)) : undefined}
        />
        <Problems v={v} />
      </div>
      <div className={`mt-3 grid grid-cols-3 gap-2 transition-opacity duration-500 sm:grid-cols-4 sm:gap-3 ${v.status === 'ready' ? '' : 'opacity-60'}`}>
        {all.map((m) => (
          <MiniMonth key={m} month={m} today={today} v={v} enabled={open.includes(m)} onPick={() => onPick(m)} />
        ))}
      </div>
      {v.status === 'ready' && both > 0 && (
        <p className="mt-4 flex items-center justify-center gap-1.5 text-[14px] text-ink-soft">
          Days we both prayed all five this year: <span className="text-ink">{both}</span> <Heart size={11} className="text-pink" />
        </p>
      )}
    </div>
  )
}

const shade = (who: Who, n: number) => (n ? `rgb(${TONE[who].rgb} / ${(0.3 + (0.7 * n) / 5).toFixed(2)})` : 'transparent')

function MiniMonth({ month, today, v, enabled, onPick }: { month: string; today: string; v: PrayersView; enabled: boolean; onPick: () => void }) {
  const lead = (parseDay(`${month}-01`).getDay() + 6) % 7
  const n = daysInMonth(month)
  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={onPick}
      aria-label={monthName(month)}
      className="flex flex-col justify-start rounded-[20px] bg-card p-2 pb-2.5 text-left shadow-soft transition duration-300 ease-gentle enabled:active:scale-[0.97] disabled:opacity-45 disabled:shadow-none sm:p-3"
    >
      <span className="mb-1.5 block pl-0.5 font-serif text-[14px]">{monthName(month, false)}</span>
      <span className="grid grid-cols-7 gap-[2px]" aria-hidden="true">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`x${i}`} />
        ))}
        {Array.from({ length: n }, (_, i) => {
          const d = `${month}-${String(i + 1).padStart(2, '0')}`
          const open = d >= START && d <= today
          const m = v.marks(d)
          return (
            <span
              key={d}
              className="flex aspect-square overflow-hidden rounded-[3px]"
              style={{ background: open ? '#f4ece5' : '#f9f4f0', boxShadow: d === today ? `0 0 0 1.2px ${TONE.pink.main}` : undefined }}
            >
              {open && (
                <>
                  <span className="h-full w-1/2" style={{ background: shade('green', countOf(m.green)) }} />
                  <span className="h-full w-1/2" style={{ background: shade('pink', countOf(m.pink)) }} />
                </>
              )}
            </span>
          )
        })}
      </span>
    </button>
  )
}

/* ---- little shared pieces --------------------------------------------------------------- */

function Tabs({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const tabs: [View, string][] = [
    ['day', 'Day'],
    ['month', 'Month'],
    ['year', 'Year'],
  ]
  return (
    <div className="mx-auto flex w-fit rounded-full bg-line/80 p-1">
      {tabs.map(([t, label]) => (
        <button
          key={t}
          type="button"
          aria-pressed={view === t}
          onClick={() => onChange(t)}
          className={`h-10 min-w-[82px] rounded-full px-4 text-[15px] transition duration-300 ease-gentle ${
            view === t ? 'bg-card text-ink shadow-soft' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function Stepper({
  label,
  sub,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
}: {
  label: string
  sub?: ReactNode
  prevLabel: string
  nextLabel: string
  onPrev?: () => void
  onNext?: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Arrow dir="prev" label={prevLabel} onClick={onPrev} />
      <div className="min-w-0 text-center" aria-live="polite">
        <p className="truncate font-serif text-[19px] leading-tight">{label}</p>
        {sub && <div className="mt-0.5 text-[13px] text-ink-soft">{sub}</div>}
      </div>
      <Arrow dir="next" label={nextLabel} onClick={onNext} />
    </div>
  )
}

function Arrow({ dir, label, onClick }: { dir: 'prev' | 'next'; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={!onClick}
      onClick={onClick}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-soft transition duration-300 ease-gentle enabled:hover:bg-card enabled:hover:text-ink enabled:active:scale-95 disabled:opacity-25"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={dir === 'prev' ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6'} />
      </svg>
    </button>
  )
}

function Problems({ v }: { v: PrayersView }) {
  let text: ReactNode = null
  if (v.problem === 'setup') text = "The prayer tracker isn't set up in Supabase yet."
  else if (v.status === 'error') text = "Couldn't reach our prayers just now."
  else if (v.status === 'ready' && !v.mine) text = "Couldn't find your profile, so ticking is switched off."
  if (!text) return null
  return (
    <div className="my-3 flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-2.5 text-[14px] text-ink-soft shadow-soft">
      <span>{text}</span>
      {v.problem !== null && (
        <button type="button" onClick={retryPrayers} className="h-10 shrink-0 rounded-full bg-page px-4 text-ink transition active:scale-[0.97]">
          Try again
        </button>
      )}
    </div>
  )
}

/** A gentle note for a few seconds when a tick couldn't be saved (it's already been undone). */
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
      That tick didn't save. Check the connection and try again.
    </p>
  )
}

/** Before the start date: just the heart, waiting. */
function NotYet() {
  const start = parseDay(START).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section className="mx-auto mt-6 max-w-md animate-fade-in rounded-[28px] bg-card px-6 pt-4 pb-8 text-center shadow-soft">
      <BigHeart green={0} pink={0} />
      <h1 className="text-[24px] font-medium">Our prayers</h1>
      <p className="mt-2 text-ink">
        Our prayer tracker begins on {start} <Heart size={12} className="inline align-[-1px] text-pink" />
      </p>
      <p className="mt-1 text-[15px] text-ink-soft">Until then, our mats are resting.</p>
    </section>
  )
}
