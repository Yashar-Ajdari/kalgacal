import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Heart } from './Heart'

export function Header() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  return (
    <header className="flex items-center justify-between px-5 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2">
      <h1 className="flex items-center gap-1.5 text-2xl font-medium tracking-tight">
        Kalgacal <Heart className="text-pink" size={14} />
      </h1>

      <div ref={ref} className="relative">
        <button
          type="button"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition duration-300 ease-gentle hover:bg-card"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </button>
        {open && (
          <div className="absolute right-0 z-20 mt-1 w-40 animate-fade-in rounded-2xl bg-card p-1.5 shadow-soft">
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="h-11 w-full rounded-xl px-3 text-left text-sm transition duration-300 ease-gentle hover:bg-page"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
