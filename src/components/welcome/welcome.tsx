import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { WelcomeHeart, type WelcomeColors } from './WelcomeHeart'

// Plays the "Welcome home ml" heart, and then the front door, after a successful login. It
// lives above the pages so it can keep going while the login page hands over to the room
// underneath. (Only after logging in: opening or refreshing the site goes straight in.)

/** The heart is always pink, whichever of us logs in. */
export const WELCOME_COLORS: WelcomeColors = { line: '226 112 148', tint: '236 150 176', glow: '240 126 162' }

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Start = { label: HTMLElement | null; card: HTMLElement | null }

/** Call with the button's "Welcome home" text and the login card to start. */
const WelcomeContext = createContext<(from: Start) => void>(() => {})

export const useWelcome = () => useContext(WelcomeContext)

export function WelcomeProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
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
          colors={WELCOME_COLORS}
          onEnter={enter}
          onDone={done}
        />
      )}
    </WelcomeContext.Provider>
  )
}
