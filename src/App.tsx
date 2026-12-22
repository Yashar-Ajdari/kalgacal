import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { supabaseConfigured } from './lib/supabase'
import { FloatingHearts } from './components/FloatingHearts'
import { AppLayout, RequireAuth } from './components/AppLayout'
import { Home } from './home/Home'
import { Login } from './pages/Login'
import { Prayers } from './tabs/Prayers'
import { Together } from './tabs/Together'
import { Book } from './tabs/Book'
import { Play } from './tabs/Play'
import { Admin } from './pages/Admin'
import { Heart } from './components/Heart'
import { WelcomeProvider } from './components/welcome/welcome'

// Dev-only page for replaying the login animation (http://localhost:8080/preview).
// In a production build import.meta.env.DEV is false, so this, and the page's code, is left out.
const WelcomePreview = import.meta.env.DEV ? lazy(() => import('./dev/WelcomePreview')) : null

function Routed() {
  const { loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Heart className="animate-pulse text-pink" size={22} />
      </div>
    )
  }
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {WelcomePreview && (
        <Route
          path="/preview"
          element={
            <Suspense fallback={null}>
              <WelcomePreview />
            </Suspense>
          }
        />
      )}
      <Route element={<RequireAuth />}>
        {/* Our Little Home: the room you land in, and get around from */}
        <Route path="/" element={<Home />} />
        {/* the prayer tracker has its own header (Home + Day / Month / Year) */}
        <Route path="/prayers" element={<Prayers />} />
        {/* our "together" calendar, from the calendar on the wall */}
        <Route path="/calendar" element={<Together />} />
        <Route element={<AppLayout />}>
          <Route path="/book" element={<Book />} />
          {/* not in the room yet (an arcade machine, one day) */}
          <Route path="/play" element={<Play />} />
          {/* Yashar's admin page (the TV's slides), from the room's "•••" menu: only he sees it */}
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  if (!supabaseConfigured) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6 text-center">
        <p className="max-w-xs text-ink-soft">
          Kalgacal needs its Supabase settings. Add them to <code>.env.local</code> and restart.
        </p>
      </main>
    )
  }
  return (
    // useTransitions={false}: page changes happen straight away, so the zooms between the room
    // and its pages (src/home/transitions.ts) can capture the new page.
    <BrowserRouter useTransitions={false}>
      <AuthProvider>
        <WelcomeProvider>
          <FloatingHearts />
          <Routed />
        </WelcomeProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
