import { useLocation, useNavigate } from 'react-router-dom'
import { objectFor, objectPoint, zoomTransition } from '../home/transitions'

/**
 * Back to Our Little Home, gliding out from the thing in the room this page belongs to.
 * `compact`: just the little house on a phone, with "Home" written next to it on wider screens.
 */
export function HomeButton({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const goHome = () => {
    const id = objectFor(pathname)
    zoomTransition('home', id ? objectPoint(id) : null, () => navigate('/'))
  }

  return (
    <button
      type="button"
      onClick={goHome}
      aria-label="Home"
      className={`flex h-11 items-center justify-center gap-2 rounded-full bg-card/90 text-ink-soft shadow-soft transition duration-300 ease-gentle hover:text-ink active:scale-[0.97] ${
        compact ? 'w-11 sm:w-auto sm:pr-4 sm:pl-3' : 'pr-4 pl-3'
      }`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 11.5 12 5l8 6.5" />
        <path d="M6 10v8.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V10" />
        <path d="M12 17.2s-2.6-1.6-3.2-3.1c-.5-1.1.2-2.4 1.4-2.4.8 0 1.4.5 1.8 1 .4-.5 1-1 1.8-1 1.2 0 1.9 1.3 1.4 2.4-.6 1.5-3.2 3.1-3.2 3.1z" fill="currentColor" stroke="none" />
      </svg>
      <span className={`text-[15px] ${compact ? 'hidden sm:inline' : ''}`} aria-hidden="true">
        Home
      </span>
    </button>
  )
}
