import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Heart } from '../components/Heart'

export function Login() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) setError("That didn't work. Check your email and password and try again.")
    setBusy(false)
  }

  const input =
    'h-12 w-full rounded-2xl border border-line bg-page px-4 text-base outline-none transition duration-300 ease-gentle focus:border-pink focus:ring-4 focus:ring-pink-soft'

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="mb-8 text-center">
          <div className="mb-3 flex items-center justify-center gap-1.5">
            <Heart className="text-pink" size={18} />
            <Heart className="text-green" size={18} />
          </div>
          <h1 className="text-4xl font-medium tracking-tight">Kalgacal</h1>
          <p className="mt-2 text-ink-soft">Welcome home.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 rounded-3xl bg-card p-6 shadow-soft">
          <label className="block">
            <span className="mb-1.5 block text-sm text-ink-soft">Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={input}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-ink-soft">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={input}
            />
          </label>

          {error && <p className="text-sm text-pink-deep" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="h-12 w-full rounded-2xl bg-pink-deep font-semibold text-white shadow-soft transition duration-300 ease-gentle hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? 'Opening…' : 'Come in'}
          </button>
        </form>
      </div>
    </main>
  )
}
