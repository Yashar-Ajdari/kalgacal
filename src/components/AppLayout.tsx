import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { HomeButton } from './HomeButton'

/** Only for the two of us: anyone not logged in goes to the login page. */
export function RequireAuth() {
  const { session } = useAuth()
  if (!session) return <Navigate to="/login" replace />
  return <Outlet />
}

/** A page you open from the room (Our Book...), with a way back home. */
export function AppLayout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col">
      <header
        className="flex items-center px-4 pb-2"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 0.75rem)', paddingLeft: 'max(env(safe-area-inset-left), 1rem)' }}
      >
        <HomeButton />
      </header>
      <main className="flex-1 px-5 pt-3" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 1.5rem)' }}>
        <Outlet />
      </main>
    </div>
  )
}
