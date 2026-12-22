import { useEffect, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import './motion.css'

// How the prayer tracker moves (and our together calendar, between its Month and Year):
//
//   zoomLevel  Day ⇄ Month ⇄ Year, like a calendar app: zooming in, the page grows out of the
//              thing you picked (a day in the month, a month in the year); zooming out, it
//              shrinks back into it. Uses the browser's View Transitions (Safari 18+, Chrome),
//              so it's smooth and drawn by the graphics chip. Elsewhere it simply fades.
//   slideIn    the next or previous day (or month, or year) slides in from that side.
//   useGestures  swipe sideways for the day before or after; pinch to zoom on a phone.
//
// The views mark what can be zoomed into with data-pt="day:2027-03-12" or "month:2027-03",
// and the part that stands for the whole view with data-pt-frame.

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const EASE_OUT = 'cubic-bezier(.2,.8,.3,1)'

type Box = { x: number; y: number; w: number }
const boxOf = (el: Element | null | undefined): Box | null => {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }
}

let zooming = false
export const isZooming = () => zooming

/**
 * Change level with a zoom. `key` names the finer view's place inside the coarser one, e.g.
 * "day:2027-03-12" when going between that day and its month.
 */
export function zoomLevel(dir: 'in' | 'out', key: string, stage: HTMLElement, keep: HTMLElement | null, update: () => void) {
  if (typeof document.startViewTransition !== 'function' || calm() || document.visibilityState !== 'visible') {
    flushSync(update)
    stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm() ? 1 : 260, easing: 'ease-out' })
    return
  }
  const anchorEl = () => stage.querySelector(`[data-pt="${key}"]`)
  const frameEl = () => stage.querySelector('[data-pt-frame]')
  // the thing zoomed into lives in the coarser view; the finer view is the whole frame
  let anchor = dir === 'in' ? boxOf(anchorEl()) : null
  let frame = dir === 'out' ? boxOf(frameEl()) : null

  const root = document.documentElement
  root.dataset.vt = 'levels'
  if (keep) keep.style.viewTransitionName = 'pt-keep' // the header stays put
  zooming = true
  const t = document.startViewTransition(() => {
    flushSync(update)
    if (dir === 'out') anchor = boxOf(anchorEl())
    else frame = boxOf(frameEl())
  })
  t.ready
    .then(() => {
      const F = frame ?? { x: window.innerWidth / 2, y: window.innerHeight / 2, w: window.innerWidth }
      const A = anchor ?? { x: F.x, y: F.y, w: F.w * 0.6 }
      const s = Math.max(0.02, A.w / F.w)
      // shrink the whole page so the finer view sits on the anchor, and the opposite
      const small = `translate(${A.x - s * F.x}px, ${A.y - s * F.y}px) scale(${s})`
      const big = `translate(${F.x - A.x / s}px, ${F.y - A.y / s}px) scale(${1 / s})`
      const opts = { duration: 460, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' as const }
      root.animate([{ transform: 'none', opacity: 1 }, { opacity: 0, offset: 0.5 }, { transform: dir === 'in' ? big : small, opacity: 0 }], {
        ...opts,
        pseudoElement: '::view-transition-old(root)',
      })
      root.animate([{ transform: dir === 'in' ? small : big, opacity: 0 }, { opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }], {
        ...opts,
        pseudoElement: '::view-transition-new(root)',
      })
    })
    .catch(() => {})
  const clear = () => {
    zooming = false
    delete root.dataset.vt
    if (keep) keep.style.viewTransitionName = ''
  }
  t.finished.then(clear, clear)
}

let sliding: Animation | null = null

/** The new day (or month, or year) slides in from the side it's on: dir 1 = later, -1 = earlier. */
export function slideIn(el: HTMLElement, dir: -1 | 1) {
  sliding?.cancel()
  if (calm()) return
  sliding = el.animate([{ transform: `translateX(${dir * 44}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], {
    duration: 280,
    easing: EASE_OUT,
  })
}

/** After a swipe: carry on off the side the finger was going, then bring the next one in. */
export function slideAway(el: HTMLElement, dir: -1 | 1, dx: number, update: () => void) {
  sliding?.cancel()
  el.style.transform = ''
  if (calm()) {
    flushSync(update)
    return
  }
  const out = el.animate([{ transform: `translateX(${dx}px)`, opacity: 1 }, { transform: `translateX(${-dir * el.offsetWidth * 0.5}px)`, opacity: 0 }], {
    duration: 140,
    easing: 'cubic-bezier(.4,0,1,1)',
    fill: 'forwards',
  })
  sliding = out
  out.onfinish = () => {
    flushSync(update)
    out.cancel()
    slideIn(el, dir)
  }
}

/**
 * Something else has taken this finger over (choosing days by holding one and sliding): the
 * swipes and pinches below leave it alone until it lifts, so nothing slides or zooms meanwhile.
 * `from` is anything inside the stage.
 */
export function claimFinger(from: Element, pointerId: number) {
  from.dispatchEvent(new CustomEvent<number>('pt-claim', { bubbles: true, detail: pointerId }))
}

export type Gestures = {
  /** can we go to the day (or month, or year) before (-1) or after (1)? */
  canStep: (dir: -1 | 1) => boolean
  /** a swipe went far enough: go there (dx = how far the finger had dragged things) */
  step: (dir: -1 | 1, dx: number) => void
  canZoom: (dir: 'in' | 'out') => boolean
  /** a pinch went far enough: zoom in (fingers apart) or out (together), around this point */
  zoom: (dir: 'in' | 'out', x: number, y: number) => void
}

/**
 * Swipes and pinches on the tracker. `stage` catches them (its CSS lets the page still scroll
 * up and down); `mover` is what follows the fingers.
 */
export function useGestures(
  stage: RefObject<HTMLElement | null>,
  mover: RefObject<HTMLElement | null>,
  handlers: RefObject<Gestures>,
  on: boolean,
) {
  useEffect(() => {
    const el = stage.current
    if (!el || !on) return
    type Pt = { x: number; y: number; x0: number; y0: number; t: number; vx: number }
    const pts = new Map<number, Pt>()
    let mode: 'idle' | 'maybe' | 'swipe' | 'pinch' | 'done' = 'idle'
    let d0 = 1
    let origin = '50% 50%'
    let noClickUntil = 0

    const h = () => handlers.current
    const both = () => [...pts.values()].slice(0, 2)
    const spread = () => {
      const [a, b] = both()
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const middle = () => {
      const [a, b] = both()
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }
    const settle = () => {
      const m = mover.current
      if (!m || !m.style.transform) return
      const from = m.style.transform
      const at = m.style.transformOrigin
      m.style.transform = ''
      if (!calm()) m.animate([{ transform: from, transformOrigin: at }, { transform: 'none', transformOrigin: at }], { duration: 300, easing: EASE_OUT })
    }

    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, vx: 0 })
      if (pts.size === 1) mode = 'maybe'
      else if (pts.size === 2 && mode !== 'done') {
        // a second finger: it's a pinch, not a swipe
        if (mode === 'swipe') settle()
        mode = 'pinch'
        d0 = Math.max(1, spread())
        const m = mover.current
        if (m) {
          const r = m.getBoundingClientRect()
          const c = middle()
          origin = `${c.x - r.left}px ${c.y - r.top}px`
        }
        for (const id of pts.keys()) {
          try {
            el.setPointerCapture(id)
          } catch {
            /* that finger has already gone */
          }
        }
      }
    }

    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId)
      if (!p) return
      const dt = Math.max(1, e.timeStamp - p.t)
      p.vx = p.vx * 0.4 + ((e.clientX - p.x) / dt) * 0.6
      p.x = e.clientX
      p.y = e.clientY
      p.t = e.timeStamp
      const m = mover.current
      if (mode === 'maybe') {
        const dx = p.x - p.x0
        const dy = p.y - p.y0
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          mode = 'swipe'
          p.x0 = p.x - Math.sign(dx) * 10
          el.setPointerCapture(e.pointerId)
        } else if (Math.abs(dy) > 10) mode = 'idle' // scrolling up or down: leave it to the page
      }
      if (mode === 'swipe' && m) {
        let dx = p.x - p.x0
        if (!h().canStep(dx > 0 ? -1 : 1)) dx *= 0.22 // nothing that way: just a little give
        m.style.transform = `translateX(${dx}px)`
      } else if (mode === 'pinch' && m && pts.size >= 2) {
        const s = spread() / d0
        const c = middle()
        const dir = s > 1 ? 'in' : 'out'
        if ((s > 1.3 || s < 0.75) && h().canZoom(dir)) {
          mode = 'done'
          h().zoom(dir, c.x, c.y)
          return
        }
        // a little give under the fingers, so it feels like it's listening
        const give = h().canZoom(dir) ? 0.3 : 0.08
        const f = Math.min(1.12, Math.max(0.9, 1 + (s - 1) * give))
        m.style.transformOrigin = origin
        m.style.transform = `scale(${f})`
      }
    }

    const up = (e: PointerEvent) => {
      const p = pts.get(e.pointerId)
      if (!p) return
      pts.delete(e.pointerId)
      if (mode === 'swipe') {
        const dx = p.x - p.x0
        const dir: -1 | 1 = dx > 0 ? -1 : 1
        noClickUntil = performance.now() + 400
        const far = Math.abs(dx) > 70 || (Math.abs(dx) > 24 && Math.abs(p.vx) > 0.35 && Math.sign(p.vx) === Math.sign(dx))
        if (e.type === 'pointerup' && far && h().canStep(dir)) h().step(dir, dx)
        else settle()
        mode = 'idle'
      } else if (mode === 'pinch') {
        noClickUntil = performance.now() + 400
        settle()
        mode = pts.size ? 'done' : 'idle'
      } else if (!pts.size) mode = 'idle'
      if (!pts.size && mode === 'done') mode = 'idle'
    }

    // no accidental taps at the end of a swipe or pinch
    const click = (e: MouseEvent) => {
      if (performance.now() < noClickUntil) {
        e.stopPropagation()
        e.preventDefault()
      }
    }
    // a finger someone else has claimed (claimFinger): no swipe or pinch till all fingers lift
    const claim = (e: Event) => {
      if (!pts.has((e as CustomEvent<number>).detail)) return
      if (mode === 'swipe' || mode === 'pinch') settle()
      mode = 'done'
    }
    // Safari on a phone: don't zoom the whole page when pinching here
    const noPageZoom = (e: Event) => e.preventDefault()
    const touch = navigator.maxTouchPoints > 0

    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    el.addEventListener('pt-claim', claim)
    if (touch) {
      el.addEventListener('gesturestart', noPageZoom)
      el.addEventListener('gesturechange', noPageZoom)
    }
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('pt-claim', claim)
      el.removeEventListener('gesturestart', noPageZoom)
      el.removeEventListener('gesturechange', noPageZoom)
    }
  }, [stage, mover, handlers, on])
}
