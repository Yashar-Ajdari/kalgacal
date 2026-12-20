import { useMemo } from 'react'
import { Garland, garlandGeometry } from './art/Garland'
import { CloseButton, Overlay, type OpenProps } from './Overlay'
import { readInsets } from './stage'

// Tap the fairy lights and we zoom right in on them, close enough to read the two tiny notes
// hanging there. It's the same string of lights, just drawn big, so the zoom lines up
// exactly with the lights in the room. A tap anywhere goes back.

/** How big the close-up is, in pixels per room unit: big enough to read the notes (their
 *  writing ends up 16–19px tall), and on a phone just small enough that the two bulbs either
 *  side of them still glow in view. */
const zoomFor = (screenWidth: number) => Math.min(9.8, Math.max(7.6, (screenWidth / 2 - 22) / 21.5))

export function LightsCloseUp({ from, box, layout, onClose }: OpenProps) {
  const { w, h } = box
  const view = useMemo(() => {
    const { spot } = garlandGeometry(w, h)
    const k = from.width / w // the room's own pixels per unit, right now
    // clear of the notch on a phone turned sideways, where the ends then fade out softly
    const insets = readInsets()
    const width = Math.min(window.innerWidth - insets.left - insets.right, 900)
    const zoom = zoomFor(window.innerWidth)
    const height = h * zoom
    // the bit of the room the close-up shows, so it can grow out of exactly that spot
    const region = {
      x: from.x + spot.x * k - (width * k) / zoom / 2,
      y: from.y,
      width: (width * k) / zoom,
      height: h * k,
    }
    return { spot, zoom, width, height, region }
  }, [from, w, h])

  // no background of its own: it floats over the softly blurred room. Where it's narrower
  // than the screen (laptops, a phone turned sideways), the string fades out at its ends.
  const fadeEnds = view.width < window.innerWidth ? 'linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent)' : undefined

  return (
    <Overlay from={view.region} onClose={onClose} label="The fairy lights, up close" closeOnPanelTap panelStyle={{ width: view.width, height: view.height }}>
      {(close) => (
        <>
          <div className="absolute inset-0 overflow-hidden" style={{ maskImage: fadeEnds, WebkitMaskImage: fadeEnds }}>
            <div
              className="absolute top-0"
              style={{
                left: view.width / 2 - view.spot.x * view.zoom,
                width: w * view.zoom,
                height: h * view.zoom,
              }}
            >
              <Garland taps={0} w={w} h={h} layout={layout} closeUp />
            </div>
          </div>
          <CloseButton onClick={close} className="absolute -top-12 right-2" />
        </>
      )}
    </Overlay>
  )
}
