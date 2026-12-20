import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { parseDay, retryPrayers, type PrayersView, type Who } from '../../lib/prayers'

// Small pieces shared by the Day, Month and Year views (and our together calendar).

/** Yashar is green, Mariam is pink. */
export const TONE: Record<Who, { main: string; deep: string; soft: string; rgb: string }> = {
  green: { main: '#9dc3a0', deep: '#6fa076', soft: '#e3efe4', rgb: '157 195 160' },
  pink: { main: '#e9a6b8', deep: '#d7849b', soft: '#f8e3e9', rgb: '233 166 184' },
}

export const dateLong = (d: string, withYear: boolean) =>
  parseDay(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(withYear && { year: 'numeric' }) })
export const monthName = (m: string, withYear = true) =>
  parseDay(`${m}-01`).toLocaleDateString('en-GB', { month: 'long', ...(withYear && { year: 'numeric' }) })

/** A tick circle: a soft ring, filled in with a white check once prayed. */
export function Tick({ on, who, size, quiet = false }: { on: boolean; who: Who; size: number; quiet?: boolean }) {
  const t = TONE[who]
  return (
    <span
      className="pt-tick"
      data-on={on || undefined}
      style={{ '--c': t.main, '--ring': quiet ? `rgb(${t.rgb} / .45)` : t.main, '--rgb': t.rgb, '--s': `${size}px` } as CSSProperties}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width={size * 0.5} height={size * 0.5}>
        <path d="M6.5 12.5l3.6 3.6 7.4-8.2" />
      </svg>
    </span>
  )
}

/** Day / Month / Year (or just Month / Year), with a little pill that slides across. */
export function Levels<L extends string>({ all, level, onChange }: { all: [L, string][]; level: L; onChange: (l: L) => void }) {
  const at = all.findIndex(([l]) => l === level)
  return (
    <div
      className="relative mx-auto grid w-full rounded-full bg-line/80 p-1"
      style={{ gridTemplateColumns: `repeat(${all.length}, minmax(0, 1fr))`, maxWidth: `${5.5 * all.length}rem` }}
    >
      <span
        className="absolute top-1 bottom-1 left-1 rounded-full bg-card shadow-soft transition-transform duration-300 ease-gentle"
        style={{ width: `calc((100% - 0.5rem) / ${all.length})`, transform: `translateX(${at * 100}%)` }}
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

/** The title with arrows either side, and a line underneath (Today / a "Today" button). */
export function Stepper({
  title,
  under,
  prevLabel,
  nextLabel,
  onPrev,
  onNext,
}: {
  title: string
  under?: ReactNode
  prevLabel: string
  nextLabel: string
  onPrev?: () => void
  onNext?: () => void
}) {
  return (
    <div className="flex items-start justify-between gap-1">
      <Arrow dir="prev" label={prevLabel} onClick={onPrev} />
      <div className="min-w-0 flex-1 pt-1 text-center">
        <h2 className="truncate font-serif text-[23px] leading-tight font-medium" aria-live="polite">
          {title}
        </h2>
        <div className="mt-1 flex h-9 items-center justify-center text-[14px] text-ink-soft">{under}</div>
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
      className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-ink-soft transition duration-300 ease-gentle enabled:hover:bg-card enabled:hover:text-ink enabled:active:scale-95 disabled:opacity-20"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={dir === 'prev' ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6'} />
      </svg>
    </button>
  )
}

/** Jump back to today. */
export function TodayButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-9 items-center gap-1 rounded-full bg-card pr-3.5 pl-3 text-[14px] text-ink shadow-soft transition duration-300 ease-gentle hover:bg-white active:scale-[0.97]"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
      </svg>
      Today
    </button>
  )
}

/** A gentle note when something's wrong (not set up yet, offline, no profile). */
export function Problems({ v }: { v: PrayersView }) {
  let text: ReactNode = null
  if (v.problem === 'setup') text = "The prayer tracker isn't set up in Supabase yet."
  else if (v.status === 'error') text = "Couldn't reach our prayers just now."
  else if (v.status === 'ready' && !v.mine) text = "Couldn't find your profile, so ticking is switched off."
  if (!text) return null
  return (
    <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-2.5 text-[14px] text-ink-soft shadow-soft">
      <span>{text}</span>
      {v.problem !== null && (
        <button type="button" onClick={retryPrayers} className="h-10 shrink-0 rounded-full bg-page px-4 text-ink transition active:scale-[0.97]">
          Try again
        </button>
      )}
    </div>
  )
}

/** A note for a few seconds when a tick couldn't be saved (it's already been undone). */
export function SaveNote({ at }: { at: number }) {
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
