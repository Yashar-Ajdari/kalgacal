import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { supabaseConfigured } from './lib/supabase'
import { FloatingHearts } from './components/FloatingHearts'
import { AppLayout } from './components/AppLayout'
import { Login } from './pages/Login'
import { Prayers } from './tabs/Prayers'
import { Book } from './tabs/Book'
import { Play } from './tabs/Play'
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
      <Route element={<AppLayout />}>
        <Route path="/prayers" element={<Prayers />} />
        <Route path="/book" element={<Book />} />
        <Route path="/play" element={<Play />} />
      </Route>
      <Route path="*" element={<Navigate to="/prayers" replace />} />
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
    <BrowserRouter>
      <AuthProvider>
        <WelcomeProvider>
          <FloatingHearts />
          <Routed />
        </WelcomeProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
