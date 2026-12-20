import type { ReactNode } from 'react'
import { Heart } from '../../components/Heart'
import { MET } from '../../config'
import { retryTogether, type TogetherView } from '../../lib/together'

// Small pieces shared by the Month and Year views of our together calendar.

/** The first month there is: the one we met in. */
export const FIRST_MONTH = MET.slice(0, 7)

/** Whether a day counts: from the day we met on. */
export const counts = (day: string) => day >= MET

/** How to read it: blue for together, a red heart for extra special (and a dot for a journal). */
export function Legend({ journal }: { journal: boolean }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] text-ink-soft" aria-hidden="true">
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-5 rounded-full bg-together" /> Together
      </span>
      <span className="flex items-center gap-1.5">
        <Heart className="text-special" size={11} /> Extra special
      </span>
      {journal && (
        <span className="flex items-center gap-1.5">
          <span className="h-[5px] w-[5px] rounded-full bg-ink-soft/55" /> Journal
        </span>
      )}
    </div>
  )
}

/** A gentle note when something's wrong (not set up yet, or offline). */
export function Problems({ v }: { v: TogetherView }) {
  let text: ReactNode = null
  if (v.status === 'setup') text = "Our calendar isn't set up in Supabase yet."
  else if (v.status === 'error') text = "Couldn't reach our calendar just now."
  if (!text) return null
  return (
    <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-2.5 text-[14px] text-ink-soft shadow-soft">
      <span>{text}</span>
      <button type="button" onClick={retryTogether} className="h-10 shrink-0 rounded-full bg-page px-4 text-ink transition active:scale-[0.97]">
        Try again
      </button>
    </div>
  )
}
