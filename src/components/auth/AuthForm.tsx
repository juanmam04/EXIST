import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, authErrorMessage } from '../../context/AuthContext'
import { isSupabaseConfigured } from '../../lib/supabase'
import { Button } from '../ui/Button'
import { BrandLockup } from '../brand/BrandLockup'

interface AuthFormProps {
  mode: 'signin' | 'signup'
}

function OAuthButton({
  label,
  onClick,
  disabled,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-exist-border bg-exist-bg px-4 py-2.5 text-sm text-white transition-colors hover:border-zinc-600 hover:bg-white/[0.03] disabled:opacity-50"
    >
      {label}
    </button>
  )
}

export function AuthForm({ mode }: AuthFormProps) {
  const {
    signInWithGoogle,
    signInWithGitHub,
    signInWithEmail,
    signUpWithEmail,
  } = useAuth()

  const isSignup = mode === 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState<'google' | 'github' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const configured = isSupabaseConfigured()

  const handleOAuth = async (provider: 'google' | 'github') => {
    setError(null)
    setOauthLoading(provider)
    try {
      if (provider === 'google') await signInWithGoogle()
      else await signInWithGitHub()
    } catch (err) {
      setError(authErrorMessage(err))
      setOauthLoading(null)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) return
    setError(null)
    setSuccess(null)
    setLoading(true)
    try {
      if (isSignup) {
        await signUpWithEmail(email, password, fullName || email.split('@')[0])
        setSuccess('Check your email to confirm your account, then sign in.')
      } else {
        await signInWithEmail(email, password)
      }
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (!configured) {
    return (
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200">
        Supabase is not configured. Add <code className="text-amber-100">VITE_SUPABASE_URL</code>{' '}
        and <code className="text-amber-100">VITE_SUPABASE_ANON_KEY</code> to your{' '}
        <code className="text-amber-100">.env</code> file.
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <OAuthButton
          label="Continue with Google"
          disabled={Boolean(oauthLoading) || loading}
          onClick={() => void handleOAuth('google')}
        />
        <OAuthButton
          label="Continue with GitHub"
          disabled={Boolean(oauthLoading) || loading}
          onClick={() => void handleOAuth('github')}
        />
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-exist-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-exist-surface px-2 text-exist-muted">or</span>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {isSignup && (
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-xs text-exist-muted">
              Full name
            </label>
            <input
              id="auth-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-exist-border bg-exist-bg px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none focus:ring-1 focus:ring-exist-accent/30"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-xs text-exist-muted">
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-lg border border-exist-border bg-exist-bg px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none focus:ring-1 focus:ring-exist-accent/30"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-xs text-exist-muted">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg border border-exist-border bg-exist-bg px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none focus:ring-1 focus:ring-exist-accent/30"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-300">
            {success}
          </p>
        )}

        <Button type="submit" className="w-full" size="lg" disabled={loading || Boolean(oauthLoading)}>
          {loading ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
        </Button>
      </form>

      <p className="text-center text-xs text-exist-muted">
        {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
        <Link
          to={isSignup ? '/signin' : '/signup'}
          className="text-exist-accent transition-colors hover:text-exist-accent-hover"
        >
          {isSignup ? 'Sign in' : 'Create account'}
        </Link>
      </p>
    </div>
  )
}

export function AuthPageShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="exist-landing-bg flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="mb-10">
        <BrandLockup />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-exist-border bg-exist-surface p-8 shadow-2xl">
        <h1 className="text-xl font-semibold text-white">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-exist-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}
