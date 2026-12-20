import { useEffect, type RefObject } from 'react'

// Choosing several days at once by dragging across them in the month.
//
//   Laptop: hold the mouse button down on a day and drag. A plain click still chooses one day.
//   Phone:  touch a day and hold it for a moment (it gets chosen), then slide. A quick swipe
//           sideways still changes the month, and moving up or down straight away still
//           scrolls: only a finger that's been held still turns into choosing.
//
// Every day between the first one and the one under the pointer gets chosen, like marking out
// a stretch of time. Starting on a day that's already chosen lets go of them instead. Sliding
// back shrinks it again; whatever was chosen before the drag is left as it was.
//
// The days are found by their data-pt="day:2027-03-12" (and skipped when disabled).

/** how long a finger has to stay put before sliding chooses days (ms) */
const HOLD = 280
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
        // a second finger: that's a pinch, not choosing days (what's chosen stays chosen)
        if (drag.id !== e.pointerId) end()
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
      // it's ours now: no swiping to another month while choosing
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
    // no "copy / look up" menu from holding a day
    const menu = (e: Event) => {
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
    el.addEventListener('contextmenu', menu)
    el.addEventListener('click', click, true)
    return () => {
      end()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('touchmove', touchMove)
      el.removeEventListener('contextmenu', menu)
      el.removeEventListener('click', click, true)
    }
  }, [grid, options])
}
