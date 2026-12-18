import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { WelcomeHeart, type WelcomeColors } from './WelcomeHeart'

// Plays the "Welcome home ml" heart, and then the front door, after a successful login. It
// lives above the pages so it can keep going while the login page hands over to the room
// underneath. (Only after logging in: opening or refreshing the site goes straight in.)

export const WELCOME_COLORS: Record<'pink' | 'green', WelcomeColors> = {
  // Mariam (and the default until we know who it is)
  pink: { line: '226 112 148', tint: '236 150 176', glow: '240 126 162' },
  // Yashar
  green: { line: '96 168 110', tint: '150 200 152', glow: '116 194 130' },
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Start = { label: HTMLElement | null; card: HTMLElement | null }

/** Call with the button's "Welcome home" text and the login card to start. */
const WelcomeContext = createContext<(from: Start) => void>(() => {})

export const useWelcome = () => useContext(WelcomeContext)

export function WelcomeProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [run, setRun] = useState<(Start & { id: number; reduced: boolean }) | null>(null)

  const start = useCallback((from: Start) => setRun({ ...from, id: Date.now(), reduced: reducedMotion() }), [])
  const enter = useCallback(() => navigate('/', { replace: true }), [navigate])
  const done = useCallback(() => setRun(null), [])

  return (
    <WelcomeContext.Provider value={start}>
      {children}
      {run && (
        <WelcomeHeart
          key={run.id}
          label={run.label}
          card={run.card}
          reduced={run.reduced}
          colors={WELCOME_COLORS[profile?.color ?? 'pink']}
          onEnter={enter}
          onDone={done}
        />
      )}
    </WelcomeContext.Provider>
  )
}
