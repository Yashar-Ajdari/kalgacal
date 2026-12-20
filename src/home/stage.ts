import { useLayoutEffect, useState, type RefObject } from 'react'

// Where the room sits on the screen.
//
// The room is drawn in its own units ("room units"), in one of two shapes: tall for phones
// held upright, wide for laptops. It is scaled to fit inside the safe area (clear of the
// iPhone's Dynamic Island and home bar), and the wall and floor carry on past its edges so
// the whole screen is always filled.

export type Layout = 'portrait' | 'landscape'
export type Insets = { top: number; right: number; bottom: number; left: number }

/** The room's size in each shape, in room units, and where the wall meets the floor. */
export const ROOM = {
  portrait: { w: 400, h: 740, floor: 470 },
  landscape: { w: 1200, h: 720, floor: 470 },
} as const

/** Kept clear at the top (below the safe area) for the little menu button. */
const TOP_BAR = 56
/** Never scaled up more than this, so big screens don't get a giant room. */
const MAX_SCALE = { portrait: 1.6, landscape: 1.35 }

export type Stage = {
  layout: Layout
  /** pixels per room unit */
  k: number
  /** where the room's top-left corner is on screen, in pixels */
  ox: number
  oy: number
  /** the screen's size in pixels */
  vw: number
  vh: number
}

export function computeStage(vw: number, vh: number, insets: Insets): Stage {
  const top = insets.top + TOP_BAR
  const bw = Math.max(1, vw - insets.left - insets.right)
  const bh = Math.max(1, vh - top - insets.bottom)
  const fit = (l: Layout) => Math.min(bw / ROOM[l].w, bh / ROOM[l].h, MAX_SCALE[l])
  // Tall screens get the tall room. So does a squarish window, where the wide room would
  // come out small and the tall one much bigger.
  const layout: Layout = vw < vh || (fit('landscape') < 0.8 && fit('portrait') > fit('landscape') * 1.2) ? 'portrait' : 'landscape'
  const room = ROOM[layout]
  const k = fit(layout)
  return {
    layout,
    k,
    ox: insets.left + (bw - room.w * k) / 2,
    oy: top + (bh - room.h * k) / 2,
    vw,
    vh,
  }
}

let probe: HTMLDivElement | null = null

/** The safe-area insets (notch, Dynamic Island, home bar) in pixels. */
export function readInsets(): Insets {
  if (!probe) {
    probe = document.createElement('div')
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText =
      'position:fixed;inset:0;visibility:hidden;pointer-events:none;' +
      'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
    document.body.appendChild(probe)
  }
  const cs = getComputedStyle(probe)
  const px = (v: string) => parseFloat(v) || 0
  return { top: px(cs.paddingTop), right: px(cs.paddingRight), bottom: px(cs.paddingBottom), left: px(cs.paddingLeft) }
}

/** The room's place on screen right now (for when the room itself isn't showing). */
export const currentStage = () => computeStage(window.innerWidth, window.innerHeight, readInsets())

/** The room's place on screen, kept up to date as the screen turns or the window resizes. */
export function useStage(box: RefObject<HTMLElement | null>): Stage {
  const [stage, setStage] = useState(currentStage)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const update = () => {
      const next = computeStage(el.clientWidth || window.innerWidth, el.clientHeight || window.innerHeight, readInsets())
      setStage((s) =>
        s.layout === next.layout && s.k === next.k && s.ox === next.ox && s.oy === next.oy && s.vw === next.vw && s.vh === next.vh
          ? s
          : next,
      )
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    window.addEventListener('orientationchange', update)
    return () => {
      ro.disconnect()
      window.removeEventListener('orientationchange', update)
    }
  }, [box])
  return stage
}
