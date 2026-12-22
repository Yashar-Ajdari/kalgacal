import { useRef, useState, type FormEvent } from 'react'
import { CloseButton, Overlay, type Rect } from '../home/Overlay'
import { useAuth } from '../lib/auth'
import { addSaying, removeSaying, retrySayings, SAYING_MAX, useSayings, type Saying } from '../lib/sayings'
import { Heart } from './Heart'

// Our little sayings, from the ••• menu: hang a new one up on the fairy lights, or take one
// down. Both of us can. What's typed is kept exactly as it is (no autocorrect), because our
// sayings are spelled our way.

export function SayingsSheet({ from, onClose }: { from: Rect; onClose: () => void }) {
  const { status, sayings, groups } = useSayings()
  const { profile } = useAuth()
  const [text, setText] = useState('')
  const [beside, setBeside] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  const list = useRef<HTMLDivElement>(null)

  const last = sayings[sayings.length - 1]
  const length = [...text.trim()].length
  const ready = status === 'ready'
  const mine = profile?.color === 'green' ? 'bg-green-soft text-green-deep' : 'bg-pink-soft text-pink-deep'

  const hang = async (e: FormEvent) => {
    e.preventDefault()
    if (!ready || !length || length > SAYING_MAX || busy) return
    setBusy(true)
    setNote(null)
    const ok = await addSaying(text, beside)
    setBusy(false)
    // show it, at the end of the list
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' })
    if (ok) {
      setText('')
      setBeside(false)
      setNote({ text: 'Hung up on the lights' })
    } else {
      setNote({ text: 'That didn’t save. Please try again.', bad: true })
    }
  }

  const takeDown = async (s: Saying) => {
    setAsking(null)
    setNote(null)
    if (!(await removeSaying(s.id))) setNote({ text: `Couldn’t take “${s.text}” down. Please try again.`, bad: true })
  }

  return (
    <Overlay
      from={from}
      onClose={onClose}
      label="Our little sayings"
      panelClassName="flex flex-col overflow-hidden rounded-[30px] bg-card shadow-soft"
      panelStyle={{ width: 'min(calc(100vw - 24px), 420px)', maxHeight: 'min(100%, 720px)' }}
    >
      {(close) => (
        <>
          <header className="px-6 pb-2 pt-6">
            <h2 className="flex items-center gap-2 text-[22px] text-ink">
              Our little sayings <Heart size={14} className="text-pink" />
            </h2>
            <p className="mt-1 text-[14px] leading-snug text-ink-soft">They hang from the fairy lights in our room, spelled exactly the way you write them.</p>
          </header>
          <CloseButton onClick={close} className="absolute right-3 top-3" />

          {status === 'setup' && (
            <p className="mx-6 mt-2 rounded-2xl bg-page px-4 py-3 text-[13px] leading-snug text-ink-soft">
              The sayings aren’t set up in Supabase yet. Run <span className="font-semibold">008_light_sayings.sql</span> in Supabase → SQL Editor, then come back.
            </p>
          )}
          {status === 'error' && (
            <p className="mx-6 mt-2 rounded-2xl bg-page px-4 py-3 text-[13px] leading-snug text-ink-soft">
              Couldn’t reach our sayings.{' '}
              <button type="button" onClick={retrySayings} className="font-semibold text-ink underline underline-offset-2">
                Try again
              </button>
            </p>
          )}

          <form onSubmit={hang} className="px-6 pt-3">
            <label className="sr-only" htmlFor="new-saying">
              A new saying
            </label>
            <div className="relative">
              <input
                id="new-saying"
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                  setNote(null)
                }}
                disabled={!ready}
                placeholder="a new saying…"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="done"
                className="h-12 w-full rounded-2xl bg-page px-4 pr-14 font-serif text-[17px] italic text-ink outline-none ring-pink/40 placeholder:text-ink-soft/60 focus:ring-2 disabled:opacity-60"
              />
              {length > SAYING_MAX - 10 && (
                <span className={`absolute right-4 top-1/2 -translate-y-1/2 text-[12px] tabular-nums ${length > SAYING_MAX ? 'text-pink-deep' : 'text-ink-soft'}`}>
                  {SAYING_MAX - length}
                </span>
              )}
            </div>
            {last && (
              <label className="mt-3 flex items-center gap-2.5 text-[14px] text-ink-soft">
                <input type="checkbox" checked={beside} disabled={!ready} onChange={(e) => setBeside(e.target.checked)} className="h-5 w-5 shrink-0 accent-[#6fa076]" />
                <span>
                  Hang it right beside “<span className="font-serif italic">{last.text}</span>”, as a pair
                </span>
              </label>
            )}
            <button
              type="submit"
              disabled={!ready || !length || length > SAYING_MAX || busy}
              className={`mt-4 flex h-12 w-full items-center justify-center rounded-full text-[15px] font-semibold shadow-soft transition duration-300 ease-gentle active:scale-[0.98] disabled:opacity-50 ${mine}`}
            >
              {busy ? 'Hanging it up…' : 'Hang it up'}
            </button>
            <p role="status" className={`mt-2 min-h-5 text-center text-[13px] ${note?.bad ? 'text-pink-deep' : 'text-ink-soft'}`}>
              {note && (
                <>
                  {note.text} {!note.bad && <Heart size={11} className="inline-block text-pink" />}
                </>
              )}
            </p>
          </form>

          {/* everything that's hanging now (a pair sits together); tap × to take one down */}
          <div ref={list} className="min-h-0 flex-1 overflow-y-auto border-t border-ink/5 px-5 pb-6 pt-4">
            <p className="mb-3 px-1 text-[13px] text-ink-soft">On the lights now</p>
            <ul className="flex flex-wrap gap-2">
              {groups.map((g) => (
                <li key={g[0].id} className={`flex max-w-full flex-wrap gap-1 ${g.length > 1 ? 'rounded-xl bg-page p-1' : ''}`}>
                  {g.map((s) =>
                    asking === s.id ? (
                      <span key={s.id} className="flex h-9 shrink-0 items-center gap-1 rounded-lg bg-page pl-3 pr-1 text-[13px] text-ink-soft ring-1 ring-ink/10">
                        Take down?
                        <button type="button" onClick={() => void takeDown(s)} className="h-7 rounded-md px-2 font-semibold text-pink-deep hover:bg-card">
                          Yes
                        </button>
                        <button type="button" onClick={() => setAsking(null)} className="h-7 rounded-md px-2 hover:bg-card">
                          Keep
                        </button>
                      </span>
                    ) : (
                      <span key={s.id} className="flex min-h-9 max-w-full shrink-0 items-center rounded-lg bg-[#fffefc] pl-3 shadow-[0_1px_4px_-1px_rgb(120_90_80/.25)]">
                        <span className="font-serif text-[15px] italic text-[#857a75]">{s.text}</span>
                        <button
                          type="button"
                          aria-label={`Take “${s.text}” down`}
                          disabled={!ready || s.id.startsWith('new-')}
                          onClick={() => setAsking(s.id)}
                          className="flex h-9 w-8 items-center justify-center text-ink-soft/60 hover:text-ink-soft disabled:opacity-0"
                        >
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6L6 18" />
                          </svg>
                        </button>
                      </span>
                    ),
                  )}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </Overlay>
  )
}
