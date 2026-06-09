import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import type { User } from '../types/user'
import type { Profile } from '../types/profile'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { authErrorMessage, resolveUser } from '../lib/authUtils'
import { fetchProfile } from '../services/supabaseProfiles'
import { clearUser, saveUser } from '../lib/storage'
import { getAppOrigin } from '../lib/appUrl'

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

function authCallbackUrl(): string {
  return `${getAppOrigin()}/auth/callback`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const userInitiatedSignOut = useRef(false)
  const initialAuthResolved = useRef(false)

  const user = useMemo(() => resolveUser(profile, session), [profile, session])

  const syncUserCache = useCallback((nextSession: Session | null, nextProfile: Profile | null) => {
    const resolved = resolveUser(nextProfile, nextSession)
    if (resolved) saveUser(resolved)
    else clearUser()
  }, [])

  const loadProfile = useCallback(
    async (userId: string, activeSession: Session) => {
      const p = await fetchProfile(userId)
      setProfile(p)
      syncUserCache(activeSession, p)
      return p
    },
    [syncUserCache],
  )

  const refreshProfile = useCallback(async () => {
    if (!session?.user.id) return
    await loadProfile(session.user.id, session)
  }, [session, loadProfile])

  const refreshSession = useCallback(async () => {
    if (!isSupabaseConfigured()) return
    const { data } = await supabase.auth.getSession()
    if (data.session) {
      setSession(data.session)
      await loadProfile(data.session.user.id, data.session)
    }
  }, [loadProfile])

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false)
      return
    }

    let mounted = true

    const finishInitialLoad = () => {
      if (!mounted || initialAuthResolved.current) return
      initialAuthResolved.current = true
      setLoading(false)
    }

    void supabase.auth.getSession().then(({ data: { session: initial } }) => {
      if (!mounted) return
      setSession(initial)
      if (initial?.user.id) {
        void loadProfile(initial.user.id, initial).finally(finishInitialLoad)
      } else {
        finishInitialLoad()
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, nextSession) => {
      if (!mounted) return

      if (event === 'SIGNED_OUT' && !userInitiatedSignOut.current) {
        void supabase.auth.getSession().then(({ data: { session: recovered } }) => {
          if (!mounted) return
          if (recovered) {
            setSession(recovered)
            void loadProfile(recovered.user.id, recovered)
          } else {
            setSession(null)
            setProfile(null)
            clearUser()
          }
        })
        finishInitialLoad()
        return
      }

      setSession(nextSession)
      if (nextSession?.user.id) {
        void loadProfile(nextSession.user.id, nextSession)
      } else if (event === 'SIGNED_OUT') {
        setProfile(null)
        clearUser()
      }

      finishInitialLoad()
    })

    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshSession()
    }
    const onFocus = () => void refreshSession()

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)

    return () => {
      mounted = false
      subscription.unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
    }
  }, [loadProfile, refreshSession])

  const signInWithOAuth = useCallback(async (provider: 'google' | 'github') => {
    if (!isSupabaseConfigured()) throw new Error('Supabase is not configured.')
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: authCallbackUrl() },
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
          emailRedirectTo: authCallbackUrl(),
        },
      })
      if (error) throw error
    },
    [],
  )

  const signOut = useCallback(async () => {
    userInitiatedSignOut.current = true
    clearUser()
    setProfile(null)
    setSession(null)
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut()
    }
    userInitiatedSignOut.current = false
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
      isAuthenticated: Boolean(session),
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
