import { useLayoutEffect, useRef, type RefObject } from 'react'

// How the room and the "Welcome home" animation find each other.
//
// While the welcome animation plays, the room is already there underneath it. The animation
// moves the room gently as we drift in through the door (so it can stay in step, even when
// the /preview page pauses or scrubs it), and tells the room when it's fully arrived.

export type ArrivalHost = {
  /** take over the room's camera for the arrival; returns a function to let go */
  attach: (camera: HTMLElement) => () => void
  /** call `fn` once the welcome is over (straight away if it already is) */
  whenDone: (fn: () => void) => () => void
}

let host: ArrivalHost | null = null

export function setArrivalHost(next: ArrivalHost | null) {
  host = next
}

/** For the room: lets a playing welcome animation move `camera`, and says when we've arrived. */
export function useArrival(camera: RefObject<HTMLElement | null>, onArrived: () => void) {
  const arrived = useRef(onArrived)
  arrived.current = onArrived
  useLayoutEffect(() => {
    const el = camera.current
    if (!host || !el) {
      arrived.current()
      return
    }
    const detach = host.attach(el)
    const stop = host.whenDone(() => arrived.current())
    return () => {
      detach()
      stop()
    }
  }, [camera])
}
