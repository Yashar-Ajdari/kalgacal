import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Header } from './Header'
import { TabBar } from './TabBar'

export function AppLayout() {
  const { session } = useAuth()
  if (!session) return <Navigate to="/login" replace />

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col">
      <Header />
      <TabBar />
      <main className="flex-1 px-5 pt-4 pb-28 md:pb-10">
        <Outlet />
      </main>
    </div>
  )
}
