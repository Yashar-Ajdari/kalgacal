import { useRef, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Heart } from '../components/Heart'
import { useWelcome } from '../components/welcome/welcome'

type Phase = 'idle' | 'busy' | 'welcome'

export function Login() {
  const { session } = useAuth()
  const startWelcome = useWelcome()
  const labelRef = useRef<HTMLSpanElement>(null)
  const cardRef = useRef<HTMLElement>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')

  // Already logged in (e.g. opened /login by hand): go straight in, no ceremony.
  if (session && phase === 'idle') return <Navigate to="/prayers" replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setPhase('busy')
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      setError("That didn't work. Check your email and password and try again.")
      setPhase('idle')
      return
    }
    // The words lift off the button and become the heart (see components/welcome).
    startWelcome({ label: labelRef.current, card: cardRef.current })
    setPhase('welcome')
  }

  const input =
    'h-12 w-full rounded-2xl border border-line bg-page px-4 text-base outline-none transition duration-300 ease-gentle focus:border-pink focus:ring-4 focus:ring-pink-soft'

  return (
    <main ref={cardRef} className="flex min-h-dvh items-center justify-center px-6 py-12">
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
            disabled={phase !== 'idle'}
            aria-busy={phase === 'busy'}
            className={`h-12 w-full rounded-2xl bg-pink-deep font-serif text-lg font-medium text-white shadow-soft transition duration-300 ease-gentle hover:brightness-105 active:scale-[0.98] ${
              phase === 'busy' ? 'cursor-wait opacity-75' : ''
            }`}
          >
            {/* the heart overlay lifts these words off the button */}
            <span ref={labelRef}>Welcome home</span>
          </button>
        </form>
      </div>
    </main>
  )
}
