import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { AuthForm, AuthPageShell } from '../components/auth/AuthForm'
import { AuthLoadingScreen } from '../components/auth/AuthLoadingScreen'
import { useTranslation } from 'react-i18next'

export function SignInPage() {
  const { t } = useTranslation()
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/app/builds'

  if (loading) return <AuthLoadingScreen />
  if (isAuthenticated) return <Navigate to={from} replace />

  return (
    <AuthPageShell title={t('auth.signInTitle')} subtitle={t('auth.signInSubtitle')}>
      <AuthForm mode="signin" />
    </AuthPageShell>
  )
}
