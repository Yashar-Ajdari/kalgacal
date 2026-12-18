import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { objectFor, objectPoint, zoomTransition } from '../home/transitions'

/** Only for the two of us: anyone not logged in goes to the login page. */
export function RequireAuth() {
  const { session } = useAuth()
  if (!session) return <Navigate to="/login" replace />
  return <Outlet />
}

/** A page you open from the room (Prayers, Our Book...), with a way back home. */
export function AppLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const goHome = () => {
    const id = objectFor(pathname)
    zoomTransition('home', id ? objectPoint(id) : null, () => navigate('/'))
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col">
      <header
        className="flex items-center px-4 pb-2"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 0.75rem)', paddingLeft: 'max(env(safe-area-inset-left), 1rem)' }}
      >
        <button
          type="button"
          onClick={goHome}
          className="flex h-11 items-center gap-2 rounded-full bg-card/90 pr-4 pl-3 text-ink-soft shadow-soft transition duration-300 ease-gentle hover:text-ink active:scale-[0.97]"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 11.5 12 5l8 6.5" />
            <path d="M6 10v8.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V10" />
            <path d="M12 17.2s-2.6-1.6-3.2-3.1c-.5-1.1.2-2.4 1.4-2.4.8 0 1.4.5 1.8 1 .4-.5 1-1 1.8-1 1.2 0 1.9 1.3 1.4 2.4-.6 1.5-3.2 3.1-3.2 3.1z" fill="currentColor" stroke="none" />
          </svg>
          <span className="text-[15px]">Home</span>
        </button>
      </header>
      <main className="flex-1 px-5 pt-3" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 1.5rem)' }}>
        <Outlet />
      </main>
    </div>
  )
}
