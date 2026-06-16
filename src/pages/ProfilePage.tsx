import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { AppLayout } from '../components/layout/AppLayout'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { useBuilds } from '../context/BuildsContext'
import { isSupabaseConfigured } from '../lib/supabase'
import { deleteSupabaseBuilds } from '../services/supabaseBuilds'
import { deleteUserBuildsApi } from '../services/buildsApi'
import { loadBuilds, saveBuilds } from '../lib/storage'
import { AdminPanelLink } from '../components/profile/AdminPanelLink'
import { RoleBadge } from '../components/ui/RoleBadge'
import { getUserRole } from '../lib/adminAuth'
import { useTranslation } from 'react-i18next'

export function ProfilePage() {
  const { t } = useTranslation()
  const { user, profile, signOut } = useAuth()
  const { buildCount, dbEnabled } = useBuilds()
  const navigate = useNavigate()
  const [resetting, setResetting] = useState(false)

  if (!user) return null

  const planLabel = profile?.plan ?? user.plan ?? 'free'
  const role = getUserRole(user, profile)

  const handleLogout = async () => {
    await signOut()
    navigate('/')
  }

  const handleResetBuilds = async () => {
    if (!confirm(t('profile.resetConfirm'))) return
    setResetting(true)
    try {
      if (isSupabaseConfigured()) {
        await deleteSupabaseBuilds(user.id)
      } else if (dbEnabled) {
        await deleteUserBuildsApi(user.id)
      }
      saveBuilds(loadBuilds().filter((b) => b.userId !== user.id))
      window.location.reload()
    } catch {
      alert(t('profile.resetError'))
    } finally {
      setResetting(false)
    }
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-lg px-6 py-12 sm:py-16">
        <h1 className="mb-12 text-3xl font-semibold tracking-tight text-white">{t('profile.title')}</h1>

        <div className="space-y-8 rounded-xl border border-exist-border bg-exist-surface/50 p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">{t('profile.name')}</p>
            <p className="mt-1 text-white">{user.name}</p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">{t('profile.email')}</p>
            <p className="mt-1 text-white">{user.email}</p>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">{t('profile.role')}</p>
            <div className="mt-2">
              <RoleBadge role={role} size="md" />
            </div>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">{t('profile.plan')}</p>
            <p className="mt-1 capitalize text-white">{planLabel}</p>
            <Link
              to="/plans"
              className="mt-2 inline-block text-sm text-exist-accent transition-colors hover:text-exist-accent-hover"
            >
              {t('profile.viewPlans')}
            </Link>
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">
              {t('profile.builds')}
            </p>
            <p className="mt-1 text-white">{buildCount}</p>
          </div>

          <div>
            <p className="text-xs font-medium tracking-wider text-exist-muted uppercase">
              {t('profile.storage')}
            </p>
            <p className="mt-1 text-white">
              {isSupabaseConfigured() ? 'Supabase' : dbEnabled ? t('profile.storageApi') : t('profile.storageLocal')}
            </p>
          </div>

          <Button variant="secondary" onClick={handleResetBuilds} disabled={resetting} className="w-full">
            {resetting ? t('profile.resetting') : t('profile.resetBuilds')}
          </Button>

          <Button variant="secondary" onClick={() => void handleLogout()} className="w-full">
            {t('profile.logOut')}
          </Button>
        </div>

        <div className="mt-6">
          <AdminPanelLink />
        </div>
      </div>
    </AppLayout>
  )
}
