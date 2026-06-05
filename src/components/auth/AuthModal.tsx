import { useState, type FormEvent } from 'react'
import { useAuth } from '../../context/AuthContext'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuth, openAuth, signIn, signUp } = useAuth()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')

  const isSignup = authModalMode === 'signup'

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    if (isSignup) {
      signUp(email, name || email.split('@')[0])
    } else {
      signIn(email, name || undefined)
    }
    setEmail('')
    setName('')
  }

  return (
    <Modal
      open={authModalOpen}
      onClose={closeAuth}
      title={isSignup ? 'Create account' : 'Sign in'}
      brand
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-exist-muted">
          {isSignup
            ? 'Save your execution systems and pick up where you left off.'
            : 'Welcome back. Continue building.'}
        </p>

        {isSignup && (
          <div>
            <label htmlFor="auth-name" className="mb-1.5 block text-xs text-exist-muted">
              Name
            </label>
            <input
              id="auth-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-lg border border-exist-border bg-exist-bg px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/50 focus:outline-none focus:ring-1 focus:ring-exist-accent/30"
          />
        </div>

        <Button type="submit" className="w-full" size="lg">
          {isSignup ? 'Create account' : 'Sign in'}
        </Button>

        <p className="text-center text-xs text-exist-muted">
          {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => openAuth(isSignup ? 'signin' : 'signup')}
            className="text-exist-accent hover:text-exist-accent-hover transition-colors"
          >
            {isSignup ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </form>
    </Modal>
  )
}
