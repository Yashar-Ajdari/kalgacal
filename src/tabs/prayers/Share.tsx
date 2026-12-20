import { useEffect, useState } from 'react'
import { setSharing, type PrayersView } from '../../lib/prayers'
import { TONE } from './parts'

// "Share with wife" (Yashar) / "Share with husband" (Mariam), under the day: whether the other
// one of us can see my prayers. Off unless turned on, and until it is, they see nothing of
// mine at all (not even that it's off).

export function Share({ v }: { v: PrayersView }) {
  const failed = useRecent(v.share.failedAt)
  const mine = v.mine
  if (!mine) return null
  const other = mine === 'green' ? 'pink' : 'green'
  const { on, status } = v.share
  const note =
    status === 'setup'
      ? 'Sharing needs a quick setup in Supabase first.'
      : status === 'error'
        ? "Couldn't reach our prayers just now."
        : failed
          ? "That didn't save. Check the connection and try again."
          : on
            ? `${v.names[other]} can see your prayers too.`
            : 'Only you can see your prayers.'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={status !== 'ready'}
      onClick={() => setSharing(!on)}
      className="mx-auto mt-6 flex w-full max-w-md items-center justify-between gap-4 rounded-[22px] bg-card/70 px-4 py-3 text-left shadow-soft transition duration-300 ease-gentle enabled:active:scale-[0.99]"
    >
      <span className="min-w-0">
        <span className="block text-[15px] text-ink">{mine === 'green' ? 'Share with wife' : 'Share with husband'}</span>
        <span className="block text-[13px] text-ink-soft" aria-live="polite">
          {note}
        </span>
      </span>
      {/* the switch itself */}
      <span
        className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-300 ${status === 'ready' ? '' : 'opacity-50'}`}
        style={{ background: on ? TONE[mine].main : 'var(--color-line)' }}
        aria-hidden="true"
      >
        <span
          className="absolute top-[3px] left-[3px] h-6 w-6 rounded-full bg-white shadow-soft transition-transform duration-300 ease-gentle"
          style={{ transform: on ? 'translateX(20px)' : 'none' }}
        />
      </span>
    </button>
  )
}

/** Whether `at` (a time, 0 = never) was within the last few seconds; goes back to false by itself. */
function useRecent(at: number, ms = 6000) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!at || Date.now() - at > ms) return
    setShown(at)
    const t = window.setTimeout(() => setShown(0), ms - (Date.now() - at))
    return () => window.clearTimeout(t)
  }, [at, ms])
  return shown !== 0 && shown === at
}
