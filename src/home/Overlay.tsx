import { useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { Layout } from './stage'

// Things in the room that open up right where they are (the fridge, the fairy lights).
//
// The room softly blurs behind a light veil, and the thing grows out of its place in the
// room to fill the middle of the screen; closing shrinks it back. Tap the veil, the little
// ×, or press Escape to close. With reduced motion it simply fades.

export type Rect = { x: number; y: number; width: number; height: number }

/** What a room object's opened-up view is given. */
export type OpenProps = {
  /** where the object is on screen right now, in pixels */
  from: Rect
  /** its box in room units */
  box: { x: number; y: number; w: number; h: number }
  layout: Layout
  /** where it was tapped, in pixels (not when opened from the keyboard) */
  at?: { x: number; y: number } | null
  onClose: () => void
}

const OPEN_MS = 560
const CLOSE_MS = 380
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Overlay({
  from,
  onClose,
  label,
  panelClassName = '',
  panelStyle,
  closeOnPanelTap = false,
  children,
}: {
  /** where the panel grows from (and shrinks back to) */
  from: Rect
  onClose: () => void
  label: string
  panelClassName?: string
  panelStyle?: CSSProperties
  /** a tap anywhere closes it, not just outside the panel */
  closeOnPanelTap?: boolean
  children: (close: () => void) => ReactNode
}) {
  const veil = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const done = useRef(onClose)
  done.current = onClose

  // how to place the panel over `from`
  const fromTransform = useCallback(() => {
    const to = panel.current!.getBoundingClientRect()
    const s = Math.max(0.02, Math.min(from.width / to.width, from.height / to.height))
    const dx = from.x + from.width / 2 - (to.left + to.width / 2)
    const dy = from.y + from.height / 2 - (to.top + to.height / 2)
    return `translate(${dx}px, ${dy}px) scale(${s})`
  }, [from])

  useLayoutEffect(() => {
    const p = panel.current
    const v = veil.current
    if (!p || !v) return
    const fade = v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN_MS * 0.8, easing: 'ease-out', fill: 'backwards' })
    const grow = reduced()
      ? p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out', fill: 'backwards' })
      : p.animate(
          [
            { transform: fromTransform(), opacity: 0 },
            { opacity: 1, offset: 0.3 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: OPEN_MS, easing: 'cubic-bezier(0.22, 0.75, 0.2, 1)', fill: 'backwards' },
        )
    p.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
    return () => {
      fade.cancel()
      grow.cancel()
    }
  }, [fromTransform])

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    const p = panel.current
    const v = veil.current
    if (!p || !v) return done.current()
    const fade = { duration: CLOSE_MS, easing: 'ease-in', fill: 'forwards' } as const
    v.animate([{ opacity: 1 }, { opacity: 0 }], fade)
    const a = reduced()
      ? p.animate([{ opacity: 1 }, { opacity: 0 }], { ...fade, duration: 240 })
      : p.animate(
          [
            { transform: 'none', opacity: 1 },
            { opacity: 1, offset: 0.7 },
            { transform: fromTransform(), opacity: 0 },
          ],
          { duration: CLOSE_MS, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'forwards' },
        )
    a.finished.then(
      () => done.current(),
      () => done.current(),
    )
  }, [fromTransform])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) close()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [close])

  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-50" style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
      <div
        ref={veil}
        className="absolute inset-0"
        style={{ background: 'rgb(248 238 232 / .72)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}
        onClick={close}
      />
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{
          paddingTop: 'max(env(safe-area-inset-top), 12px)',
          paddingBottom: 'max(env(safe-area-inset-bottom), 12px)',
          paddingLeft: 'env(safe-area-inset-left)',
          paddingRight: 'env(safe-area-inset-right)',
        }}
      >
        <div
          ref={panel}
          className={`pointer-events-auto relative ${panelClassName}`}
          style={{ transformOrigin: '50% 50%', ...panelStyle }}
          onClick={closeOnPanelTap ? close : undefined}
        >
          {children(close)}
        </div>
      </div>
    </div>
  )
}

/** The little round × in an opened-up view's corner. */
export function CloseButton({ onClick, className = '', label = 'Close' }: { onClick: () => void; className?: string; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      data-autofocus
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={`flex h-11 w-11 items-center justify-center rounded-full text-ink-soft outline-none transition duration-300 ease-gentle hover:bg-white/60 focus-visible:ring-2 focus-visible:ring-pink/60 active:scale-95 ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  )
}
