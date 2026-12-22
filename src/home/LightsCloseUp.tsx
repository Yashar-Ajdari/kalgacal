import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useSayings } from '../lib/sayings'
import { Garland, garlandGeometry } from './art/Garland'
import { CloseButton, Overlay, type OpenProps } from './Overlay'
import { readInsets } from './stage'

// Tap the fairy lights and we zoom right in on them, close enough to read our little sayings
// on the notes hanging there, starting with the one nearest where you tapped. Swipe along the
// string (or scroll, or use ← →) to read the rest. It's the same string of lights, just drawn
// big, so the zoom lines up exactly with the lights in the room. A tap anywhere goes back.

/** How big the close-up is, in pixels per room unit: big enough to read the notes (their
 *  writing ends up 16–19px tall), and on a phone small enough that a few notes are in view. */
const zoomFor = (screenWidth: number) => Math.min(9.8, Math.max(7.6, (screenWidth / 2 - 22) / 21.5))

export function LightsCloseUp({ from, box, layout, at, onClose }: OpenProps) {
  const { w, h } = box
  const scroller = useRef<HTMLDivElement>(null)
  const { groups } = useSayings()

  const view = useMemo(() => {
    const { notes } = garlandGeometry(w, h, groups)
    const k = from.width / w // the room's own pixels per unit, right now
    // clear of the notch on a phone turned sideways, where the ends then fade out softly
    const insets = readInsets()
    const width = Math.min(window.innerWidth - insets.left - insets.right, 900)
    const zoom = zoomFor(window.innerWidth)
    const height = h * zoom
    // start on the note nearest to where the lights were tapped (or on the first one)
    const half = width / zoom / 2
    const tapped = at ? (at.x - from.x) / k : -Infinity
    const nearest = notes.reduce<number | null>((best, n) => (best === null || Math.abs(n.x - tapped) < Math.abs(best - tapped) ? n.x : best), null)
    const wanted = nearest ?? w / 2
    const centre = w <= half * 2 ? w / 2 : Math.min(w - half, Math.max(half, wanted))
    // the bit of the room the close-up shows, so it can grow out of exactly that spot
    const region = { x: from.x + (centre - half) * k, y: from.y, width: half * 2 * k, height: h * k }
    return { zoom, width, height, region, scrollLeft: (centre - half) * zoom }
    // (where it starts is worked out once, as it opens)
  }, [from, w, h, at])

  // (set as soon as it's there, before the first paint, so it opens right where it should)
  const attach = useCallback(
    (el: HTMLDivElement | null) => {
      if (el) el.scrollLeft = view.scrollLeft
      scroller.current = el
    },
    [view.scrollLeft],
  )

  // a mouse wheel scrolls along the string too, and so do ← →
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      el.scrollBy({ left: (e.key === 'ArrowLeft' ? -0.6 : 0.6) * el.clientWidth, behavior: 'smooth' })
    }
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }, [])

  // the string fades out softly at the sides, so it's clear it carries on
  const edge = view.width < window.innerWidth ? 14 : 7
  const fadeEnds = `linear-gradient(90deg, transparent, #000 ${edge}%, #000 ${100 - edge}%, transparent)`

  return (
    <Overlay from={view.region} onClose={onClose} label="The fairy lights, up close" closeOnPanelTap panelStyle={{ width: view.width, height: view.height }}>
      {(close) => (
        <>
          <div
            ref={attach}
            className="lights-scroll absolute inset-0"
            style={{ maskImage: fadeEnds, WebkitMaskImage: fadeEnds }}
          >
            <div className="relative" style={{ width: w * view.zoom, height: h * view.zoom }}>
              <Garland taps={0} w={w} h={h} layout={layout} closeUp />
            </div>
          </div>
          <CloseButton onClick={close} className="absolute -top-12 right-2" />
        </>
      )}
    </Overlay>
  )
}
