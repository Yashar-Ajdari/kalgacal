import { useEffect, type RefObject } from 'react'
import { calm, claimFinger } from '../prayers/motion'

// Choosing several days at once by dragging across them in the month.
//
//   Laptop: hold the mouse button down on a day and drag. A plain click still chooses one day.
//   Phone:  like choosing photos on an iPhone. A quick swipe sideways still changes the month,
//           moving up or down straight away still scrolls, and a plain tap still chooses one
//           day. But touch a day and hold it still for a moment, and it gives a soft little pop
//           (and gets chosen): from then on sliding chooses days, and nothing else moves (no
//           other month, no scrolling, no pinching) until the finger lifts.
//
// Every day between the first one and the one under the pointer gets chosen, like marking out
// a stretch of time. Starting on a day that's already chosen lets go of them instead. Sliding
// back shrinks it again; whatever was chosen before the drag is left as it was.
//
// The days are found by their data-pt="day:2027-03-12" (and skipped when disabled); the pop
// moves their data-face (the circle with the date) and data-halo (a soft ring behind it).

/** how long a finger has to stay put before sliding chooses days (ms) */
const HOLD = 300
/** how far a finger can wander while holding and still count as holding (px) */
const STILL = 8

type Options = {
  chosen: string[]
  onChoose: (days: string[]) => void
}

export function useDragSelect(grid: RefObject<HTMLElement | null>, options: RefObject<Options>) {
  useEffect(() => {
    const el = grid.current
    if (!el) return

    type Drag = {
      id: number
      touch: boolean
      x0: number
      y0: number
      start: string
      /** what was chosen before, and whether this drag adds days or lets them go */
      before: string[]
      add: boolean
      on: boolean
      last: string
      timer: number
    }
    let drag: Drag | null = null
    let noClickUntil = 0

    const dayAt = (x: number, y: number) => {
      const b = document.elementFromPoint(x, y)?.closest<HTMLButtonElement>('[data-pt^="day:"]')
      return b && !b.disabled && el.contains(b) ? b.dataset.pt!.slice(4) : null
    }
    const daysHere = () =>
      [...el.querySelectorAll<HTMLButtonElement>('[data-pt^="day:"]')].filter((b) => !b.disabled).map((b) => b.dataset.pt!.slice(4))

    /** choose (or let go of) every day from where the drag started to `to` */
    const reach = (to: string) => {
      if (!drag) return
      drag.last = to
      const [a, b] = drag.start < to ? [drag.start, to] : [to, drag.start]
      const span = new Set(daysHere().filter((d) => d >= a && d <= b))
      const next = drag.add ? [...new Set([...drag.before, ...span])].sort() : drag.before.filter((d) => !span.has(d))
      options.current.onChoose(next)
    }

    /** the soft little pop a held day gives, so you know choosing has begun */
    const pop = (day: string) => {
      const b = el.querySelector<HTMLElement>(`[data-pt="day:${day}"]`)
      const halo = b?.querySelector('[data-halo]')
      const face = b?.querySelector('[data-face]')
      if (!b || !halo || !face) return
      b.style.zIndex = '1' // the ring spreads over the days around it, not under them
      const ring = halo.animate(
        calm()
          ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }]
          : [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, offset: 0.2 }, { opacity: 0, transform: 'scale(2.1)' }],
        { duration: calm() ? 420 : 560, easing: 'cubic-bezier(.2,.7,.3,1)' },
      )
      ring.onfinish = ring.oncancel = () => {
        b.style.zIndex = ''
      }
      if (!calm()) face.animate([{ transform: 'none' }, { transform: 'scale(1.18)', offset: 0.35 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' })
    }

    const begin = () => {
      if (!drag) return
      const before = options.current.chosen
      drag.on = true
      drag.before = before
      drag.add = !before.includes(drag.start)
      try {
        el.setPointerCapture(drag.id) // keep hearing it, wherever it goes
      } catch {
        /* already gone */
      }
      if (drag.touch) {
        claimFinger(el, drag.id) // the month stays put while choosing
        pop(drag.start)
      }
      reach(drag.start)
    }

    const end = () => {
      if (!drag) return
      window.clearTimeout(drag.timer)
      if (drag.on) noClickUntil = performance.now() + 400 // the click at the end isn't a tap
      drag = null
    }

    const down = (e: PointerEvent) => {
      if (drag) {
        if (drag.id === e.pointerId) return
        // a second finger while choosing: the first one carries on choosing
        if (drag.on && drag.touch) return
        // a second finger before that: it's a pinch, not choosing days (what's chosen stays chosen)
        end()
        return
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return
      const day = dayAt(e.clientX, e.clientY)
      if (!day) return
      const touch = e.pointerType !== 'mouse'
      drag = { id: e.pointerId, touch, x0: e.clientX, y0: e.clientY, start: day, before: [], add: true, on: false, last: day, timer: 0 }
      if (touch) drag.timer = window.setTimeout(begin, HOLD)
    }

    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      if (!drag.on) {
        if (drag.touch) {
          // it moved before the hold: a swipe or a scroll, so leave it be
          if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > STILL) end()
        } else {
          // the mouse: choosing starts as soon as it reaches another day
          const day = dayAt(e.clientX, e.clientY)
          if (day && day !== drag.start) {
            begin()
            reach(day)
          }
        }
        return
      }
      // it's ours now: the swipes never even hear it
      e.stopPropagation()
      const day = dayAt(e.clientX, e.clientY)
      if (day && day !== drag.last) reach(day)
    }

    // (pointerup isn't stopped: the swipe code needs to hear the finger's gone)
    const up = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) end()
    }

    // while choosing with a finger, the page mustn't scroll
    const touchMove = (e: TouchEvent) => {
      if (drag?.on && e.cancelable) e.preventDefault()
    }
    // holding a day on a phone: no "copy / look up" menu, no text getting highlighted
    const noMenu = (e: Event) => {
      if (drag?.touch) e.preventDefault()
    }
    const click = (e: MouseEvent) => {
      if (performance.now() < noClickUntil) {
        e.stopPropagation()
        e.preventDefault()
      }
    }

    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('touchmove', touchMove, { passive: false })
    el.addEventListener('contextmenu', noMenu)
    el.addEventListener('selectstart', noMenu)
    el.addEventListener('click', click, true)
    return () => {
      end()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('touchmove', touchMove)
      el.removeEventListener('contextmenu', noMenu)
      el.removeEventListener('selectstart', noMenu)
      el.removeEventListener('click', click, true)
    }
  }, [grid, options])
}
