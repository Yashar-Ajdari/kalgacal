import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { HEART_BOX, HEART_CENTER, HEART_DIP, HEART_TOP, HEART_WIDTH, layoutHeart, type Pt } from './heart'
import { DoorBackdrop, DoorPanel, DoorSpill, LIGHT, layoutDoor } from './door'
import { setArrivalHost, type ArrivalHost } from '../../home/arrival'

// The "Welcome home ml" moment after logging in, and coming in through our front door.
// About 6.5s, every part flowing into the next:
//
//   0.00 – 1.70  a soft, hazy glow grows out of the button and settles around the heart
//   0.00 – 0.60  the words drift up off the button and settle onto the top of a heart, curving
//                as they go ("ml", for my love, fades in after "home" so both sides balance)
//   0.45 – 1.35  two soft lines of light sweep down the sides together and meet at the point...
//   0.60 – 1.35  ...while the heart fills with glowing colour, full as they meet
//   1.30 – 1.90  one soft heartbeat
//   1.70 – 3.20  the camera gently pulls back: the heart is hanging from a ribbon on our front
//                door (the heart itself never changes; the view just widens around it)
//   3.40 – 4.80  the door swings open; the heart's glow becomes warm pink light from inside,
//                spilling out onto the step
//   4.30 – 5.80  we drift through the doorway into the light...
//   5.35 – 6.50  ...and the room fades in through it, settling as we arrive
//
// It should feel like light (think frosted / liquid glass), not a flat drawing: everything
// except the words has soft, diffused edges. The blurs are fixed (set once); only opacity and
// transform are animated, plus the lines' stroke-dashoffset, so nothing is recomputed per frame.
// Tap anywhere, or press a key, to skip.
//
// "No flashbangs": every glow is a see-through tint a little deeper than the page, and the
// light inside is a soft warm pink, so nothing ever gets brighter than the page.

/** How strongly the heart fills with colour: 0 = not at all, 1 = solid. */
export const FILL_OPACITY = 0.75

export const WELCOME_MS = 6500
export const ENTER_AT = 550 // the room swaps in here, hidden behind the backdrop
const CALM_MS = 700 // reduced motion: a plain fade through the page colour
export const CALM_ENTER_AT = 250
const SKIP_MS = 300

// When each part happens, in ms: [start, end]
// ...the heart
const LIFT = [0, 600] // words glide from the button onto the heart
const WHITE_OUT = [0, 400] // the button's white text melts into charcoal
const ML_IN = [200, 700] // "ml" fades in
const CARD_OUT = [0, 500] // the login card fades back as the backdrop fades in
const LINES = [450, 1350] // both lines, meeting at the point
const FILL = [600, 1350] // the inside fills, full as the lines meet
const BEAT = [1300, 1900] // one heartbeat
const GLOW_MOVE = [0, 800] // the glow drifts from the button to the heart
const GLOW_GROW = [0, 1100]
const GLOW_IN = 350
// ...the door
const PULL = [1700, 3200] // the camera widens: the heart is hanging on our front door
const DOOR_IN = [1700, 2700] // the door and the wall come into view around it
const SWING = [3400, 4800] // the door swings open
const HAZE_OUT = [3400, 4300] // the heart's own glow hands over...
const SPILL = [3450, 4700] // ...to warm light spilling out of the doorway
const DRIFT = [4300, 5800] // we drift through the doorway
const WASH_IN = [4800, 5500] // into the light
const WASH_OUT = [5550, 6500] // the room fades in through it
const ROOM_IN = [5350, 6500] // the room settles as we arrive (carrying on forwards)

const BEAT_REST = 1.045 // the heart stays this much bigger after its heartbeat
const DOOR_OPEN = 76 // degrees
const ROOM_FROM = 0.94 // the room starts this size and grows to 1 as we arrive

// Soft easings only.
const GLIDE = 'cubic-bezier(0.3, 0.25, 0.15, 1)' // gentle start, long soft landing
const SOFT = 'cubic-bezier(0.45, 0, 0.25, 1)' // soft at both ends
const BLOOM = 'cubic-bezier(0.35, 0, 0.2, 1)'
const CAMERA = 'cubic-bezier(0.45, 0, 0.2, 1)' // unhurried start, a long soft landing
const SWAY_OPEN = 'cubic-bezier(0.42, 0, 0.3, 1)' // the door: eases off the latch, slows as it opens
const THROUGH = 'cubic-bezier(0.4, 0, 0.6, 1)'
const PER_STEP = 'linear' // only for multi-step animations, whose steps each carry a soft easing

const PHRASE = 'Welcome home ml'
const LEFT_END = 7 // "Welcome" = letters 0–6
const BUTTON_END = 12 // "Welcome home" = letters 0–11, what the button says
const RIGHT_START = 8 // "home ml" = letters 8–14
const ML_START = 13 // "ml" = letters 13–14

const PAGE = '251 247 243'
const INK = '#4a4340'

/** All "r g b": line = the lines of light, tint = the fill, glow = the haze around it. */
export type WelcomeColors = { line: string; tint: string; glow: string }

/** Handles for the dev preview: scrub, pause, change speed. */
export type WelcomeControls = {
  duration: number
  enterAt: number
  time: () => number
  seek: (ms: number) => void
  play: () => void
  pause: () => void
  setRate: (rate: number) => void
}

type Props = {
  label: HTMLElement | null // the button's "Welcome home" text, which the words lift off
  card: HTMLElement | null // the login card, which fades back
  colors: WelcomeColors
  reduced: boolean
  onEnter: () => void // show the room (it starts out hidden behind the backdrop)
  onDone: () => void
  onControls?: (controls: WelcomeControls) => void
}

const font = { fontFamily: 'var(--font-serif)', fontWeight: 500 } as const

/** Blend two "r g b" colours. */
const mix = (a: string, b: string, t: number) => {
  const [x, y] = [a, b].map((c) => c.split(' ').map(Number))
  return x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(' ')
}

// The lines of light: a soft wide haze, a narrower glow, and a thin bright-ish core.
const LINE_LAYERS = [
  { width: 20, opacity: 0.1 },
  { width: 10, opacity: 0.2 },
  { width: 5, opacity: 0.3 },
  { width: 2, opacity: 0.75, core: true },
]

// A soft round glow, made once as a gradient (so it only ever moves, grows and fades).
const haze = (rgb: string, k = 1) => `radial-gradient(circle closest-side,
  rgb(${rgb} / ${0.5 * k}) 0%,
  rgb(${rgb} / ${0.46 * k}) 20%,
  rgb(${rgb} / ${0.38 * k}) 36%,
  rgb(${rgb} / ${0.27 * k}) 50%,
  rgb(${rgb} / ${0.16 * k}) 63%,
  rgb(${rgb} / ${0.08 * k}) 75%,
  rgb(${rgb} / ${0.03 * k}) 86%,
  rgb(${rgb} / ${0.008 * k}) 94%,
  rgb(${rgb} / 0) 100%)`

/**
 * A smooth camera move as keyframes: zooming by `scale` (exponentially, so it feels even all
 * the way) while the point `from` glides to `to` on screen. Several layers drawn at different
 * sizes can share one move; `base` is how big a layer is drawn compared with the first.
 */
function cameraMove(scale: number, from: Pt, to: Pt, origin: Pt, base = 1, steps = 20): Keyframe[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const p = i / steps
    const s = Math.pow(scale, p) * base
    const x = from.x + (to.x - from.x) * p
    const y = from.y + (to.y - from.y) * p
    return { offset: p, transform: `translate(${x - s * origin.x}px, ${y - s * origin.y}px) scale(${s})` }
  })
}

export function WelcomeHeart({ label, card, colors, reduced, onEnter, onDone, onControls }: Props) {
  const id = useId().replace(/:/g, '')
  const [screen] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  const callbacks = useRef({ onEnter, onDone, onControls })
  callbacks.current = { onEnter, onDone, onControls }

  const root = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const glowPos = useRef<HTMLDivElement>(null)
  const glowGrow = useRef<HTMLDivElement>(null)
  const glowBeat = useRef<HTMLDivElement>(null)
  const glowOpen = useRef<HTMLDivElement>(null)
  const heart = useRef<HTMLDivElement>(null)
  const fillLayer = useRef<HTMLDivElement>(null)
  const fillPaths = useRef<(SVGPathElement | null)[]>([])
  const lines = useRef<(SVGPathElement | null)[]>([])
  const letters = useRef<(HTMLSpanElement | null)[]>([])
  const whites = useRef<(HTMLSpanElement | null)[]>([])
  const measure = useRef<HTMLSpanElement>(null)
  const baseline = useRef<HTMLElement>(null)
  // the door
  const drift = useRef<HTMLDivElement>(null)
  const sceneCam = useRef<HTMLDivElement>(null)
  const panelCam = useRef<HTMLDivElement>(null)
  const hazeCam = useRef<HTMLDivElement>(null)
  const heartCam = useRef<HTMLDivElement>(null)
  const swing = useRef<HTMLDivElement>(null)
  const panelSwing = useRef<HTMLDivElement>(null)
  const doorwayGlow = useRef<HTMLDivElement>(null)
  const spill = useRef<SVGSVGElement>(null)
  const spillGlow = useRef<HTMLDivElement>(null)
  const wash = useRef<HTMLDivElement>(null)
  const skipRef = useRef<() => void>(() => {})

  // Where the heart sits: centred (a touch above the middle), sized to fit a phone nicely.
  const s1 = Math.min((screen.w * 0.84) / HEART_BOX.w, (screen.h * 0.56) / HEART_BOX.h, 430 / HEART_BOX.w)
  const centre: Pt = { x: screen.w / 2, y: screen.h * 0.48 }
  const toScreen = (pt: Pt): Pt => ({
    x: centre.x + s1 * (pt.x - HEART_CENTER.x),
    y: centre.y + s1 * (pt.y - HEART_CENTER.y),
  })
  const heartTransform = `translate(${centre.x} ${centre.y}) scale(${s1}) translate(${-HEART_CENTER.x} ${-HEART_CENTER.y})`
  const bloomFrom = toScreen({ x: 0, y: 80 }) // the fill opens out from low in the heart
  // The haze reaches just past the words, not across the whole screen.
  const glowSize = HEART_BOX.w * s1 * 1.45
  const px = (v: number) => Math.max(1, v * s1) // blur sizes scale with the heart

  // The door scene, drawn as it looks once the camera has pulled back, and where the heart
  // hangs on it: `onDoor` is how big the heart is there (screen px per heart unit).
  const door = layoutDoor(screen.w, screen.h)
  const onDoor = door.heartWidth / HEART_WIDTH
  const zoom = (s1 * BEAT_REST) / onDoor // how far the camera pulls back
  const heartOnDoor: Pt = { x: door.cx, y: door.heartTop + (HEART_CENTER.y - HEART_TOP) * onDoor }
  const dip: Pt = { x: heartOnDoor.x, y: heartOnDoor.y + (HEART_DIP.y - HEART_CENTER.y) * onDoor + 2 }
  const spillSize = door.dh * 1.7

  useLayoutEffect(() => {
    const total = reduced ? CALM_MS : WELCOME_MS
    const anims: Animation[] = []
    const roomAnims: Animation[] = []
    const add = (
      el: Element | null | undefined,
      keyframes: Keyframe[],
      [start, end]: readonly number[],
      easing: string,
    ) => {
      if (!el) return
      // Every animation spans the whole timeline (delay + endDelay), so they all stay in step
      // when the preview pauses, scrubs or replays them.
      anims.push(el.animate(keyframes, { delay: start, duration: end - start, endDelay: total - end, easing, fill: 'both' }))
    }
    // Opacity through a list of [ms, opacity] points, each step softly eased.
    const steps = (points: [number, number][]): Keyframe[] =>
      points.map(([t, opacity]) => ({ opacity, offset: Math.min(1, t / total), easing: SOFT }))
    // Fade in, hold, fade out: each step carries its own soft easing.
    const inHoldOut = (inEnd: number, outStart: number, outEase = SOFT) => [
      { opacity: 0, easing: SOFT },
      { opacity: 1, offset: inEnd / total, easing: SOFT },
      { opacity: 1, offset: outStart / total, easing: outEase },
      { opacity: 0 },
    ]

    let entered = false
    let done = false
    let skipped = false
    let skipAnim: Animation | null = null
    const waiting = new Set<() => void>()
    const enter = () => {
      if (entered) return
      entered = true
      callbacks.current.onEnter()
    }
    const finish = () => {
      if (done) return
      done = true
      enter()
      // (the app removes the overlay now; the preview keeps it, so let taps through to the room)
      if (root.current) root.current.style.pointerEvents = 'none'
      waiting.forEach((fn) => fn())
      waiting.clear()
      callbacks.current.onDone()
    }

    let restoreLabel = () => {}
    if (reduced) {
      add(veil.current, inHoldOut(CALM_ENTER_AT, 300), [0, total], PER_STEP)
    } else {
      // ----- measure the words once ----------------------------------------------------
      const text = measure.current!.firstChild as Text
      const box = measure.current!.getBoundingClientRect()
      const range = document.createRange()
      const chars = [...PHRASE].map((_, i) => {
        range.setStart(text, i)
        range.setEnd(text, i + 1)
        const r = range.getBoundingClientRect()
        return { start: (r.left - box.left) / 100, width: r.width / 100 } // in em
      })
      const endOf = (i: number) => chars[i].start + chars[i].width
      const leftEm = endOf(LEFT_END - 1) - chars[0].start
      const rightEm = endOf(PHRASE.length - 1) - chars[RIGHT_START].start
      const buttonEm = endOf(BUTTON_END - 1) - chars[0].start
      const baseEm = baseline.current!.offsetTop / 100 // baseline, from the top of a 1em line
      if (!(leftEm > 0 && rightEm > 0)) {
        finish() // couldn't measure the text (should never happen): just go straight in
        return
      }

      const layout = layoutHeart(leftEm, rightEm)
      const F = layout.fontSize * s1 // letters' final size in px

      // Where the words start: exactly over the button's own "Welcome home".
      const lr = label?.getBoundingClientRect()
      const k0 = lr ? lr.width / (buttonEm * F) : 0.92
      const labelPx = k0 * F
      const startCx = lr ? lr.left + lr.width / 2 : centre.x
      const startBase = lr ? lr.top + lr.height / 2 + (baseEm - 0.5) * labelPx : centre.y
      if (label) {
        const before = label.style.opacity
        label.style.opacity = '0' // the overlay's copy takes over from here
        restoreLabel = () => (label.style.opacity = before)
      }

      // ----- the words: each letter glides from the button to its place on the heart -----
      ;[...PHRASE].forEach((ch, i) => {
        const el = letters.current[i]
        if (ch === ' ' || !el) return
        el.style.fontSize = `${F}px`
        const mid = chars[i].start + chars[i].width / 2
        const tail = `translate(${-(chars[i].width * F) / 2}px, ${-baseEm * F}px)`
        const spot =
          i < LEFT_END ? layout.left(endOf(LEFT_END - 1) - mid) : layout.right(mid - chars[RIGHT_START].start)
        const end = toScreen(spot)
        const endT = `translate(${end.x}px, ${end.y}px) rotate(${spot.rotate}deg) scale(1) ${tail}`
        const startT = lr
          ? `translate(${startCx + (mid - chars[0].start - buttonEm / 2) * labelPx}px, ${startBase}px) rotate(0deg) scale(${k0}) ${tail}`
          : `translate(${end.x}px, ${end.y}px) rotate(${spot.rotate}deg) scale(${k0}) ${tail}`
        add(el, [{ transform: startT }, { transform: endT }], LIFT, GLIDE)
        if (i >= ML_START || !lr) add(el, [{ opacity: 0 }, { opacity: 1 }], lr ? ML_IN : LIFT, SOFT)
        else el.style.opacity = '1'
        // A white copy on top matches the button's white text, then melts into the charcoal.
        if (lr && i < ML_START) add(whites.current[i], [{ opacity: 1 }, { opacity: 0 }], WHITE_OUT, SOFT)
      })

      // ----- two lines of light sweep down the sides together and meet at the point ------
      lines.current.forEach((el, i) => {
        if (!el) return
        el.setAttribute('d', i % 2 === 0 ? layout.leftLine : layout.rightLine)
        const len = el.getTotalLength()
        el.style.strokeDasharray = `${len} ${len + 2}`
        add(el, [{ strokeDashoffset: `${len + 1}px` }, { strokeDashoffset: '0px' }], LINES, SOFT)
      })

      // ----- the heart fills with glowing colour, full as the lines meet -----------------
      fillPaths.current.forEach((el) => el?.setAttribute('d', layout.fill))
      add(
        fillLayer.current,
        [
          { opacity: 0, transform: 'translateY(6px) scale(0.86)' },
          { opacity: FILL_OPACITY, transform: 'translateY(0px) scale(1)' },
        ],
        FILL,
        BLOOM,
      )

      // ----- one heartbeat (the heart and its haze together) -----------------------------
      // It only relaxes part of the way back, and stays there.
      const beat = (to: number, rest: number) => [
        { transform: 'scale(1)', easing: 'cubic-bezier(0.33, 0, 0.25, 1)' },
        { transform: `scale(${to})`, offset: 0.4, easing: SOFT },
        { transform: `scale(${rest})` },
      ]
      add(heart.current, beat(1.06, BEAT_REST), BEAT, PER_STEP)
      add(glowBeat.current, beat(1.08, 1.06), BEAT, PER_STEP)

      // ----- the glow: from the button, settling around the heart ------------------------
      const glowFrom = lr ? { x: startCx, y: lr.top + lr.height / 2 } : centre
      add(
        glowPos.current,
        [
          { transform: `translate(${glowFrom.x - glowSize / 2}px, ${glowFrom.y - glowSize / 2}px)` },
          { transform: `translate(${centre.x - glowSize / 2}px, ${centre.y - glowSize / 2}px)` },
        ],
        GLOW_MOVE,
        GLIDE,
      )
      add(glowGrow.current, [{ transform: 'scale(0.15)' }, { transform: 'scale(1)' }], GLOW_GROW, GLIDE)
      // lit until the door opens, then it hands over to the light from inside
      add(glowOpen.current, steps([[0, 0], [GLOW_IN, 1], [HAZE_OUT[0], 1], [HAZE_OUT[1], 0], [total, 0]]), [0, total], PER_STEP)

      // ----- the camera pulls back: the heart is hanging on our front door ---------------
      // The heart (and its haze) are drawn big and shrink; the door scene is drawn at its
      // final size and starts out big. Both follow the very same move.
      const world = cameraMove(1 / zoom, centre, heartOnDoor, centre)
      const scene = cameraMove(1 / zoom, centre, heartOnDoor, heartOnDoor, zoom)
      add(heartCam.current, world, PULL, CAMERA)
      add(hazeCam.current, world, PULL, CAMERA)
      add(panelCam.current, scene, PULL, CAMERA)
      add(sceneCam.current, scene, PULL, CAMERA)
      add(panelCam.current, [{ opacity: 0 }, { opacity: 1 }], DOOR_IN, SOFT)
      add(sceneCam.current, [{ opacity: 0 }, { opacity: 1 }], DOOR_IN, SOFT)

      // ----- the door swings open, and warm light spills out ------------------------------
      // (the door and the heart hanging on it swing together: one move, on both)
      for (const el of [panelSwing.current, swing.current]) {
        add(el, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${DOOR_OPEN}deg)` }], SWING, SWAY_OPEN)
      }
      add(doorwayGlow.current, [{ opacity: 0 }, { opacity: 1 }], SPILL, SOFT)
      add(spill.current, [{ opacity: 0 }, { opacity: 1 }], SPILL, SOFT)
      // the heart's glow becoming the light from inside: it drifts into the doorway and grows
      const glowOnDoor = (glowSize * 1.06) / zoom
      add(
        spillGlow.current,
        [
          {
            transform: `translate(${heartOnDoor.x - door.centre.x}px, ${heartOnDoor.y - door.centre.y}px) scale(${glowOnDoor / spillSize})`,
          },
          { transform: 'translate(0px, 0px) scale(1)' },
        ],
        SPILL,
        SOFT,
      )
      add(spillGlow.current, [{ opacity: 0 }, { opacity: 0.7 }], SPILL, SOFT)

      // ----- we drift through the doorway into the light ----------------------------------
      const through = Math.max(screen.w / door.dw, screen.h / door.dh) * 1.5
      add(drift.current, cameraMove(through, door.centre, { x: screen.w / 2, y: screen.h / 2 }, door.centre), DRIFT, THROUGH)
      add(wash.current, steps([[0, 0], [WASH_IN[0], 0], [WASH_IN[1], 1], [WASH_OUT[0], 1], [WASH_OUT[1], 0], [total, 0]]), [0, total], PER_STEP)
      // once the light fills the view, everything behind it can go
      add(drift.current, steps([[0, 1], [WASH_IN[1], 1], [WASH_IN[1] + 1, 0], [total, 0]]), [0, total], PER_STEP)

      // ----- the login card fades back, behind a backdrop of the page colour --------------
      add(card, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.97)' }], CARD_OUT, SOFT)
      add(veil.current, steps([[0, 0], [CARD_OUT[1], 1], [WASH_IN[1], 1], [WASH_IN[1] + 1, 0], [total, 0]]), [0, total], PER_STEP)
    }
    const clock = anims[anims.length - 1] // the backdrop: always there, spans the whole timeline

    // Timers that follow the same clock (so they slow down with the preview's speed slider).
    const timer = (ms: number, then: () => void) => {
      const a = new Animation(new KeyframeEffect(null, null, ms), document.timeline)
      a.onfinish = then
      a.play()
      return a
    }
    const timerAt = [reduced ? CALM_ENTER_AT : ENTER_AT, total]
    const timers = [timer(timerAt[0], enter), timer(timerAt[1], finish)]
    const everything = () => [...anims, ...roomAnims, ...timers]

    // ----- the room underneath: it settles into place as we arrive ------------------------
    const host: ArrivalHost = {
      attach: (camera) => {
        if (reduced || skipped || done || !clock) return () => {}
        const a = camera.animate([{ transform: `scale(${ROOM_FROM})` }, { transform: 'scale(1)' }], {
          delay: ROOM_IN[0],
          duration: ROOM_IN[1] - ROOM_IN[0],
          endDelay: total - ROOM_IN[1],
          easing: GLIDE,
          fill: 'both',
        })
        // join in at the same moment as everything else
        a.playbackRate = clock.playbackRate
        if (clock.playState === 'paused' || clock.startTime === null) {
          a.pause()
          a.currentTime = clock.currentTime
        } else {
          a.startTime = clock.startTime
        }
        roomAnims.push(a)
        return () => {
          a.cancel()
          roomAnims.splice(roomAnims.indexOf(a), 1)
        }
      },
      whenDone: (fn) => {
        if (done) {
          fn()
          return () => {}
        }
        waiting.add(fn)
        return () => waiting.delete(fn)
      },
    }
    setArrivalHost(host)

    skipRef.current = () => {
      if (skipAnim || done) return
      skipped = true
      // the room simply rests where it would have ended up
      roomAnims.splice(0).forEach((a) => a.cancel())
      for (const a of everything()) a.pause()
      enter()
      skipAnim = root.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SKIP_MS, easing: SOFT, fill: 'forwards' })
      skipAnim.onfinish = finish
    }

    callbacks.current.onControls?.({
      duration: total,
      enterAt: timerAt[0],
      time: () => Number(clock?.currentTime ?? 0),
      seek: (ms) => {
        skipAnim?.cancel()
        skipAnim = null
        skipped = false
        if (root.current) root.current.style.pointerEvents = ''
        for (const a of [...anims, ...roomAnims]) {
          a.pause()
          a.currentTime = ms
        }
        timers.forEach((a, i) => {
          a.pause()
          a.currentTime = Math.min(ms, timerAt[i])
        })
      },
      play: () => everything().forEach((a) => a.play()),
      pause: () => everything().forEach((a) => a.pause()),
      setRate: (rate) => everything().forEach((a) => (a.playbackRate = rate)),
    })

    return () => {
      for (const a of everything()) a.cancel()
      skipAnim?.cancel()
      restoreLabel()
      waiting.clear()
      setArrivalHost(null)
    }
    // Set up once per run: each run gets its own key, so it never needs redoing.
  }, [])

  // Tap anywhere, or press any key, to go straight in.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => !e.repeat && skipRef.current()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const { line, tint, glow } = colors
  const layer = (blur: number, extra?: React.CSSProperties): React.CSSProperties => ({
    filter: blur ? `blur(${px(blur)}px)` : undefined, // fixed, never animated
    ...extra,
  })
  const fullLayer = 'absolute inset-0'
  const camera: React.CSSProperties = { transformOrigin: '0 0', willChange: 'transform' }
  /** how deep the door's swing looks */
  const doorDepth: React.CSSProperties = { perspective: `${door.dh * 2.4}px`, perspectiveOrigin: `${door.centre.x}px ${door.centre.y}px` }

  return (
    <div
      ref={root}
      className="fixed inset-0 z-50 cursor-pointer touch-none select-none overflow-hidden"
      onPointerDown={() => skipRef.current()}
      aria-label="Welcome home, my love. Tap to continue."
      role="status"
    >
      <div ref={veil} className={fullLayer} style={{ background: `rgb(${PAGE})`, opacity: 0 }} />
      {!reduced && (
        <>
          <div ref={drift} className={fullLayer} style={camera}>
            {/* our front door's surroundings: wall, frame, lanterns, step, and the light inside */}
            <div ref={sceneCam} className={fullLayer} style={{ ...camera, opacity: 0 }}>
              <DoorBackdrop d={door} id={id} />
              <div
                ref={doorwayGlow}
                className="absolute"
                style={{
                  left: door.centre.x - door.dw * 1.3,
                  top: door.centre.y - door.dh * 0.85,
                  width: door.dw * 2.6,
                  height: door.dh * 1.7,
                  borderRadius: '50%',
                  background: haze(LIGHT.edge, 1),
                  opacity: 0,
                  willChange: 'opacity',
                }}
              />
              <DoorSpill d={door} id={id} spillRef={spill} />
            </div>

            {/* the door. It swings inwards, into the house, so the wall and frame are in front
                of it: it's only ever seen through the doorway (as it swings, its arched top would
                otherwise show over the frame near the hinge) */}
            <div ref={panelCam} className={fullLayer} style={{ ...camera, opacity: 0, clipPath: `path('${door.opening}')` }}>
              <div className={fullLayer} style={doorDepth}>
                <div ref={panelSwing} className={fullLayer} style={{ transformOrigin: `${door.hinge.x}px ${door.hinge.y}px`, willChange: 'transform' }}>
                  <DoorPanel d={door} id={id} ribbonTo={dip} ribbon={`rgb(${mix(line, PAGE, 0.25)})`} />
                </div>
              </div>
            </div>

            {/* the heart hanging on the door, swinging open with it */}
            <div className={fullLayer} style={doorDepth}>
              <div ref={swing} className={fullLayer} style={{ transformOrigin: `${door.hinge.x}px ${door.hinge.y}px`, willChange: 'transform' }}>

                {/* the haze: a pre-made soft gradient that only moves, grows and fades */}
                <div ref={hazeCam} className={fullLayer} style={camera}>
                  <div ref={glowPos} className="absolute left-0 top-0" style={{ width: glowSize, height: glowSize, willChange: 'transform' }}>
                    <div ref={glowGrow} className={fullLayer} style={{ willChange: 'transform' }}>
                      <div ref={glowBeat} className={fullLayer} style={{ willChange: 'transform' }}>
                        <div
                          ref={glowOpen}
                          className="absolute inset-0 rounded-full"
                          style={{ opacity: 0, willChange: 'opacity', background: haze(glow) }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* the heart: light, fill and letters */}
                <div ref={heartCam} className={fullLayer} style={camera}>
                  <div ref={heart} className={fullLayer} style={{ transformOrigin: `${centre.x}px ${centre.y}px`, willChange: 'transform' }}>
                    {/* the fill: a diffused halo, a softly blurred glassy body, and a gentle sheen */}
                    <div
                      ref={fillLayer}
                      className={fullLayer}
                      style={{ opacity: 0, transformOrigin: `${bloomFrom.x}px ${bloomFrom.y}px`, willChange: 'transform, opacity' }}
                    >
                      <svg className={fullLayer} width={screen.w} height={screen.h} aria-hidden="true" style={layer(16, { opacity: 0.6 })}>
                        <g transform={heartTransform}>
                          <path ref={(el) => void (fillPaths.current[0] = el)} fill={`rgb(${glow})`} />
                        </g>
                      </svg>
                      <svg className={fullLayer} width={screen.w} height={screen.h} aria-hidden="true" style={layer(3)}>
                        <defs>
                          <radialGradient id={`${id}-body`} gradientUnits="userSpaceOnUse" cx="0" cy="30" r="190">
                            <stop offset="0" stopColor={`rgb(${mix(tint, PAGE, 0.4)})`} />
                            <stop offset="0.55" stopColor={`rgb(${tint})`} />
                            <stop offset="1" stopColor={`rgb(${glow})`} />
                          </radialGradient>
                        </defs>
                        <g transform={heartTransform}>
                          <path ref={(el) => void (fillPaths.current[1] = el)} fill={`url(#${id}-body)`} />
                        </g>
                      </svg>
                      <svg className={fullLayer} width={screen.w} height={screen.h} aria-hidden="true" style={layer(12, { opacity: 0.55 })}>
                        <g transform={heartTransform}>
                          <ellipse cx="-58" cy="5" rx="42" ry="24" transform="rotate(-28 -58 5)" fill={`rgb(${PAGE})`} />
                        </g>
                      </svg>
                    </div>

                    {/* the lines of light: haze, glow and core, drawn together */}
                    <svg className={fullLayer} width={screen.w} height={screen.h} aria-hidden="true">
                      <g transform={heartTransform} fill="none" strokeLinecap="round" strokeLinejoin="round">
                        {LINE_LAYERS.flatMap((l, li) =>
                          [0, 1].map((side) => (
                            <path
                              key={`${li}-${side}`}
                              ref={(el) => void (lines.current[li * 2 + side] = el)}
                              data-line={l.core ? 'core' : undefined}
                              strokeWidth={l.width}
                              style={{ stroke: `rgb(${l.core ? mix(line, PAGE, 0.3) : glow})`, strokeOpacity: l.opacity }}
                            />
                          )),
                        )}
                      </g>
                    </svg>

                    {/* the words stay crisp */}
                    {[...PHRASE].map((ch, i) =>
                      ch === ' ' ? null : (
                        <span
                          key={i}
                          ref={(el) => void (letters.current[i] = el)}
                          aria-hidden="true"
                          className="absolute left-0 top-0 block whitespace-pre leading-none"
                          // transforms are worked out from the top-left corner, not the middle
                          style={{ ...font, color: INK, opacity: 0, transformOrigin: '0 0', willChange: 'transform, opacity' }}
                        >
                          {ch}
                          {i < ML_START && (
                            <span ref={(el) => void (whites.current[i] = el)} className="absolute inset-0 text-white">
                              {ch}
                            </span>
                          )}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* the heart's glow becoming the warm light from inside */}
            <div
              ref={spillGlow}
              className="absolute rounded-full"
              style={{
                left: door.centre.x - spillSize / 2,
                top: door.centre.y - spillSize / 2,
                width: spillSize,
                height: spillSize,
                background: haze(LIGHT.edge, 1.1),
                opacity: 0,
                willChange: 'transform, opacity',
              }}
            />
          </div>

          {/* the light we drift into, which the room fades in through */}
          <div
            ref={wash}
            className={fullLayer}
            style={{ background: `radial-gradient(circle at 50% 55%, rgb(${LIGHT.core}), rgb(${LIGHT.wash}) 70%)`, opacity: 0 }}
          />

          {/* for measuring the words once (never shown) */}
          <span
            ref={measure}
            aria-hidden="true"
            className="invisible absolute left-0 top-0 block whitespace-pre leading-none"
            style={{ ...font, fontSize: 100 }}
          >
            {PHRASE}
            <i ref={baseline} className="inline-block h-0 w-0" />
          </span>
        </>
      )}
    </div>
  )
}
