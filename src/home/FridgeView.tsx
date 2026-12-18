import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { createPortal } from 'react-dom'
import { Heart } from '../components/Heart'
import { useAuth } from '../lib/auth'
import { fullPhotoUrl, refreshPhotos, removePhoto, uploadPhoto, usePhotos, type Photo } from '../lib/photos'
import { MAGNETS, Magnet, PlaceholderStrip } from './art/strips'
import { CloseButton, Overlay, type OpenProps } from './Overlay'

// The fridge, opened up big: all our photobooth strips on the door, a button to add new
// scans, and a tap on any strip to see it full size (and take it down again if we want).

/** A gentle, steady tilt for each strip, worked out from its name. */
function tiltOf(name: string) {
  let n = 0
  for (const c of name) n = (n * 31 + c.charCodeAt(0)) % 997
  return { r: ((n % 9) - 4) * 0.9, y: (n % 5) * 3, m: MAGNETS[n % MAGNETS.length] }
}

const dateOf = (iso: string) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '')

export function FridgeView({ from, onClose }: OpenProps) {
  const { status, photos } = usePhotos()
  const { profile } = useAuth()
  const [viewing, setViewing] = useState<Photo | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  // fresh links (and anything the other one of us has added) every time it's opened
  useEffect(() => {
    void refreshPhotos()
  }, [])

  const add = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (!files.length) return
    setNote(null)
    try {
      for (let i = 0; i < files.length; i++) {
        setBusy(files.length > 1 ? `Sticking on ${i + 1} of ${files.length}…` : 'Sticking it on…')
        await uploadPhoto(files[i])
      }
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      await refreshPhotos()
      setBusy(null)
    }
  }

  const mine = profile?.color === 'green' ? 'bg-green-soft text-green-deep' : 'bg-pink-soft text-pink-deep'
  const strips = photos.filter((p) => p.thumb)
  const loading = status === 'idle' || (status === 'loading' && !photos.length)

  return (
    <Overlay
      from={from}
      onClose={onClose}
      label="Our photobooth fridge"
      panelClassName="flex flex-col overflow-hidden rounded-[34px]"
      panelStyle={{
        width: 'min(calc(100vw - 24px), 480px)',
        height: 'min(100%, 880px)',
        background: 'linear-gradient(90deg, #dfeadb, #eef5eb 18%, #e9f2e6 82%, #d6e5d2)',
        boxShadow: 'inset 0 0 0 1.5px rgb(255 255 255 / .75), 0 24px 60px -24px rgb(120 90 80 / .35), 0 6px 18px -8px rgb(120 90 80 / .2)',
      }}
    >
      {(close) => (
        <>
          {/* the door handle */}
          <div
            className="pointer-events-none absolute left-3 top-[16%] h-28 w-2 rounded-full"
            style={{ background: 'linear-gradient(90deg, #e2c38d, #cfa96c)', boxShadow: '0 2px 4px rgb(120 90 80 / .2)' }}
          />

          <header className="flex items-start justify-between gap-2 pb-1 pl-9 pr-2 pt-4">
            <div className="pt-1.5">
              <h2 className="flex items-center gap-2 text-[22px] leading-tight text-ink">
                Our photobooth <Heart className="text-pink" size={13} />
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-soft">
                {strips.length === 0 ? 'Our strips, stuck on with magnets' : strips.length === 1 ? '1 strip on the fridge' : `${strips.length} strips on the fridge`}
              </p>
            </div>
            <CloseButton onClick={close} />
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6 pl-9 pr-5 pt-5" style={{ WebkitOverflowScrolling: 'touch' }}>
            {loading ? null : strips.length ? (
              <ul className="grid grid-cols-3 items-start gap-x-3 gap-y-8 sm:grid-cols-4">
                {strips.map((p) => {
                  const t = tiltOf(p.name)
                  return (
                    <li key={p.name} style={{ rotate: `${t.r}deg`, translate: `0 ${t.y}px` }}>
                      <button
                        type="button"
                        onClick={() => setViewing(p)}
                        aria-label={`Photo strip${p.created ? ` from ${dateOf(p.created)}` : ''}`}
                        className="relative block w-full rounded-[2px] outline-none transition duration-300 ease-gentle focus-visible:ring-2 focus-visible:ring-pink/70 active:scale-[0.97]"
                      >
                        <img
                          src={p.thumb ?? undefined}
                          alt=""
                          draggable={false}
                          decoding="async"
                          className="block h-auto w-full rounded-[2px] bg-white opacity-0 transition-opacity duration-700"
                          style={{ boxShadow: '0 2px 6px -1px rgb(120 90 80 / .3)' }}
                          onLoad={(e) => (e.currentTarget.style.opacity = '1')}
                        />
                        <Magnet kind={t.m} className="absolute left-1/2 top-0 w-7" style={{ translate: '-50% -42%' }} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="flex min-h-full flex-col items-center justify-center pb-6">
                <div className="grid w-full grid-cols-3 gap-x-3" aria-hidden="true">
                  {[-3, 2.5, -1.5].map((r, i) => (
                    <div key={i} className="relative" style={{ rotate: `${r}deg`, translate: `0 ${i * 5}px` }}>
                      <PlaceholderStrip tone={i} className="block h-auto w-full" />
                      <Magnet kind={MAGNETS[i]} className="absolute left-1/2 top-0 w-7" style={{ translate: '-50% -42%' }} />
                    </div>
                  ))}
                </div>
                <p className="mt-9 text-center font-serif text-[18px] text-ink">Our strips will live here</p>
                <p className="mt-1 max-w-[17rem] text-center text-[14px] leading-relaxed text-ink-soft">
                  Add a scan of a photobooth strip and it'll be stuck on the fridge with a little magnet.
                </p>
              </div>
            )}
          </div>

          <footer className="pb-5 pl-9 pr-5 pt-2">
            {note && (
              <p role="status" className="mb-2 text-center text-[13px] leading-snug text-pink-deep">
                {note}
              </p>
            )}
            <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={add} />
            <button
              type="button"
              disabled={!!busy}
              onClick={() => input.current?.click()}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold shadow-soft transition duration-300 ease-gentle active:scale-[0.98] disabled:opacity-70 ${mine}`}
            >
              {busy ?? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Add a photo strip
                </>
              )}
            </button>
          </footer>

          {viewing && <FullSize photo={viewing} onClose={() => setViewing(null)} />}
        </>
      )}
    </Overlay>
  )
}

/** One strip, as big as the screen allows. */
function FullSize({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const [src, setSrc] = useState(photo.thumb)
  const [asking, setAsking] = useState(false)
  const [working, setWorking] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  // show the small copy straight away, then swap in the big one once it's here
  useEffect(() => {
    let live = true
    fullPhotoUrl(photo.name).then((url) => {
      if (!url || !live) return
      const img = new Image()
      img.src = url
      img.decode().then(
        () => live && setSrc(url),
        () => live && setSrc(url),
      )
    })
    return () => {
      live = false
    }
  }, [photo.name])

  // Escape closes just this, not the whole fridge
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [onClose])

  const takeDown = async () => {
    setWorking(true)
    setNote(null)
    try {
      await removePhoto(photo.name)
      await refreshPhotos()
      onClose()
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Couldn't take it down. Please try again.")
      setWorking(false)
    }
  }

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Photo strip" className="fixed inset-0 z-[60] flex animate-fade-in flex-col" style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
      <div
        className="absolute inset-0"
        style={{ background: 'rgb(250 245 241 / .94)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
        onClick={onClose}
      />
      <div className="relative flex justify-end" style={{ paddingTop: 'max(env(safe-area-inset-top), 8px)', paddingRight: 'max(env(safe-area-inset-right), 8px)' }}>
        <CloseButton onClick={onClose} />
      </div>
      <div className="pointer-events-none relative flex min-h-0 flex-1 items-center justify-center px-4">
        {src && (
          <img
            src={src}
            alt={`Photo strip${photo.created ? ` from ${dateOf(photo.created)}` : ''}`}
            draggable={false}
            className="pointer-events-auto block max-h-full max-w-full rounded-[3px] bg-white object-contain"
            style={{ boxShadow: '0 18px 50px -20px rgb(120 90 80 / .45), 0 3px 10px -4px rgb(120 90 80 / .25)' }}
          />
        )}
      </div>
      <div
        className="relative flex min-h-[76px] flex-col items-center justify-center gap-2 px-4 pt-3"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 14px)' }}
      >
        {note && <p className="text-center text-[13px] text-pink-deep">{note}</p>}
        {photo.created && !asking && <p className="text-[13px] text-ink-soft">{dateOf(photo.created)}</p>}
        {asking ? (
          <div className="flex items-center gap-2">
            <span className="mr-1 text-[14px] text-ink-soft">Take it off the fridge?</span>
            <button type="button" onClick={() => setAsking(false)} className="h-11 rounded-full bg-card px-4 text-[14px] text-ink shadow-soft active:scale-95">
              Keep it
            </button>
            <button
              type="button"
              disabled={working}
              onClick={takeDown}
              className="h-11 rounded-full bg-pink-soft px-4 text-[14px] font-semibold text-pink-deep shadow-soft active:scale-95 disabled:opacity-60"
            >
              {working ? 'Taking it off…' : 'Take it off'}
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setAsking(true)} className="h-11 rounded-full px-4 text-[13px] text-ink-soft underline-offset-4 hover:underline">
            Take it off the fridge
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
