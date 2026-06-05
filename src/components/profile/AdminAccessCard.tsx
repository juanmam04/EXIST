import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { isAdminUser } from '../../lib/adminAuth'
import { isSupabaseConfigured } from '../../lib/supabase'
import { promoteMeAdmin } from '../../services/adminApi'
import { Button } from '../ui/Button'

export function AdminAccessCard() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [secret, setSecret] = useState('')

  if (!user || !isSupabaseConfigured()) return null

  const isAdmin = isAdminUser(user, profile)

  const handlePromote = async () => {
    setLoading(true)
    setError(null)
    try {
      await promoteMeAdmin(secret || undefined)
      await refreshProfile()
      navigate('/admin')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to activate admin')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-xl border border-exist-border bg-exist-bg/40 p-5">
      <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">Admin</p>

      {isAdmin ? (
        <div className="mt-3">
          <p className="text-sm text-emerald-400">Admin access active</p>
          <Link
            to="/admin"
            className="mt-3 inline-block text-sm text-exist-accent transition-colors hover:text-exist-accent-hover"
          >
            Open Admin Panel →
          </Link>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm leading-relaxed text-exist-muted">
            Activate admin for <span className="text-white">{user.email}</span> to open the EXIST
            admin panel.
          </p>

          <div>
            <label htmlFor="admin-secret" className="mb-1.5 block text-xs text-exist-muted">
              Admin secret (optional)
            </label>
            <input
              id="admin-secret"
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Only if ADMIN_SECRET is set on the server"
              className="w-full rounded-lg border border-exist-border bg-exist-surface px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-exist-accent/40 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <Button
            variant="secondary"
            className="w-full"
            disabled={loading}
            onClick={() => void handlePromote()}
          >
            {loading ? 'Activating…' : 'Activate admin access'}
          </Button>

          <p className="text-[11px] leading-relaxed text-zinc-600">
            Works if you are the first admin, your email is in{' '}
            <code className="text-zinc-500">ADMIN_BOOTSTRAP_EMAILS</code>, or you enter the server{' '}
            <code className="text-zinc-500">ADMIN_SECRET</code>.
          </p>
        </div>
      )}
    </div>
  )
}
