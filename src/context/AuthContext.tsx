import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import type { User } from '../types/user'
import type { Profile } from '../types/profile'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { authErrorMessage, resolveUser } from '../lib/authUtils'
import { fetchProfile } from '../services/supabaseProfiles'
import { clearUser } from '../lib/storage'

type AuthMode = 'signin' | 'signup'

interface AuthContextValue {
  user: User | null
  profile: Profile | null
  session: Session | null
  loading: boolean
  isAuthenticated: boolean
  signInWithGoogle: () => Promise<void>
  signInWithGitHub: () => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  /** @deprecated Use /signin or /signup routes */
  openAuth: (mode?: AuthMode) => void
  authModalOpen: boolean
  authModalMode: AuthMode
  closeAuth: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const AUTH_CALLBACK = `${window.location.origin}/auth/callback`

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const user = useMemo(() => resolveUser(profile, session), [profile, session])

  const loadProfile = useCallback(async (userId: string) => {
    const p = await fetchProfile(userId)
    setProfile(p)
    return p
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!session?.user.id) return
    await loadProfile(session.user.id)
  }, [session?.user.id, loadProfile])

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false)
      return
    }

    let mounted = true

    supabase.auth.getSession().then(({ data: { session: initial } }) => {
      if (!mounted) return
      setSession(initial)
      if (initial?.user.id) {
        void loadProfile(initial.user.id).finally(() => {
          if (mounted) setLoading(false)
        })
      } else {
        setLoading(false)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user.id) {
        void loadProfile(nextSession.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const signInWithOAuth = useCallback(async (provider: 'google' | 'github') => {
    if (!isSupabaseConfigured()) throw new Error('Supabase is not configured.')
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: AUTH_CALLBACK },
    })
    if (error) throw error
  }, [])

  const signInWithGoogle = useCallback(() => signInWithOAuth('google'), [signInWithOAuth])
  const signInWithGitHub = useCallback(() => signInWithOAuth('github'), [signInWithOAuth])

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured()) throw new Error('Supabase is not configured.')
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (error) throw error
  }, [])

  const signUpWithEmail = useCallback(
    async (email: string, password: string, fullName: string) => {
      if (!isSupabaseConfigured()) throw new Error('Supabase is not configured.')
      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: AUTH_CALLBACK,
        },
      })
      if (error) throw error
    },
    [],
  )

  const signOut = useCallback(async () => {
    clearUser()
    setProfile(null)
    setSession(null)
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut()
    }
  }, [])

  const openAuth = useCallback(
    (mode: AuthMode = 'signin') => {
      navigate(mode === 'signup' ? '/signup' : '/signin')
    },
    [navigate],
  )

  const closeAuth = useCallback(() => {}, [])

  const value = useMemo(
    () => ({
      user,
      profile,
      session,
      loading,
      isAuthenticated: Boolean(session && user),
      signInWithGoogle,
      signInWithGitHub,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      refreshProfile,
      openAuth,
      authModalOpen: false,
      authModalMode: 'signin' as AuthMode,
      closeAuth,
    }),
    [
      user,
      profile,
      session,
      loading,
      signInWithGoogle,
      signInWithGitHub,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      refreshProfile,
      openAuth,
      closeAuth,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

export { authErrorMessage }
