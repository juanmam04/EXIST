import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { useBuilds } from '../context/BuildsContext'
import { deleteUserBuildsApi } from '../services/buildsApi'
import { loadBuilds, saveBuilds } from '../lib/storage'

export function ProfilePage() {
  const { user, signOut } = useAuth()
  const { buildCount, dbEnabled } = useBuilds()
  const navigate = useNavigate()
  const [resetting, setResetting] = useState(false)

  if (!user) return null

  const handleLogout = () => {
    signOut()
    navigate('/')
  }

  const handleResetBuilds = async () => {
    if (!confirm('Delete all your builds? This cannot be undone.')) return
    setResetting(true)
    try {
      if (dbEnabled) await deleteUserBuildsApi(user.id)
      saveBuilds(loadBuilds().filter((b) => b.userId !== user.id))
      window.location.reload()
    } catch {
      alert('Could not reset builds. Try again.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-lg px-6 py-12 sm:py-16">
        <h1 className="mb-12 text-3xl font-semibold tracking-tight text-white">Profile</h1>

        <div className="space-y-8 rounded-xl border border-exist-border bg-exist-surface/50 p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">Name</p>
            <p className="mt-1 text-white">{user.name}</p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">Email</p>
            <p className="mt-1 text-white">{user.email}</p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">Plan</p>
            <p className="mt-1 text-white">Free</p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">
              Builds
            </p>
            <p className="mt-1 text-white">{buildCount}</p>
          </div>

          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">
              Storage
            </p>
            <p className="mt-1 text-white">{dbEnabled ? 'Supabase' : 'Local only'}</p>
          </div>

          <Button variant="secondary" onClick={handleResetBuilds} disabled={resetting} className="w-full">
            {resetting ? 'Resetting…' : 'Delete all my builds'}
          </Button>

          <Button variant="secondary" onClick={handleLogout} className="w-full">
            Log out
          </Button>
        </div>
      </div>
    </AppLayout>
  )
}
