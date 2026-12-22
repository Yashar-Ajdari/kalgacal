import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Heart } from '../../components/Heart'
import { FIRST_SPOKE, MET, OFFICIAL } from '../../config'
import { parseDay, useToday } from '../../lib/prayers'
import { useTogether } from '../../lib/together'
import { useTv } from '../../lib/tv'
import { counts } from '../../tabs/together/parts'
import { C, heartPath, sans, serif } from '../art/kit'
import { COSY_SCENES } from './Cosy'
import { LOVE_SCENES } from './LoveScenes'
import { SLIDES, type SlideId } from './slides'
import './tv.css'

// What's on the TV in the room. A tap on the TV flicks it over to the next channel (a soft,
// quick flicker, like an old set), and every 15 seconds it moves on by itself; a love scene
// plays right to its end first. No channel names: just the pictures.
//
// Which channels are on is chosen on the admin page (src/lib/tv.ts). A channel with nothing to
// show yet (no together days marked) is skipped. Everything follows our calendar live.
//
// The screen is small (about 80 pixels across on a phone), so everything on it is sized in
// `cqw`/`cqh`: hundredths of the screen's own width and height.

/** how long each channel stays on before the TV moves on by itself (love scenes: their own length) */
const STAY_MS = 15_000

type Showing = {
  id: SlideId | null
  /** which love scene or cosy scene */
  pick: number
  /** the day a memory shows */
  day?: string
  /** how many times it's flicked over (each time: a fresh picture and the little flicker) */
  n: number
}

/** where the TV was, so coming back into the room it carries on from there */
let last: Showing = { id: null, pick: 0, n: 0 }
/** the love scene and cosy scene each shows next time round */
const turn = { scenes: 0, cosy: 0 }

/** Days from one date to another ("2025-08-07" → "2026-12-21"). */
const daysBetween = (from: string, to: string) => {
  const utc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

export function TvScreen({ taps, still }: { taps: number; still: boolean }) {
  const today = useToday()
  const tv = useTv()
  const cal = useTogether()

  // The days we've spent together: exactly the blue days in our calendar (from the day we met),
  // up to and including today. A day marked ahead of time joins in when it comes.
  const days = cal.status === 'ready' ? cal.togetherDays().filter((d) => counts(d) && d <= today) : []
  // (the screen stays dark for the moment it takes to hear which channels are on, and from
  // our calendar, so it doesn't flash a channel that's about to disappear)
  const ready = tv.status !== 'loading' && cal.status !== 'loading'
  const hasSomething = (id: SlideId) => {
    if (id === 'together' || id === 'postcard') return days.length > 0
    if (id === 'official') return OFFICIAL <= today
    return true
  }
  const channels = ready ? SLIDES.filter((s) => tv.slideOn(s.id) && hasSomething(s.id)) : []

  const [showing, setShowing] = useState<Showing>(() => ({ ...last, n: 0 }))
  const current = channels.find((c) => c.id === showing.id) ?? channels[0] ?? null
  const id = current?.id ?? null
  useEffect(() => {
    last = { ...showing, id }
  }, [showing, id])

  /** on to the next channel (by itself, it stays put if there's only one count to show) */
  const next = (byItself: boolean) => {
    if (!current) return
    const to = channels[(channels.indexOf(current) + 1) % channels.length].id
    if (byItself && to === current.id && (to === 'together' || to === 'spoke' || to === 'met' || to === 'official')) return
    setShowing((s) => {
      if (to === 'scenes') return { id: to, pick: turn.scenes++, n: s.n + 1 }
      if (to === 'cosy') return { id: to, pick: turn.cosy++, n: s.n + 1 }
      if (to === 'postcard') {
        // a memory, not the one that was just on
        const others = days.length > 1 ? days.filter((d) => d !== s.day) : days
        return { id: to, pick: 0, day: others[Math.floor(Math.random() * others.length)], n: s.n + 1 }
      }
      return { id: to, pick: 0, day: s.day, n: s.n + 1 }
    })
  }
  const nextRef = useRef(next)
  nextRef.current = next

  // a tap on the TV
  const seen = useRef(taps)
  useEffect(() => {
    if (taps === seen.current) return
    seen.current = taps
    nextRef.current(false)
  }, [taps])

  // and every 15 seconds by itself (held while something's opened up big in the room)
  const scene = id === 'scenes' ? LOVE_SCENES[showing.pick % LOVE_SCENES.length] : null
  const stay = scene ? scene.length : STAY_MS
  useEffect(() => {
    if (still || !id) return
    const t = window.setTimeout(() => nextRef.current(true), stay)
    return () => window.clearTimeout(t)
  }, [id, showing.n, stay, still])

  let picture: ReactNode = ready ? <Resting /> : null
  switch (id) {
    case 'together':
      picture = <Count n={days.length} words={['days spent', 'together', 'in person']} word={['day spent', 'together', 'in person']} tone="together" />
      break
    case 'spoke':
      picture = <Count n={daysBetween(FIRST_SPOKE, today)} words={['days since', 'we found', 'each other']} word={['day since', 'we found', 'each other']} tone="spoke" />
      break
    case 'met':
      picture = <Count n={daysBetween(MET, today)} words={['days since', 'I finally got', 'to hold you']} word={['day since', 'I finally got', 'to hold you']} tone="met" />
      break
    case 'official':
      picture = <Count n={daysBetween(OFFICIAL, today)} words={['days since', 'we became', 'official']} word={['day since', 'we became', 'official']} tone="official" />
      break
    case 'scenes': {
      const Scene = scene!.Scene
      picture = <Scene />
      break
    }
    case 'postcard': {
      // the memory picked when it came on (or the latest, if that day's since been unmarked)
      const day = showing.day && days.includes(showing.day) ? showing.day : days[days.length - 1]
      picture = <Memory day={day} />
      break
    }
    case 'cosy': {
      const Scene = COSY_SCENES[showing.pick % COSY_SCENES.length]
      picture = <Scene />
      break
    }
  }

  if (!picture) return null
  return (
    <div className="absolute inset-0">
      <div key={`${id}-${showing.n}`} className="tv-switch-in absolute inset-0">
        {picture}
      </div>
      <div key={`flicker-${showing.n}`} className="tv-flicker pointer-events-none absolute inset-0" aria-hidden="true" />
    </div>
  )
}

/* ---- the channels ----------------------------------------------------------------------- */

const TONES = {
  together: { bg: 'linear-gradient(170deg, #eef4fb, #dbe6f5)', ink: '#4c5c79', soft: '#66779a' },
  spoke: { bg: 'linear-gradient(170deg, #f5f1fb, #e6dff2)', ink: '#544b68', soft: '#71678a' },
  met: { bg: 'linear-gradient(170deg, #fdf0e8, #f8dcd6)', ink: C.ink, soft: '#776b66' },
  official: { bg: 'linear-gradient(170deg, #f1f6ee, #deebdb)', ink: '#465748', soft: '#647665' },
}

/** One of the day counts: a big number, and in a few words what it counts. */
function Count({ n, words, word, tone }: { n: number; words: string[]; word: string[]; tone: keyof typeof TONES }) {
  const t = TONES[tone]
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center" style={{ background: t.bg }}>
      <Mark tone={tone} />
      <p className="leading-none tabular-nums" style={{ ...serif, fontSize: n >= 1000 ? '30cqh' : '36cqh', color: t.ink, marginTop: '2.5cqh' }}>
        {n.toLocaleString('en-GB')}
      </p>
      <p style={{ ...sans, fontSize: '12cqw', lineHeight: 1.08, color: t.soft, marginTop: '3cqh' }}>
        {(n === 1 ? word : words).map((w) => (
          <span key={w} className="block whitespace-nowrap">
            {w}
          </span>
        ))}
      </p>
    </div>
  )
}

/** A tiny picture above each count: a blue "together" ribbon, two little speech bubbles, or our two hearts. */
function Mark({ tone }: { tone: keyof typeof TONES }) {
  const style: CSSProperties = { width: '26cqw', height: 'auto' }
  if (tone === 'together') {
    return (
      <svg viewBox="0 0 40 12" style={style} aria-hidden="true">
        <rect x="1" y="3" width="38" height="7" rx="3.5" fill="#b5cdef" />
        <path d={heartPath(9)} transform="translate(30 6.6)" fill="#e0606c" />
      </svg>
    )
  }
  if (tone === 'spoke') {
    return (
      <svg viewBox="0 0 40 14" style={style} aria-hidden="true">
        <rect x="5" y="1" width="14" height="9" rx="4.5" fill={C.green} />
        <path d="M8 9 L7 13 L12 9.5Z" fill={C.green} />
        <rect x="21" y="3" width="14" height="9" rx="4.5" fill={C.pink} />
        <path d="M32 11 L33 14 L28 11.5Z" fill={C.pink} />
      </svg>
    )
  }
  const [a, b] = tone === 'met' ? [12, 28] : [15, 25]
  return (
    <svg viewBox="0 0 40 14" style={style} aria-hidden="true">
      <path d={heartPath(13)} transform={`translate(${a} 7)`} fill={C.green} />
      <path d={heartPath(13)} transform={`translate(${b} 7)`} fill={C.pink} opacity=".95" />
    </svg>
  )
}

/** A together day from our calendar, like a little postcard: its date and its journal note. */
function Memory({ day }: { day: string }) {
  const cal = useTogether()
  const entry = cal.entry(day)
  const note = entry.note.trim()
  const date = parseDay(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: 'linear-gradient(170deg, #fffaf4, #f6ebdf)', padding: '9cqh 9cqw 8cqh' }}>
      <div className="flex items-start justify-between">
        <p className="flex items-center whitespace-nowrap leading-none" style={{ ...sans, fontSize: '10.5cqw', color: C.inkSoft, gap: '2cqw', paddingTop: '1cqh' }}>
          {date}
          {entry.special && (
            <span className="block shrink-0 text-special" style={{ width: '1em' }}>
              <Heart size="100%" className="h-auto w-full" />
            </span>
          )}
        </p>
        <Stamp />
      </div>
      {note ? (
        <p
          className="min-h-0 overflow-hidden"
          style={{
            ...serif,
            fontStyle: 'italic',
            fontWeight: 400,
            fontSize: '12.5cqw',
            lineHeight: 1.2,
            marginTop: '4cqh',
            color: '#5a514d',
            whiteSpace: 'pre-line',
            overflowWrap: 'anywhere',
            display: '-webkit-box',
            WebkitBoxOrient: 'vertical',
            WebkitLineClamp: 4,
          }}
        >
          {note}
        </p>
      ) : (
        <div className="flex flex-1 items-center justify-center" style={{ gap: '5cqw' }} aria-hidden="true">
          <span className="block text-green" style={{ width: '17cqw' }}>
            <Heart size="100%" className="h-auto w-full" />
          </span>
          <span className="block text-pink" style={{ width: '17cqw' }}>
            <Heart size="100%" className="h-auto w-full" />
          </span>
        </div>
      )}
    </div>
  )
}

/** The postcard's stamp: a little heart in a dashed frame. */
function Stamp() {
  return (
    <svg viewBox="0 0 24 28" className="shrink-0" style={{ width: '15cqw', height: 'auto', marginTop: '-2cqh', marginRight: '-2cqw', rotate: '4deg' }} aria-hidden="true">
      <rect x="2" y="2" width="20" height="24" rx="1.5" fill="#fbe7ec" stroke="#eab3c1" strokeWidth="1.6" strokeDasharray="2.6 1.8" />
      <path d={heartPath(12)} transform="translate(12 14)" fill={C.pinkDeep} />
    </svg>
  )
}

/** When every channel is switched off: a soft glow, with our two little hearts. */
function Resting() {
  const style = (delay: string): CSSProperties => ({ ['--t' as string]: '3.4s', animationDelay: delay, width: '20cqw' })
  return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ gap: '6cqw', background: 'linear-gradient(170deg, #fdf0ea, #f7e0de)' }} aria-hidden="true">
      <span className="idle bob block text-green" style={style('0s')}>
        <Heart size="100%" className="h-auto w-full" />
      </span>
      <span className="idle bob block text-pink" style={style('-1.7s')}>
        <Heart size="100%" className="h-auto w-full" />
      </span>
    </div>
  )
}
