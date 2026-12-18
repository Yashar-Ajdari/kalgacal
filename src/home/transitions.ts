import { flushSync } from 'react-dom'
import { HOME_OBJECTS, boxOf } from './objects'
import { currentStage } from './stage'

// The soft zooms between the room and its pages, using the browser's own View Transitions
// (Safari 18+, Chrome, Edge): smooth, and drawn by the graphics chip. Where they aren't
// available the page simply changes. The animations themselves are in index.css.
//
//   into: the room glides in towards the thing you tapped and fades, the page settles in
//   home: the page fades back, the room glides out from that same thing

type Kind = 'into' | 'home'
type Point = { x: number; y: number }

let running = 0

export function zoomTransition(kind: Kind, point: Point | null, update: () => void) {
  if (typeof document.startViewTransition !== 'function' || document.visibilityState !== 'visible') {
    update()
    return
  }
  const root = document.documentElement
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const p = point ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  root.style.setProperty('--vt-x', `${Math.round(p.x)}px`)
  root.style.setProperty('--vt-y', `${Math.round(p.y)}px`)
  root.dataset.vt = reduce ? 'fade' : kind
  const mine = ++running
  const t = document.startViewTransition(() => flushSync(update))
  const clear = () => {
    if (mine === running) delete root.dataset.vt
  }
  t.finished.then(clear, clear)
}

/** The middle of a room object on screen, worked out without the room being there. */
export function objectPoint(id: string): Point | null {
  const o = HOME_OBJECTS.find((x) => x.id === id)
  if (!o) return null
  const stage = currentStage()
  const b = boxOf(o, stage.layout)
  if (!b) return null
  return { x: stage.ox + (b.x + b.w / 2) * stage.k, y: stage.oy + (b.y + b.h / 2) * stage.k }
}

/** Which room object opens a page, e.g. '/prayers' → the prayer mats. */
export const objectFor = (path: string) => HOME_OBJECTS.find((o) => o.to === path)?.id ?? null
