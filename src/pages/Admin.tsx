import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Heart } from '../components/Heart'
import { SLIDES } from '../home/tv/slides'
import { useAuth } from '../lib/auth'
import { retryTv, setSlide, useTv } from '../lib/tv'

// Yashar's little admin page (/admin), from the "•••" menu in the room. Only the admin sees it
// (profiles.is_admin, set by supabase/migrations/007_tv_settings.sql); anyone else who finds the
// address is sent home, and Supabase refuses their changes anyway.
//
// For now it has one section: which slides are on the TV. Each section is its own little card
// below, so more can be added later (the TV's events, say) without changing the rest.

export function Admin() {
  const { profile } = useAuth()
  if (!profile) {
    // still finding out who's logged in
    return (
      <div className="flex justify-center pt-16">
        <Heart className="animate-pulse text-green" size={18} />
      </div>
    )
  }
  if (!profile.is_admin) return <Navigate to="/" replace />

  return (
    <div className="mx-auto w-full max-w-md animate-fade-in pb-6">
      <h1 className="flex items-center gap-2 text-[26px] leading-tight">
        Admin <Heart className="text-green" size={13} />
      </h1>
      <p className="mt-1 text-[14px] text-ink-soft">Just for you: Mariam doesn’t see this page.</p>
      <TvSlides />
    </div>
  )
}

/** Which slides are on the TV. Changes show on both our TVs straight away. */
function TvSlides() {
  const tv = useTv()
  const ready = tv.status === 'ready'
  return (
    <section className="mt-6 rounded-[26px] bg-card px-5 pt-5 pb-2 shadow-soft" aria-labelledby="tv-slides">
      <h2 id="tv-slides" className="text-[20px] leading-tight">
        The TV
      </h2>
      <p className="mt-1 text-[14px] text-ink-soft">What plays on the TV in our room, one after another (a tap moves it on). Switch one off and it disappears from both our TVs straight away.</p>

      {tv.status === 'setup' && (
        <p className="mt-4 rounded-2xl bg-page px-4 py-3 text-[14px] text-ink-soft">
          The TV’s settings aren’t set up in Supabase yet. Run <span className="font-semibold">007_tv_settings.sql</span> in Supabase → SQL Editor, then
          come back. (Until then, every slide is on.)
        </p>
      )}
      {tv.status === 'error' && (
        <p className="mt-4 rounded-2xl bg-page px-4 py-3 text-[14px] text-ink-soft">
          Couldn’t load the TV’s settings.{' '}
          <button type="button" onClick={retryTv} className="font-semibold text-ink underline decoration-line underline-offset-4">
            Try again
          </button>
        </p>
      )}

      <ul className="mt-3 divide-y divide-line">
        {SLIDES.map((s) => {
          const on = tv.slideOn(s.id)
          return (
            <li key={s.id}>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                disabled={!ready}
                onClick={() => setSlide(s.id, !on)}
                className="flex w-full items-center justify-between gap-4 py-3.5 text-left transition duration-300 ease-gentle enabled:active:scale-[0.99]"
              >
                <span className="min-w-0">
                  <span className="block text-[16px] text-ink">{s.name}</span>
                  <span className="block text-[13px] leading-snug text-ink-soft">{s.about}</span>
                </span>
                <Switch on={on} dim={!ready} />
              </button>
            </li>
          )
        })}
      </ul>
      <SaveNote at={tv.saveFailedAt} />
    </section>
  )
}

/** The little switch itself (green: it's Yashar's page). */
function Switch({ on, dim }: { on: boolean; dim: boolean }) {
  return (
    <span
      className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-300 ${dim ? 'opacity-50' : ''}`}
      style={{ background: on ? 'var(--color-green)' : 'var(--color-line)' }}
      aria-hidden="true"
    >
      <span
        className="absolute top-[3px] left-[3px] h-6 w-6 rounded-full bg-white shadow-soft transition-transform duration-300 ease-gentle"
        style={{ transform: on ? 'translateX(20px)' : 'none' }}
      />
    </span>
  )
}

/** A note for a few seconds when a change couldn't be saved (it's already been put back). */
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
    <p className="mb-3 animate-fade-in text-center text-[14px] text-ink-soft" role="status">
      That didn’t save. Check the connection and try again.
    </p>
  )
}
