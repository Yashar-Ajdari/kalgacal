import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Rect } from '../home/Overlay'
import { zoomTransition } from '../home/transitions'
import { useAuth } from '../lib/auth'
import { refreshPhotos, uploadPhoto } from '../lib/photos'
import { supabase } from '../lib/supabase'
import { Heart } from './Heart'
import { SayingsSheet } from './SayingsSheet'

// The little "•••" menu in the room's top corner. For both of us: add a photo strip to the
// fridge, or a saying to the fairy lights. For Yashar only, his admin page. And log out.

export function Menu() {
  const [open, setOpen] = useState(false)
  const [sayings, setSayings] = useState<Rect | null>(null)
  const [photoNote, setPhotoNote] = useState<{ text: string; busy?: boolean; bad?: boolean } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const noteTimer = useRef(0)
  const { profile } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  useEffect(() => () => window.clearTimeout(noteTimer.current), [])

  /** Photo strips chosen from the phone: shrunk, stuck on the fridge, and a little note to say so. */
  const addPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (!files.length) return
    window.clearTimeout(noteTimer.current)
    let done: { text: string; bad?: boolean } = { text: files.length > 1 ? 'They’re on the fridge' : 'It’s on the fridge' }
    try {
      for (let i = 0; i < files.length; i++) {
        setPhotoNote({ text: files.length > 1 ? `Sticking ${i + 1} of ${files.length} on the fridge…` : 'Sticking it on the fridge…', busy: true })
        await uploadPhoto(files[i])
      }
    } catch (err) {
      done = { text: err instanceof Error ? err.message : 'Something went wrong. Please try again.', bad: true }
    }
    await refreshPhotos()
    setPhotoNote(done)
    noteTimer.current = window.setTimeout(() => setPhotoNote(null), done.bad ? 6000 : 3200)
  }

  const rectOf = (el: Element | null): Rect => {
    const r = el?.getBoundingClientRect()
    return r ? { x: r.left, y: r.top, width: r.width, height: r.height } : { x: window.innerWidth - 40, y: 20, width: 20, height: 20 }
  }

  return (
    <div ref={ref} className="relative">
      <button
        ref={button}
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition duration-300 ease-gentle hover:bg-card/70 active:scale-95"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {/* (always here, even with the menu closed, so it hears back once photos are chosen) */}
      <input ref={file} type="file" accept="image/*" multiple className="hidden" onChange={addPhotos} />
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-56 animate-fade-in rounded-2xl bg-card p-1.5 shadow-soft">
          <Item
            icon={<path d="M7 3h10v18H7z M7 9h10 M7 15h10" />}
            onClick={() => {
              setOpen(false)
              file.current?.click()
            }}
          >
            Add a photo strip
          </Item>
          <Item
            icon={<path d="M12 2v4 M7 6h10l-1 13H8z" />}
            onClick={() => {
              setOpen(false)
              setSayings(rectOf(button.current))
            }}
          >
            Add a saying
          </Item>
          <div className="mx-3 my-1 h-px bg-ink/10" />
          {profile?.is_admin && <Item onClick={() => zoomTransition('into', null, () => navigate('/admin'))}>Admin</Item>}
          <Item onClick={() => supabase.auth.signOut()}>Log out</Item>
        </div>
      )}
      {photoNote && !open && (
        <p
          role="status"
          className={`absolute right-0 top-full z-20 mt-1 animate-fade-in whitespace-nowrap rounded-full bg-card px-4 py-2 text-[13px] shadow-soft ${photoNote.bad ? 'max-w-[80vw] whitespace-normal text-pink-deep' : 'text-ink-soft'}`}
        >
          {photoNote.text} {!photoNote.busy && !photoNote.bad && <Heart size={11} className="inline-block text-pink" />}
        </p>
      )}
      {sayings && <SayingsSheet from={sayings} onClose={() => setSayings(null)} />}
    </div>
  )
}

/** One thing in the menu (with a little drawing in front, for the things we can add). */
function Item({ icon, onClick, children }: { icon?: ReactNode; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm transition duration-300 ease-gentle hover:bg-page">
      {icon && (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-soft" aria-hidden="true">
          {icon}
        </svg>
      )}
      {children}
    </button>
  )
}
