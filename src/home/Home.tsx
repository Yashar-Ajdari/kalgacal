import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart } from '../components/Heart'
import { Menu } from '../components/Menu'
import { HOME_OBJECTS, boxOf, type HomeObject } from './objects'
import type { Rect } from './Overlay'
import { RoomBackground } from './RoomBackground'
import { useStage } from './stage'
import { useArrival } from './arrival'
import { zoomTransition } from './transitions'
import './home.css'

// Our Little Home: the cosy room you land in after logging in. Things in the room are how
// you get around (the prayer mats open Prayers, the little book opens Our Book) and a few just
// like being touched. What's in the room, and where, lives in objects.tsx.
//
// Name tags show for a few seconds when you arrive, whenever you tap an empty bit of the
// room, and on hover with a mouse. Nothing needs hover to work.
//
// Some things open up right here in the room instead of going to a page (the fridge, the
// fairy lights); while one is open, the room's little movements pause.

type Box = NonNullable<ReturnType<typeof boxOf>>

const TAGS_ON_ARRIVAL_MS = 3800
const TAGS_ON_TAP_MS = 2600

export function Home() {
  const box = useRef<HTMLDivElement>(null)
  const camera = useRef<HTMLDivElement>(null)
  const stage = useStage(box)
  const navigate = useNavigate()
  const [taps, setTaps] = useState<Record<string, number>>({})
  const [tags, setTags] = useState(false)
  const tagTimer = useRef(0)
  const [opened, setOpened] = useState<{ o: HomeObject; from: Rect; box: Box; el: HTMLElement; at: { x: number; y: number } | null } | null>(null)

  const showTags = useCallback((ms: number) => {
    setTags(true)
    window.clearTimeout(tagTimer.current)
    tagTimer.current = window.setTimeout(() => setTags(false), ms)
  }, [])
  useEffect(() => () => window.clearTimeout(tagTimer.current), [])

  // If we've just come in through the front door, the welcome animation moves the room as it
  // fades in, and lets us know when we've arrived.
  useArrival(camera, () => showTags(TAGS_ON_ARRIVAL_MS))

  // No rubber-band bouncing while the room is showing.
  useEffect(() => {
    const s = document.documentElement.style
    const before = s.overscrollBehavior
    s.overscrollBehavior = 'none'
    return () => {
      s.overscrollBehavior = before
    }
  }, [])

  const placed = useMemo(
    () =>
      HOME_OBJECTS.flatMap((o) => {
        const b = boxOf(o, stage.layout)
        return b ? [{ o, b }] : []
      }).sort((a, b) => a.b.z - b.b.z),
    [stage.layout],
  )

  const tap = (o: HomeObject, b: Box, e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    if (o.to) {
      const to = o.to
      zoomTransition('into', { x: r.left + r.width / 2, y: r.top + r.height / 2 }, () => navigate(to))
    } else if (o.opens) {
      // (e.detail is 0 when it was opened from the keyboard: no tap, so no spot)
      setOpened({ o, from: { x: r.left, y: r.top, width: r.width, height: r.height }, box: b, el, at: e.detail ? { x: e.clientX, y: e.clientY } : null })
    } else if (o.tappable) {
      setTaps((t) => ({ ...t, [o.id]: (t[o.id] ?? 0) + 1 }))
    }
  }

  const { k, ox, oy } = stage
  const Opened = opened?.o.opens
  // Name tags stay readable however small the room is drawn. When the whole room is tiny
  // (a phone turned sideways) they're a touch smaller and sit a touch closer, so they still
  // fit in the gaps between things.
  const tagStyle = {
    fontSize: k < 0.6 ? 10.5 : Math.max(12, Math.min(15, 13 * k)),
    ['--tag-gap' as string]: `${Math.min(6, Math.round(7 * k))}px`,
  } as CSSProperties

  return (
    <div
      ref={box}
      className="room"
      data-overlay={opened ? '' : undefined}
      onClick={(e) => {
        if (!(e.target as Element).closest('button, [role="dialog"]')) showTags(TAGS_ON_TAP_MS)
      }}
    >
      <div ref={camera} className="room-camera absolute inset-0" style={{ transformOrigin: '50% 50%' }} aria-hidden={opened ? true : undefined}>
        <RoomBackground stage={stage} />
        {placed.map(({ o, b }) => {
          const style: CSSProperties = { left: ox + b.x * k, top: oy + b.y * k, width: b.w * k, height: b.h * k }
          const art = <o.Art taps={taps[o.id] ?? 0} paused={!!opened} w={b.w} h={b.h} layout={stage.layout} />
          if (!o.to && !o.opens && !o.tappable) {
            return (
              <div key={o.id} className="obj pointer-events-none" style={style} aria-hidden="true">
                {art}
              </div>
            )
          }
          const decorative = !o.to && !o.tag // things that only wiggle: not worth a screen reader stop
          return (
            <button
              key={o.id}
              type="button"
              className={o.tapDrawingOnly ? 'obj tap-drawing' : 'obj'}
              style={style}
              aria-label={o.to || o.opens ? `Open ${o.label}` : o.label}
              aria-hidden={decorative || undefined}
              tabIndex={decorative ? -1 : undefined}
              onPointerDown={press}
              onPointerUp={release}
              onPointerCancel={release}
              onPointerLeave={release}
              onClick={(e) => tap(o, b, e)}
            >
              <span className="obj-body">{art}</span>
              {o.tag && (
                <span className="obj-tag" data-show={tags || undefined} style={tagStyle}>
                  {o.label}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 0.5rem)', paddingLeft: 'max(env(safe-area-inset-left), 1rem)', paddingRight: 'max(env(safe-area-inset-right), 0.5rem)' }}
      >
        <p className="flex items-center gap-1.5 font-serif text-[17px] text-ink-soft">
          Our little home <Heart className="text-pink" size={12} />
        </p>
        <div className="pointer-events-auto">
          <Menu />
        </div>
      </div>

      {opened && Opened && (
        <Opened
          from={opened.from}
          box={opened.box}
          layout={stage.layout}
          at={opened.at}
          onClose={() => {
            opened.el.focus({ preventScroll: true })
            setOpened(null)
          }}
        />
      )}
    </div>
  )
}

// The little squish when a finger goes down on something (set directly, no re-render).
function press(e: PointerEvent<HTMLElement>) {
  e.currentTarget.dataset.pressed = ''
}
function release(e: PointerEvent<HTMLElement>) {
  delete e.currentTarget.dataset.pressed
}
