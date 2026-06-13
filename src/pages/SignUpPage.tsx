import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { AuthForm, AuthPageShell } from '../components/auth/AuthForm'
import { AuthLoadingScreen } from '../components/auth/AuthLoadingScreen'
import { useTranslation } from 'react-i18next'

export function SignUpPage() {
  const { t } = useTranslation()
  const { isAuthenticated, loading } = useAuth()

  if (loading) return <AuthLoadingScreen />
  if (isAuthenticated) return <Navigate to="/app/builds" replace />

  return (
    <AuthPageShell
      title={t('auth.signUpTitle')}
      subtitle={t('auth.signUpSubtitle')}
    >
      <AuthForm mode="signup" />
    </AuthPageShell>
  )
}
