import { useCallback, useEffect, useRef, useState } from 'react'
import { WelcomeHeart, type WelcomeControls } from '../components/welcome/WelcomeHeart'
import { WELCOME_COLORS } from '../components/welcome/welcome'
import { Header } from '../components/Header'
import { TabBar } from '../components/TabBar'
import { Prayers } from '../tabs/Prayers'
import { Heart } from '../components/Heart'

// DEV ONLY: http://localhost:8080/preview while `npm run dev` is running. It is not part of the
// production build at all (see App.tsx).
//
// Plays the login "Welcome home ml" animation on demand over a copy of the login page, with
// the Prayers tab appearing underneath just like the real thing.
// Handy URL options: ?color=green&speed=0.25&t=600&reduced=1  (t = jump to that moment, paused)

type Color = 'pink' | 'green'
type Run = { id: number; label: HTMLElement | null; card: HTMLElement | null; reduced: boolean }

const clampSpeed = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0.25, v)) : 1)

export default function WelcomePreview() {
  const [params] = useState(() => new URLSearchParams(window.location.search))
  const [color, setColor] = useState<Color>(params.get('color') === 'green' ? 'green' : 'pink')
  const [speed, setSpeed] = useState(() => clampSpeed(Number(params.get('speed') ?? 1)))
  const [reduced, setReduced] = useState(params.get('reduced') === '1')
  const [run, setRun] = useState<Run | null>(null)
  const [entered, setEntered] = useState(false)
  const [paused, setPaused] = useState(false)

  const controls = useRef<WelcomeControls | null>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const cardRef = useRef<HTMLElement>(null)
  const scrubRef = useRef<HTMLInputElement>(null)
  const timeRef = useRef<HTMLSpanElement>(null)
  const dragging = useRef(false)
  const forcedEnter = useRef(false) // set when the animation itself says "show the app" (e.g. a skip)
  const speedRef = useRef(speed)
  speedRef.current = speed
  const firstSeek = useRef<number | null>(params.has('t') ? Number(params.get('t')) : null)

  const replay = useCallback((withReduced: boolean) => {
    controls.current = null
    forcedEnter.current = false
    setEntered(false)
    setPaused(false)
    setRun({ id: Date.now(), label: labelRef.current, card: cardRef.current, reduced: withReduced })
  }, [])

  // Play once as soon as the fonts are ready.
  useEffect(() => {
    let live = true
    document.fonts.ready.then(() => live && replay(params.get('reduced') === '1'))
    return () => {
      live = false
    }
  }, [params, replay])

  // Keep the scrub bar and the login/app swap in step with the animation's clock.
  // (This only updates the preview's own controls; the animation runs by itself.)
  useEffect(() => {
    let raf = 0
    let shownEntered = false
    let shownPaused = false
    const tick = () => {
      const c = controls.current
      if (c) {
        const t = c.time()
        if (!dragging.current && scrubRef.current) scrubRef.current.value = String(t)
        if (timeRef.current) timeRef.current.textContent = `${(t / 1000).toFixed(2)}s / ${(c.duration / 1000).toFixed(2)}s`
        const e = forcedEnter.current || t >= c.enterAt
        if (e !== shownEntered) setEntered((shownEntered = e))
        const atEnd = t >= c.duration
        if (atEnd && !shownPaused) setPaused((shownPaused = true))
        else if (!atEnd) shownPaused = false
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const onControls = useCallback((c: WelcomeControls) => {
    controls.current = c
    c.setRate(speedRef.current)
    if (scrubRef.current) scrubRef.current.max = String(c.duration)
    ;(window as unknown as { __welcome?: WelcomeControls }).__welcome = c // for poking at in the console
    if (firstSeek.current !== null) {
      c.seek(firstSeek.current)
      firstSeek.current = null
      setPaused(true)
    }
  }, [])

  const seek = (ms: number) => {
    forcedEnter.current = false
    controls.current?.seek(ms)
    setPaused(true)
  }

  const togglePlay = () => {
    const c = controls.current
    if (!c) return
    if (paused) {
      if (c.time() >= c.duration) return replay(reduced)
      c.play()
      setPaused(false)
    } else {
      c.pause()
      setPaused(true)
    }
  }

  const button =
    'h-11 rounded-xl px-3 text-sm transition duration-300 ease-gentle bg-page hover:bg-line active:scale-[0.98]'

  return (
    <>
      {/* the app, as it appears once the animation hands over */}
      {entered && (
        <div className="mx-auto flex min-h-dvh max-w-5xl flex-col">
          <Header />
          <TabBar />
          <main className="flex-1 px-5 pt-4 pb-28 md:pb-10">
            <Prayers />
          </main>
        </div>
      )}

      {/* a copy of the login page (mirrors src/pages/Login.tsx); stays mounted so scrubbing back works */}
      <div className="fixed inset-0 z-20 overflow-auto" style={{ visibility: entered ? 'hidden' : 'visible' }}>
        <main ref={cardRef} className="flex min-h-dvh items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">
            <div className="mb-8 text-center">
              <div className="mb-3 flex items-center justify-center gap-1.5">
                <Heart className="text-pink" size={18} />
                <Heart className="text-green" size={18} />
              </div>
              <h1 className="text-4xl font-medium tracking-tight">Kalgacal</h1>
              <p className="mt-2 text-ink-soft">Welcome home.</p>
            </div>
            <div className="space-y-4 rounded-3xl bg-card p-6 shadow-soft">
              <label className="block">
                <span className="mb-1.5 block text-sm text-ink-soft">Email</span>
                <div className="h-12 w-full rounded-2xl border border-line bg-page" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm text-ink-soft">Password</span>
                <div className="h-12 w-full rounded-2xl border border-line bg-page" />
              </label>
              <button
                type="button"
                className="h-12 w-full rounded-2xl bg-pink-deep font-serif text-lg font-medium text-white shadow-soft"
              >
                <span ref={labelRef}>Welcome home</span>
              </button>
            </div>
          </div>
        </main>
      </div>

      {run && (
        <WelcomeHeart
          key={run.id}
          label={run.label}
          card={run.card}
          reduced={run.reduced}
          colors={WELCOME_COLORS[color]}
          onEnter={() => {
            forcedEnter.current = true
          }}
          onDone={() => {}}
          onControls={onControls}
        />
      )}

      {/* controls */}
      <div
        className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-md space-y-3 rounded-2xl bg-card/95 p-3 text-sm shadow-soft"
        onKeyDown={(e) => e.stopPropagation()} // so using the sliders doesn't count as "skip"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={button} onClick={() => replay(reduced)}>
            ↺ Replay
          </button>
          <button type="button" className={`${button} w-20`} onClick={togglePlay}>
            {paused ? '▶ Play' : '❚❚ Pause'}
          </button>
          <div className="flex overflow-hidden rounded-xl border border-line">
            {(['pink', 'green'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-11 px-3 transition duration-300 ease-gentle ${
                  color === c ? (c === 'pink' ? 'bg-pink-soft text-pink-deep' : 'bg-green-soft text-green-deep') : ''
                }`}
              >
                {c === 'pink' ? 'Mariam' : 'Yashar'}
              </button>
            ))}
          </div>
          <label className="flex h-11 items-center gap-1.5 px-1 text-ink-soft">
            <input
              type="checkbox"
              checked={reduced}
              onChange={(e) => {
                setReduced(e.target.checked)
                replay(e.target.checked)
              }}
            />
            Reduced motion
          </label>
        </div>
        <label className="flex items-center gap-3">
          <span className="w-12 text-ink-soft">Speed</span>
          <input
            type="range"
            min={0.25}
            max={1}
            step={0.05}
            value={speed}
            onChange={(e) => {
              const v = clampSpeed(Number(e.target.value))
              setSpeed(v)
              controls.current?.setRate(v)
            }}
            className="h-11 flex-1 accent-pink-deep"
          />
          <span className="w-12 text-right tabular-nums">{speed.toFixed(2)}×</span>
        </label>
        <label className="flex items-center gap-3">
          <span className="w-12 text-ink-soft">Time</span>
          <input
            ref={scrubRef}
            name="scrub"
            type="range"
            min={0}
            max={1800}
            step={1}
            defaultValue={0}
            onPointerDown={() => {
              dragging.current = true
              controls.current?.pause()
              setPaused(true)
            }}
            onPointerUp={() => (dragging.current = false)}
            onChange={(e) => seek(Number(e.target.value))}
            className="h-11 flex-1 accent-pink-deep"
          />
          <span ref={timeRef} className="w-24 text-right tabular-nums text-ink-soft">
            0.00s
          </span>
        </label>
      </div>
    </>
  )
}
