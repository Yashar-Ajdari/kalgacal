import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type Profile = { display_name: string; color: 'pink' | 'green' }

type AuthState = { session: Session | null; loading: boolean; profile: Profile | null }

const AuthContext = createContext<AuthState>({ session: null, loading: true, profile: null })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, 'profile'>>({ session: null, loading: true })
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }))
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setState({ session, loading: false }),
    )
    return () => data.subscription.unsubscribe()
  }, [])

  // Who's logged in (name + colour), from the profiles table. Stays null if it can't be found.
  const userId = state.session?.user.id
  useEffect(() => {
    setProfile(null)
    if (!userId) return
    let live = true
    supabase
      .from('profiles')
      .select('display_name, color')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => live && setProfile((data as Profile | null) ?? null))
    return () => {
      live = false
    }
  }, [userId])

  return <AuthContext.Provider value={{ ...state, profile }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
